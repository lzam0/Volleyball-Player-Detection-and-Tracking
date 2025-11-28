import torch, torchvision, os, sys
from huggingface_hub import login
from sam3.model_builder import build_sam3_image_model
from sam3.model.sam3_image_processor import Sam3Processor
import supervision as sv
from pathlib import Path
from dotenv import load_dotenv
from PIL import Image
from typing import Optional
import cv2
import numpy as np

# ------------------ Setup ------------------
print("PyTorch version:", torch.__version__)
print("Torchvision version:", torchvision.__version__)
print("CUDA is available:", torch.cuda.is_available())

# Hugging Face Authentication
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

# ------------------ Helper Functions ------------------

def from_sam(sam_result: dict) -> sv.Detections:
    xyxy = sam_result["boxes"].to(torch.float32).cpu().numpy()
    confidence = sam_result["scores"].to(torch.float32).cpu().numpy()

    mask = sam_result["masks"].to(torch.bool)
    mask = mask.reshape(mask.shape[0], mask.shape[2], mask.shape[3]).cpu().numpy()

    return sv.Detections(
        xyxy=xyxy,
        confidence=confidence,
        mask=mask
    )

# Color palette for annotation
COLOR = sv.ColorPalette.from_hex([
    "#ffff00", "#ff9b00", "#ff8080", "#ff66b2", "#ff66ff", "#b266ff",
    "#9999ff", "#3399ff", "#66ffff", "#33ff99", "#66ff66", "#99ff00"
])

def annotate(image: Image.Image, detections: sv.Detections, label: Optional[str] = None) -> Image.Image:
    text_scale = sv.calculate_optimal_text_scale(resolution_wh=image.size)

    mask_annotator = sv.MaskAnnotator(
        color=COLOR,
        color_lookup=sv.ColorLookup.INDEX,
        opacity=0.6
    )
    box_annotator = sv.BoxAnnotator(
        color=COLOR,
        color_lookup=sv.ColorLookup.INDEX,
        thickness=1
    )
    label_annotator = sv.LabelAnnotator(
        color=COLOR,
        color_lookup=sv.ColorLookup.INDEX,
        text_scale=0.4,
        text_padding=5,
        text_color=sv.Color.BLACK,
        text_thickness=1
    )

    annotated_image = image.copy()
    annotated_image = mask_annotator.annotate(annotated_image, detections)
    annotated_image = box_annotator.annotate(annotated_image, detections)

    if label:
        labels = [
            f"{label} {confidence:.2f}"
            for confidence in detections.confidence
        ]
        annotated_image = label_annotator.annotate(annotated_image, detections, labels)

    return annotated_image

def save_yolo_labels(detections: sv.Detections, image_size, output_file, class_id=0):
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
    print(f"YOLO labels saved at {output_file}")

# ------------------ Interactive Object Removal ------------------
def interactive_remove_objects(image: Image.Image, detections: sv.Detections) -> sv.Detections:
    """
    Show the image with annotated objects and allow user to click to remove any false positives.
    Press Enter to confirm when done.
    """
    img_cv = np.array(image)
    img_cv = cv2.cvtColor(img_cv, cv2.COLOR_RGB2BGR)

    # Make a copy of detections to modify
    temp_detections = sv.Detections(
        xyxy=detections.xyxy.copy(),
        confidence=detections.confidence.copy(),
        mask=detections.mask.copy() if detections.mask is not None else None
    )

    def mouse_callback(event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN:
            for i, (x_min, y_min, x_max, y_max) in enumerate(temp_detections.xyxy):
                if x_min <= x <= x_max and y_min <= y <= y_max:
                    temp_detections.xyxy = np.delete(temp_detections.xyxy, i, axis=0)
                    temp_detections.confidence = np.delete(temp_detections.confidence, i)
                    temp_detections.mask = np.delete(temp_detections.mask, i, axis=0)
                    print(f"Removed object {i}")
                    break

    cv2.namedWindow("Validate Detections", cv2.WINDOW_NORMAL)
    cv2.setMouseCallback("Validate Detections", mouse_callback)

    while True:
        annotated = annotate(image, temp_detections, label=None)
        annotated_cv = cv2.cvtColor(np.array(annotated), cv2.COLOR_RGB2BGR)
        cv2.imshow("Validate Detections", annotated_cv)
        key = cv2.waitKey(50) & 0xFF
        if key == 13:  # Enter key
            break

    cv2.destroyWindow("Validate Detections")
    return temp_detections

# ------------------ Main Processing ------------------

folder_name = "training_video"
frames_dir = Path(__file__).parent / "dataset" / "frames" / "preprocessed" / folder_name
output_images_dir = Path(__file__).parent / "dataset" / "images" / folder_name
output_images_dir.mkdir(parents=True, exist_ok=True)

yolo_labels_dir = Path(__file__).parent / "dataset" / "labels" / folder_name
yolo_labels_dir.mkdir(parents=True, exist_ok=True)

PROMPT_1 = "players"
PROMPT_2 = "ball"

for img_path in frames_dir.glob("*.png"):
    image = Image.open(img_path).convert("RGB")

    inference_state = processor.set_image(image)
    
    # Players detection
    inference_state = processor.set_text_prompt(state=inference_state, prompt=PROMPT_1)
    detections_1 = from_sam(inference_state)
    detections_1 = detections_1[detections_1.confidence > 0.6]
    detections_1 = interactive_remove_objects(image, detections_1)

    # Ball detection
    inference_state = processor.set_text_prompt(state=inference_state, prompt=PROMPT_2)
    detections_2 = from_sam(inference_state)
    detections_2 = detections_2[detections_2.confidence > 0.6]
    detections_2 = interactive_remove_objects(image, detections_2)

    # Annotate separately or merge
    annotated_image = annotate(image, detections_1, label=PROMPT_1)
    annotated_image = annotate(annotated_image, detections_2, label=PROMPT_2)

    # Save annotated image
    output_image_path = output_images_dir / f"{img_path.stem}_annotated.png"
    annotated_image.save(output_image_path)

    # Save YOLO labels (merge detections for one label file)
    combined_detections = sv.Detections(
        xyxy=np.vstack([detections_1.xyxy, detections_2.xyxy]),
        confidence=np.hstack([detections_1.confidence, detections_2.confidence]),
        mask=np.vstack([detections_1.mask, detections_2.mask])
    )
    save_yolo_labels(combined_detections, image.size, yolo_labels_dir / f"{img_path.stem}.txt")

    print(f"Saved annotated image and YOLO labels for {img_path.name}\n")

print("All images processed successfully!")
