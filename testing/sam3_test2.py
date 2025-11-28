import torch, torchvision, os, sys
from sam3.model_builder import build_sam3_image_model
from sam3.model.sam3_image_processor import Sam3Processor
import supervision as sv
from dotenv import load_dotenv
from PIL import Image
from pathlib import Path
import numpy as np
import cv2

# ------------------ Setup ------------------
load_dotenv()
HF_TOKEN = os.getenv("HF_TOKEN")
print("Logged in to Hugging Face successfully!")

# Ensure SAM3 repo is in Python path
sys.path.append(os.getcwd())  

# Enable TF32 for Ampere+ GPUs
if torch.cuda.is_available() and torch.cuda.get_device_properties(0).major >= 8:
    torch.backends.cuda.matmul.allow_tf32 = True
    torch.backends.cudnn.allow_tf32 = True

# Load model in autocast context
with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
    model = build_sam3_image_model()
    processor = Sam3Processor(model, confidence_threshold=0.3)

print("SAM3 model and processor loaded successfully.")

# ------------------ Helper functions ------------------
def from_sam(sam_result: dict) -> sv.Detections:
    xyxy = sam_result["boxes"].to(torch.float32).cpu().numpy()
    confidence = sam_result["scores"].to(torch.float32).cpu().numpy()
    mask = sam_result["masks"].to(torch.bool)
    mask = mask.reshape(mask.shape[0], mask.shape[2], mask.shape[3]).cpu().numpy()
    return sv.Detections(xyxy=xyxy, confidence=confidence, mask=mask)

COLOR = sv.ColorPalette.from_hex([
    "#ffff00", "#ff9b00", "#ff8080", "#ff66b2", "#ff66ff", "#b266ff",
    "#9999ff", "#3399ff", "#66ffff", "#33ff99", "#66ff66", "#99ff00"
])

def annotate(image: np.ndarray, detections: sv.Detections, label: str = None) -> np.ndarray:
    """Annotate a numpy image with detections."""
    pil_img = Image.fromarray(image)
    mask_annotator = sv.MaskAnnotator(color=COLOR, opacity=0.6)
    box_annotator = sv.BoxAnnotator(color=COLOR, thickness=2)
    label_annotator = sv.LabelAnnotator(color=COLOR, text_scale=0.4, text_color=sv.Color.BLACK, text_thickness=1)

    annotated = pil_img.copy()
    annotated = mask_annotator.annotate(annotated, detections)
    annotated = box_annotator.annotate(annotated, detections)
    
    if label:
        labels = [f"{label} {conf:.2f}" for conf in detections.confidence]
        annotated = label_annotator.annotate(annotated, detections, labels)
    return np.array(annotated)

def save_yolo_labels(detections: sv.Detections, image_size, output_path):
    """Save YOLO format: class_id x_center y_center width height (normalized)"""
    h, w = image_size
    with open(output_path, "w") as f:
        for bbox in detections.xyxy:
            x1, y1, x2, y2 = bbox
            x_center = ((x1 + x2) / 2) / w
            y_center = ((y1 + y2) / 2) / h
            width = (x2 - x1) / w
            height = (y2 - y1) / h
            f.write(f"0 {x_center:.6f} {y_center:.6f} {width:.6f} {height:.6f}\n")

# ------------------ Main processing ------------------
PROMPT = "players"
input_folder = Path('./dataset/frames/preprocessed/training_video')
output_img_folder = Path('./dataset/images/annotated')
output_img_folder.mkdir(parents=True, exist_ok=True)
output_label_folder = Path('./dataset/labels')
output_label_folder.mkdir(parents=True, exist_ok=True)

for img_file in input_folder.glob("*.png"):
    image = Image.open(img_file).convert("RGB")
    image_np = np.array(image)

    # Run SAM3 inference
    inference_state = processor.set_image(image)
    inference_state = processor.set_text_prompt(state=inference_state, prompt=PROMPT)
    detections = from_sam(inference_state)
    detections = detections[detections.confidence > 0.5]

    print(f"\nProcessing {img_file.name}: {len(detections)} detections found.")

    # ------------------ Interactive click-to-remove ------------------
    # Use a mutable container to hold detections
    detections_dict = {"detections": detections}

    def click_to_remove(event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN:
            dets = param["detections"]
            keep_mask = []
            for i, box in enumerate(dets.xyxy):
                x1, y1, x2, y2 = box
                if not (x1 <= x <= x2 and y1 <= y <= y2):
                    keep_mask.append(True)
                else:
                    keep_mask.append(False)
            param["detections"] = sv.Detections(
                xyxy=dets.xyxy[keep_mask],
                confidence=dets.confidence[keep_mask],
                mask=dets.mask[keep_mask]
            )

    window_name = "Click to remove detections - Press Enter when done"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
    cv2.setMouseCallback(window_name, click_to_remove, param=detections_dict)

    while True:
        annotated_np = annotate(image_np, detections_dict["detections"], label=PROMPT)
        cv2.imshow(window_name, annotated_np)
        key = cv2.waitKey(20) & 0xFF
        if key == 13:  # Enter key
            break

    cv2.destroyAllWindows()

    # Use the final detections
    detections = detections_dict["detections"]

    # Save annotated image
    output_img_path = output_img_folder / f"{img_file.stem}_annotated.png"
    cv2.imwrite(str(output_img_path), cv2.cvtColor(annotated_np, cv2.COLOR_RGB2BGR))

    # Save YOLO labels
    output_label_path = output_label_folder / f"{img_file.stem}.txt"
    save_yolo_labels(detections, image.size[::-1], output_label_path)

    print(f"Saved annotated image: {output_img_path}")
    print(f"Saved YOLO labels: {output_label_path}")
