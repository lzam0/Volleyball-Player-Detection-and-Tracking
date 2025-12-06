import torch, os, sys, json, base64
from sam3.model_builder import build_sam3_image_model
from sam3.model.sam3_image_processor import Sam3Processor
import supervision as sv
from pathlib import Path
from dotenv import load_dotenv
from PIL import Image
import numpy as np
from flask import Flask, request, jsonify

# ------------------ Setup ------------------
print("PyTorch version:", torch.__version__)
print("CUDA available:", torch.cuda.is_available())

load_dotenv()
HF_TOKEN = os.getenv("HF_TOKEN")
sys.path.append(os.getcwd())

if torch.cuda.is_available() and torch.cuda.get_device_properties(0).major >= 8:
    torch.backends.cuda.matmul.allow_tf32 = True
    torch.backends.cudnn.allow_tf32 = True

# Build SAM3 model & processor
with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
    model = build_sam3_image_model()
    processor = Sam3Processor(model, confidence_threshold=0.3)

print("SAM3 model loaded.")

# ------------------ Helper Functions ------------------
def from_sam(sam_result: dict) -> sv.Detections:
    xyxy = sam_result.get("boxes", torch.zeros((0, 4))).to(torch.float32).cpu().numpy()
    confidence = sam_result.get("scores", torch.zeros((0,))).to(torch.float32).cpu().numpy()
    mask = sam_result.get("masks", torch.zeros((0,1,1))).to(torch.bool)
    mask = mask.reshape(mask.shape[0], mask.shape[2], mask.shape[3]).cpu().numpy()
    return sv.Detections(xyxy=xyxy, confidence=confidence, mask=mask)

COLOR = sv.ColorPalette.from_hex(["#ffff00","#ff9b00","#ff8080","#ff66b2","#ff66ff","#b266ff","#9999ff","#3399ff","#66ffff","#33ff99","#66ff66","#99ff00"])

def annotate(image: Image.Image, detections: sv.Detections, labels=None):
    text_scale = sv.calculate_optimal_text_scale(resolution_wh=image.size)
    mask_annotator = sv.MaskAnnotator(color=COLOR, color_lookup=sv.ColorLookup.INDEX, opacity=0.6)
    box_annotator = sv.BoxAnnotator(color=COLOR, color_lookup=sv.ColorLookup.INDEX, thickness=2)
    label_annotator = sv.LabelAnnotator(color=COLOR, color_lookup=sv.ColorLookup.INDEX, text_scale=0.4, text_padding=5, text_color=sv.Color.BLACK, text_thickness=1)

    ann_image = image.copy()
    if len(detections.xyxy) > 0:
        ann_image = mask_annotator.annotate(ann_image, detections)
        ann_image = box_annotator.annotate(ann_image, detections)
        if labels:
            if len(labels) == len(detections.xyxy):
                ann_image = label_annotator.annotate(ann_image, detections, labels)
            else:
                labels = [f"{c:.2f}" for c in detections.confidence]
                ann_image = label_annotator.annotate(ann_image, detections, labels)
    return ann_image

def save_yolo_labels_with_classes(xyxy: np.ndarray, class_ids: np.ndarray, image_size, output_file):
    img_w, img_h = image_size
    lines = []
    for box, cls in zip(xyxy, class_ids):
        x_min, y_min, x_max, y_max = box.astype(float)
        x_center = ((x_min + x_max) / 2) / img_w
        y_center = ((y_min + y_max) / 2) / img_h
        width = (x_max - x_min) / img_w
        height = (y_max - y_min) / img_h
        lines.append(f"{int(cls)} {x_center:.6f} {y_center:.6f} {width:.6f} {height:.6f}")
    with open(output_file, "w") as f:
        f.write("\n".join(lines))

# ------------------ Flask API ------------------
app = Flask(__name__)

PROMPT_CLASSES = {
    "players": 1,
    "ball": 0
}

@app.route("/api/process-frame", methods=["POST"])
def process_frame():
    data = request.get_json()
    frame_path = Path(data["framePath"])
    points = data.get("points", [])
    click_type = data.get("clickType", "positive")
    object_class = data.get("objectClass", "players")

    image = Image.open(frame_path).convert("RGB")
    inference_state = processor.set_image(image)

    # Auto-detect players and ball
    detections_list, class_ids_list = [], []
    for prompt, cls_id in PROMPT_CLASSES.items():
        state = processor.set_text_prompt(state=inference_state, prompt=prompt)
        sam_out = processor.predict(state)
        det = from_sam(sam_out)
        if len(det.xyxy) > 0:
            detections_list.append(det)
            class_ids_list.append(np.array([cls_id]*len(det.xyxy)))

    # Merge detections
    if detections_list:
        xyxy = np.vstack([d.xyxy for d in detections_list])
        conf = np.hstack([d.confidence for d in detections_list])
        mask = np.vstack([d.mask for d in detections_list])
        class_ids = np.hstack(class_ids_list)
        merged_det = sv.Detections(xyxy=xyxy, confidence=conf, mask=mask)
    else:
        merged_det = sv.Detections(xyxy=np.zeros((0,4)), confidence=np.zeros((0,)), mask=np.zeros((0,1,1)))
        class_ids = np.array([], dtype=int)

    # TODO: optionally run point-based annotation using points here if you want
    # (similar to your previous run_sam_on_points function)

    # Annotate image
    ann_image = annotate(image, merged_det)

    # Save processed image & YOLO labels
    processed_dir = frame_path.parent.parent / "processed"
    processed_dir.mkdir(parents=True, exist_ok=True)
    output_img_path = processed_dir / frame_path.name
    ann_image.save(output_img_path)

    yolo_path = processed_dir / f"{frame_path.stem}.txt"
    save_yolo_labels_with_classes(merged_det.xyxy, class_ids, image.size, yolo_path)

    response = {
        "processedImagePath": str(output_img_path),
        "detections": [{"box": b.tolist(), "confidence": float(c), "classId": int(cls)} for b,c,cls in zip(merged_det.xyxy, merged_det.confidence, class_ids)]
    }
    return jsonify(response)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
