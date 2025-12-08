# annotate.py
import argparse
from pathlib import Path
from PIL import Image
import numpy as np
import torch
from sam3.model_builder import build_sam3_image_model
from sam3.model.sam3_image_processor import Sam3Processor
import supervision as sv
from typing import Optional

# ------------------ Helper Functions ------------------

def from_sam(sam_result: dict) -> sv.Detections:
    """
    Convert SAM3 output to supervision.Detections (numpy arrays)
    """
    xyxy = sam_result["boxes"].to(torch.float32).cpu().numpy()
    confidence = sam_result["scores"].to(torch.float32).cpu().numpy()
    mask = sam_result["masks"].to(torch.bool)
    mask = mask.reshape(mask.shape[0], mask.shape[2], mask.shape[3]).cpu().numpy()

    return sv.Detections(
        xyxy=xyxy,
        confidence=confidence,
        mask=mask
    )

COLOR = sv.ColorPalette.from_hex([
    "#ffff00", "#ff9b00", "#ff8080", "#ff66b2", "#ff66ff", "#b266ff",
    "#9999ff", "#3399ff", "#66ffff", "#33ff99", "#66ff66", "#99ff00"
])

def annotate(image: Image.Image, detections: sv.Detections, label_array: Optional[list] = None) -> Image.Image:
    """
    Annotate image with masks, boxes, and optional labels
    """
    mask_annotator = sv.MaskAnnotator(color=COLOR, color_lookup=sv.ColorLookup.INDEX, opacity=0.6)
    box_annotator = sv.BoxAnnotator(color=COLOR, color_lookup=sv.ColorLookup.INDEX, thickness=1)
    label_annotator = sv.LabelAnnotator(color=COLOR, color_lookup=sv.ColorLookup.INDEX,
                                       text_scale=0.4, text_padding=5, text_color=sv.Color.BLACK, text_thickness=1)

    annotated_image = image.copy()
    annotated_image = mask_annotator.annotate(annotated_image, detections)
    annotated_image = box_annotator.annotate(annotated_image, detections)

    if label_array:
        # Combine label + confidence
        labels = [f"{lbl} {conf:.2f}" for lbl, conf in zip(label_array, detections.confidence)]
        annotated_image = label_annotator.annotate(annotated_image, detections, labels)

    return annotated_image

def save_yolo_labels(detections: sv.Detections, image_size, output_file, class_id=0):
    """
    Save detections in YOLO format
    """
    img_w, img_h = image_size
    lines = []
    for box in detections.xyxy:
        x_min, y_min, x_max, y_max = box
        x_center = ((x_min + x_max) / 2) / img_w
        y_center = ((y_min + y_max) / 2) / img_h
        width = (x_max - x_min) / img_w
        height = (y_max - y_min) / img_h
        lines.append(f"{class_id} {x_center:.6f} {y_center:.6f} {width:.6f} {height:.6f}")

    with open(output_file, "w") as f:
        f.write("\n".join(lines))


# ------------------ Main Function ------------------
def main(input_path, output_path):
    input_path = Path(input_path)
    output_path = Path(output_path)

    # Load image
    image = Image.open(input_path).convert("RGB")

    # Device setup
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Using device: {device}")

    # Load SAM3 model on GPU
    model = build_sam3_image_model().to(device)
    processor = Sam3Processor(model, confidence_threshold=0.3)

    PROMPT_1 = "players"
    PROMPT_2 = "ball"

    # ----------------- GPU inference -----------------
    with torch.no_grad():
        # Set image
        inference_state = processor.set_image(image)

        # Detect players
        inference_state_players = processor.set_text_prompt(PROMPT_1, state=inference_state)
        detections_1 = from_sam(inference_state_players)
        detections_1 = sv.Detections(
            xyxy=detections_1.xyxy[detections_1.confidence > 0.6],
            confidence=detections_1.confidence[detections_1.confidence > 0.6],
            mask=detections_1.mask[detections_1.confidence > 0.6]
        )

        # Detect ball
        inference_state_ball = processor.set_text_prompt(PROMPT_2, state=inference_state)
        detections_2 = from_sam(inference_state_ball)
        detections_2 = sv.Detections(
            xyxy=detections_2.xyxy[detections_2.confidence > 0.6],
            confidence=detections_2.confidence[detections_2.confidence > 0.6],
            mask=detections_2.mask[detections_2.confidence > 0.6]
        )

        # Combine detections
        combined_xyxy = np.vstack([detections_1.xyxy, detections_2.xyxy]) if len(detections_1.xyxy) + len(detections_2.xyxy) > 0 else np.empty((0,4))
        combined_conf = np.hstack([detections_1.confidence, detections_2.confidence]) if len(detections_1.confidence) + len(detections_2.confidence) > 0 else np.empty((0,))
        combined_mask = np.vstack([detections_1.mask, detections_2.mask]) if len(detections_1.mask) + len(detections_2.mask) > 0 else np.empty((0, image.height, image.width))

        # Create labels per detection
        labels = ["players"] * len(detections_1.xyxy) + ["ball"] * len(detections_2.xyxy)

        combined_detections = sv.Detections(
            xyxy=combined_xyxy,
            confidence=combined_conf,
            mask=combined_mask
        )


    # ----------------- Annotate and Save -----------------
    output_path.parent.mkdir(parents=True, exist_ok=True)
    annotated_image = annotate(image, combined_detections, label_array=labels)
    annotated_image.save(output_path)
    print(f"Processed image saved at {output_path}")

    # Save YOLO labels
    yolo_path = output_path.with_suffix(".txt")
    save_yolo_labels(combined_detections, image.size, yolo_path)
    print(f"YOLO labels saved at {yolo_path}")

    # ----------------- Free GPU memory -----------------
    del model, processor, detections_1, detections_2, combined_detections
    torch.cuda.empty_cache()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Annotate an image with SAM3")
    parser.add_argument("--input", type=str, required=True, help="Path to input frame")
    parser.add_argument("--output", type=str, required=True, help="Path to save processed frame")
    args = parser.parse_args()
    main(args.input, args.output)
