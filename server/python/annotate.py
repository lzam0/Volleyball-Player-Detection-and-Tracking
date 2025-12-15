# annotate.py
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw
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
        labels = [f"{lbl} {conf:.2f}" for lbl, conf in zip(label_array, detections.confidence)]
        annotated_image = label_annotator.annotate(annotated_image, detections, labels)

    return annotated_image

def save_yolo_labels(detections: sv.Detections, image_size, output_file, class_map=None, label_array=None):
    """
    Save detections in YOLO format using label_array to assign class IDs
    """
    img_w, img_h = image_size
    lines = []
    for idx, box in enumerate(detections.xyxy):
        x_min, y_min, x_max, y_max = box
        x_center = ((x_min + x_max) / 2) / img_w
        y_center = ((y_min + y_max) / 2) / img_h
        width = (x_max - x_min) / img_w
        height = (y_max - y_min) / img_h
        class_id = 0
        if label_array and class_map:
            class_id = class_map.get(label_array[idx], 0)
        lines.append(f"{class_id} {x_center:.6f} {y_center:.6f} {width:.6f} {height:.6f}")
    with open(output_file, "w") as f:
        f.write("\n".join(lines))

# ------------------ Modify detections based on frontend points ------------------

def remove_detections_by_points(detections: sv.Detections, points_remove):
    """
    Remove detections whose boxes contain the negative points
    """
    keep_mask = np.ones(len(detections.xyxy), dtype=bool)
    for pt in points_remove:
        x, y = pt["x"], pt["y"]
        for i, box in enumerate(detections.xyxy):
            x_min, y_min, x_max, y_max = box
            if x_min <= x <= x_max and y_min <= y <= y_max:
                keep_mask[i] = False
    detections.xyxy = detections.xyxy[keep_mask]
    detections.confidence = detections.confidence[keep_mask]
    detections.mask = detections.mask[keep_mask]
    return detections

def add_points_as_detections(detections: sv.Detections, points_add: list, image_size):
    """
    Convert clicked points into tiny detections (small masks) and append to existing detections
    """
    if not points_add:
        return detections

    img_w, img_h = image_size
    new_xyxy = []
    new_conf = []
    new_mask = []

    for pt in points_add:
        x = pt.get("x")
        y = pt.get("y")
        obj_class = pt.get("objectClass", "players")
        if x is None or y is None:
            continue

        radius = 5  # small box around click
        x_min = max(int(x - radius), 0)
        x_max = min(int(x + radius), img_w)
        y_min = max(int(y - radius), 0)
        y_max = min(int(y + radius), img_h)

        # Add tiny bounding box
        new_xyxy.append([x_min, y_min, x_max, y_max])
        new_conf.append(1.0)  # full confidence

        # Create mask
        mask = np.zeros((img_h, img_w), dtype=bool)
        mask[y_min:y_max, x_min:x_max] = True
        new_mask.append(mask)

    if new_xyxy:
        new_xyxy = np.array(new_xyxy)
        new_conf = np.array(new_conf)
        new_mask = np.stack(new_mask, axis=0)
        # Combine with existing detections
        combined_xyxy = np.vstack([detections.xyxy, new_xyxy]) if len(detections.xyxy) > 0 else new_xyxy
        combined_conf = np.hstack([detections.confidence, new_conf]) if len(detections.confidence) > 0 else new_conf
        combined_mask = np.vstack([detections.mask, new_mask]) if len(detections.mask) > 0 else new_mask

        return sv.Detections(
            xyxy=combined_xyxy,
            confidence=combined_conf,
            mask=combined_mask
        )

    return detections

# ------------------ Main Function ------------------

def main(input_path, output_path, points_json=None):
    input_path = Path(input_path)
    output_path = Path(output_path)

    # Load image
    image = Image.open(input_path).convert("RGB")

    # Parse points from frontend
    points = json.loads(points_json) if points_json else []
    points_add = [pt for pt in points if pt["type"] == "positive"]
    points_remove = [pt for pt in points if pt["type"] == "negative"]

    # Device setup
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Using device: {device}")

    # Load SAM3 model
    model = build_sam3_image_model().to(device)
    processor = Sam3Processor(model, confidence_threshold=0.3)

    PROMPT_1 = "players"
    PROMPT_2 = "ball"

    # ----------------- GPU inference -----------------
    with torch.no_grad():
        inference_state = processor.set_image(image)

        # Detect players
        detections_1 = from_sam(processor.set_text_prompt(PROMPT_1, state=inference_state))
        detections_1 = sv.Detections(
            xyxy=detections_1.xyxy[detections_1.confidence > 0.6],
            confidence=detections_1.confidence[detections_1.confidence > 0.6],
            mask=detections_1.mask[detections_1.confidence > 0.6]
        )

        # Detect ball
        detections_2 = from_sam(processor.set_text_prompt(PROMPT_2, state=inference_state))
        detections_2 = sv.Detections(
            xyxy=detections_2.xyxy[detections_2.confidence > 0.6],
            confidence=detections_2.confidence[detections_2.confidence > 0.6],
            mask=detections_2.mask[detections_2.confidence > 0.6]
        )

        # Combine detections
        combined_xyxy = np.vstack([detections_1.xyxy, detections_2.xyxy]) if len(detections_1.xyxy) + len(detections_2.xyxy) > 0 else np.empty((0,4))
        combined_conf = np.hstack([detections_1.confidence, detections_2.confidence]) if len(detections_1.confidence) + len(detections_2.confidence) > 0 else np.empty((0,))
        combined_mask = np.vstack([detections_1.mask, detections_2.mask]) if len(detections_1.mask) + len(detections_2.mask) > 0 else np.empty((0, image.height, image.width))

        labels = ["players"] * len(detections_1.xyxy) + ["ball"] * len(detections_2.xyxy)

        combined_detections = sv.Detections(
            xyxy=combined_xyxy,
            confidence=combined_conf,
            mask=combined_mask
        )

    # ----------------- Modify detections from frontend -----------------
    combined_detections = remove_detections_by_points(combined_detections, points_remove)
    combined_detections = add_points_as_detections(combined_detections, points_add, image.size)

    # ----------------- Highlight points on image -----------------
    draw = ImageDraw.Draw(image)
    for pt in points:
        x, y = pt.get("x"), pt.get("y")
        obj_class = pt.get("objectClass")
        if x is not None and y is not None and obj_class:
            r = 5
            draw.ellipse((x-r, y-r, x+r, y+r), outline="red", width=2)
            draw.text((x+6, y-6), str(obj_class), fill="red")

    # ----------------- Annotate and Save -----------------
    output_path.parent.mkdir(parents=True, exist_ok=True)
    annotated_image = annotate(image, combined_detections, label_array=labels)
    annotated_image.save(output_path)
    print(f"Processed image saved at {output_path}")

    # Save YOLO labels
    yolo_path = output_path.with_suffix(".txt")
    class_map = {"players":0, "ball":1}
    save_yolo_labels(combined_detections, image.size, yolo_path, class_map=class_map, label_array=labels)
    print(f"YOLO labels saved at {yolo_path}")

    # ----------------- Free GPU memory -----------------
    del model, processor, detections_1, detections_2, combined_detections
    torch.cuda.empty_cache()

# ------------------ Entry Point ------------------
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Annotate an image with SAM3")
    parser.add_argument("--input", type=str, required=True, help="Path to input frame")
    parser.add_argument("--output", type=str, required=True, help="Path to save processed frame")
    parser.add_argument("--points", type=str, help="JSON string of points with x, y, type, objectClass")
    args = parser.parse_args()
    main(args.input, args.output, args.points)
