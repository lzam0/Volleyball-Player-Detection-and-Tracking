import torch, torchvision, os, sys
from huggingface_hub import login
from sam3.model_builder import build_sam3_image_model
from sam3.model.sam3_image_processor import Sam3Processor
import supervision as sv
from pathlib import Path
from dotenv import load_dotenv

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

# ------------------ Helper functions ------------------

# Utilities to parse and visualise the result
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

from PIL import Image
from typing import Optional

# Creating annotation labels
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

# Convert SAM3 detections to YOLO format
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


### -------------------- SAM 3 TEXT PROMPT 

from IPython.display import display

# Folder containing images
folder_name = "training_video"
frames_dir = Path(__file__).parent / "dataset" / "frames" / "preprocessed" /folder_name
output_images_dir = Path(__file__).parent / "dataset" / "images" / folder_name
output_images_dir.mkdir(parents=True, exist_ok=True)

# YOLO labels directory
yolo_labels_dir = Path(__file__).parent / "dataset" / "labels" / folder_name
yolo_labels_dir.mkdir(parents=True, exist_ok=True)

PROMPT = "players"

# Loop through all images in the folder
for img_path in frames_dir.glob("*.png"):  # or *.jpg for jpg files
    print(f"Processing {img_path.name}...")

    # Load image
    image = Image.open(img_path).convert("RGB")

    # Run SAM3 inference
    inference_state = processor.set_image(image)
    inference_state = processor.set_text_prompt(state=inference_state, prompt=PROMPT)

    # Convert SAM3 result to Detections
    detections = from_sam(sam_result=inference_state)
    detections = detections[detections.confidence > 0.5]

    print(f"Detected {len(detections)} {PROMPT} in {img_path.name}")

    # Annotate image
    annotated_image = annotate(image, detections, label=PROMPT)

    # Save annotated image
    output_image_path = output_images_dir / f"{img_path.stem}_annotated.png"
    annotated_image.save(output_image_path)

    # # Save YOLO labels
    # yolo_output_path = yolo_labels_dir / f"{img_path.stem}.txt"
    # save_yolo_labels(detections, image.size, yolo_output_path)

    print(f"Saved annotated image and YOLO labels for {img_path.name}\n")

print("All images processed successfully!")

