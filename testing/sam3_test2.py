import torch, torchvision, os, sys
from sam3.model_builder import build_sam3_image_model
from sam3.model.sam3_image_processor import Sam3Processor
import supervision as sv
from pathlib import Path
from dotenv import load_dotenv
from PIL import Image
from typing import Optional, List
import cv2
import numpy as np
import time

# ------------------ Setup ------------------
print("PyTorch version:", torch.__version__)
print("Torchvision version:", torchvision.__version__)
print("CUDA is available:", torch.cuda.is_available())

# Load .env
load_dotenv()
HF_TOKEN = os.getenv("HF_TOKEN")

# Ensure SAM3 repo in path (if needed)
sys.path.append(os.getcwd())

# TF32 for Ampere+
if torch.cuda.is_available() and torch.cuda.get_device_properties(0).major >= 8:
    torch.backends.cuda.matmul.allow_tf32 = True
    torch.backends.cudnn.allow_tf32 = True

# Build model & processor (keep inside autocast like you had)
with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
    model = build_sam3_image_model()
    processor = Sam3Processor(model, confidence_threshold=0.3)

print("SAM3 model and processor loaded successfully.")

# ------------------ Helper Functions ------------------

def from_sam(sam_result: dict) -> sv.Detections:
    """Convert raw SAM3 output dict -> supervision.Detections"""
    # boxes and scores
    xyxy = sam_result["boxes"].to(torch.float32).cpu().numpy() if "boxes" in sam_result else np.zeros((0,4))
    confidence = sam_result["scores"].to(torch.float32).cpu().numpy() if "scores" in sam_result else np.zeros((0,))
    # masks: (N,1,H,W) -> (N,H,W)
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

def annotate(image: Image.Image, detections: sv.Detections, labels: Optional[List[str]] = None) -> Image.Image:
    """
    Annotate PIL image with masks, boxes, and optional labels (list of strings matching detections length).
    """
    text_scale = sv.calculate_optimal_text_scale(resolution_wh=image.size)

    mask_annotator = sv.MaskAnnotator(
        color=COLOR,
        color_lookup=sv.ColorLookup.INDEX,
        opacity=0.6
    )
    box_annotator = sv.BoxAnnotator(
        color=COLOR,
        color_lookup=sv.ColorLookup.INDEX,
        thickness=2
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
    if len(detections.xyxy) > 0:
        annotated_image = mask_annotator.annotate(annotated_image, detections)
        annotated_image = box_annotator.annotate(annotated_image, detections)
        if labels is not None:
            # ensure labels length matches detections
            if len(labels) == len(detections.xyxy):
                annotated_image = label_annotator.annotate(annotated_image, detections, labels)
            else:
                # fallback: show confidences if labels mismatch
                labels = [f"{c:.2f}" for c in detections.confidence]
                annotated_image = label_annotator.annotate(annotated_image, detections, labels)
    return annotated_image

def save_yolo_labels_with_classes(xyxy: np.ndarray, class_ids: np.ndarray, image_size, output_file):
    """
    Save YOLO labels given arrays of boxes and class ids.
    xyxy: (N,4) absolute pixel coordinates
    class_ids: (N,) integers
    image_size: (width, height)
    """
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
    print(f"YOLO labels saved at {output_file}")

def merge_detections_and_classes(det_list: List[sv.Detections], class_lists: List[np.ndarray]):
    """
    Merge multiple sv.Detections objects and their corresponding class_id arrays.
    Returns merged_detections, merged_class_ids (numpy array)
    """
    xyxy_parts, conf_parts, mask_parts, cls_parts = [], [], [], []
    for det, cls_arr in zip(det_list, class_lists):
        if det is None:
            continue
        if len(det.xyxy) == 0:
            continue
        xyxy_parts.append(det.xyxy)
        conf_parts.append(det.confidence)
        mask_parts.append(det.mask)
        cls_parts.append(np.array(cls_arr))

    if len(xyxy_parts) == 0:
        return sv.Detections(xyxy=np.zeros((0,4)), confidence=np.zeros((0,)), mask=np.zeros((0,1,1))), np.array([], dtype=int)

    xyxy = np.vstack(xyxy_parts)
    conf = np.hstack(conf_parts)
    mask = np.vstack(mask_parts) if len(mask_parts) > 0 else np.zeros((xyxy.shape[0], 1, 1))
    cls_all = np.hstack(cls_parts)
    return sv.Detections(xyxy=xyxy, confidence=conf, mask=mask), cls_all.astype(int)

# ------------------ Interactive Modes ------------------

def interactive_remove_mode(image: Image.Image, detections: sv.Detections, class_ids: np.ndarray):
    """
    Remove mode: click a detection (mask or bbox) to remove it.
    Returns updated detections and class_ids.
    """
    working_xyxy = detections.xyxy.copy()
    working_conf = detections.confidence.copy()
    working_mask = detections.mask.copy()
    working_cls = class_ids.copy()

    img_cv = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
    window_name = "Annotation (REMOVE mode) - click to delete, press Enter to finish"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)

    def on_mouse(event, x, y, flags, param):
        nonlocal working_xyxy, working_conf, working_mask, working_cls
        if event == cv2.EVENT_LBUTTONDOWN:
            # check masks first (more precise)
            found_idx = -1
            for i in range(len(working_mask)):
                m = working_mask[i]
                if m.shape[0] == 0:
                    continue
                if y < m.shape[0] and x < m.shape[1] and m[y, x]:
                    found_idx = i
                    break
            # if not found by mask, try boxes
            if found_idx == -1:
                for i, (xmin, ymin, xmax, ymax) in enumerate(working_xyxy):
                    if xmin <= x <= xmax and ymin <= y <= ymax:
                        found_idx = i
                        break
            if found_idx != -1:
                print(f"Removing detection index {found_idx} (class {working_cls[found_idx]})")
                working_xyxy = np.delete(working_xyxy, found_idx, axis=0)
                working_conf = np.delete(working_conf, found_idx, axis=0)
                working_mask = np.delete(working_mask, found_idx, axis=0)
                working_cls = np.delete(working_cls, found_idx, axis=0)

    cv2.setMouseCallback(window_name, on_mouse)

    while True:
        temp_det = sv.Detections(xyxy=working_xyxy, confidence=working_conf, mask=working_mask)
        # build labels for display from class ids and confidences
        labels = [f"class:{int(c)} {conf:.2f}" for c, conf in zip(working_cls, temp_det.confidence)]
        ann = annotate(image, temp_det, labels)
        cv2.imshow(window_name, cv2.cvtColor(np.array(ann), cv2.COLOR_RGB2BGR))
        key = cv2.waitKey(50) & 0xFF
        if key == 13:  # Enter -> finish
            break
        if key == ord('q'):
            # treat as cancel without changes
            break

    cv2.destroyWindow(window_name)
    return sv.Detections(xyxy=working_xyxy, confidence=working_conf, mask=working_mask), working_cls

def interactive_add_mode(image: Image.Image, processor: Sam3Processor, detections: sv.Detections, class_ids: np.ndarray, inference_state):
    """
    Add mode: click to run a SAM3 point prompt -> get mask + box -> ask for class -> add to detections
    Returns updated detections and class_ids.
    """
    working_xyxy = detections.xyxy.copy()
    working_conf = detections.confidence.copy()
    working_mask = detections.mask.copy()
    working_cls = class_ids.copy()

    img_cv = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
    window_name = "Annotation (ADD mode) - click to add segmentation, press Enter to finish"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)

    def on_mouse(event, x, y, flags, param):
        nonlocal working_xyxy, working_conf, working_mask, working_cls, inference_state
        if event == cv2.EVENT_LBUTTONDOWN:
            print(f"Clicked at {(x, y)} -> running SAM3 point prompt...")
            # set image (keep original inference_state? set again to be safe)
            pil = image
            state = processor.set_image(pil)
            # point format expected by processor (Nx2)
            points = np.array([[x, y]])
            labels = np.array([1])  # foreground
            # add prompt and predict
            state = processor.set_point_prompt(state=state, point_coords=points, point_labels=labels)
            sam_out = processor.predict(state=state)
            det_new = from_sam(sam_out)

            if len(det_new.xyxy) == 0:
                print("SAM3 returned no mask at clicked location.")
                return

            # choose highest confidence mask if multiple
            idx_best = int(np.argmax(det_new.confidence))
            box = det_new.xyxy[idx_best]
            conf = float(det_new.confidence[idx_best])
            mask = det_new.mask[idx_best]

            # ask user for a class id in console
            while True:
                cls_input = input("Enter class id for this new object (e.g. 0=ball,1=close player,2=far player): ")
                if cls_input.strip().isdigit():
                    cls_val = int(cls_input.strip())
                    break
                else:
                    print("Invalid input. Please enter integer class id.")

            # append
            if working_xyxy.size == 0:
                working_xyxy = np.array([box])
                working_conf = np.array([conf])
                working_mask = np.array([mask])
                working_cls = np.array([cls_val])
            else:
                working_xyxy = np.vstack([working_xyxy, box])
                working_conf = np.hstack([working_conf, conf])
                working_mask = np.vstack([working_mask, mask[np.newaxis, ...]])
                working_cls = np.hstack([working_cls, cls_val])

            print(f"Added object class {cls_val} box {box} conf {conf:.2f}")

    cv2.setMouseCallback(window_name, on_mouse)

    while True:
        temp_det = sv.Detections(xyxy=working_xyxy, confidence=working_conf, mask=working_mask)
        labels = [f"class:{int(c)} {conf:.2f}" for c, conf in zip(working_cls, temp_det.confidence)]
        ann = annotate(image, temp_det, labels)
        cv2.imshow(window_name, cv2.cvtColor(np.array(ann), cv2.COLOR_RGB2BGR))
        key = cv2.waitKey(50) & 0xFF
        if key == 13:  # Enter
            break
        if key == ord('q'):
            break

    cv2.destroyWindow(window_name)
    return sv.Detections(xyxy=working_xyxy, confidence=working_conf, mask=working_mask), working_cls

# ------------------ Main Processing ------------------

# dataset paths
folder_name = "training_video"
frames_dir = Path(__file__).parent / "dataset" / "frames" / "preprocessed" / folder_name
output_images_dir = Path(__file__).parent / "dataset" / "images" / folder_name
output_images_dir.mkdir(parents=True, exist_ok=True)

yolo_labels_dir = Path(__file__).parent / "dataset" / "labels" / folder_name
yolo_labels_dir.mkdir(parents=True, exist_ok=True)

PROMPT_1 = "players"   # mapped to class id 1 (close/far division is up to you)
PROMPT_2 = "ball"      # mapped to class id 0

prompt_to_class = {
    PROMPT_1: 1,
    PROMPT_2: 0
}

# iterate images
for img_path in frames_dir.glob("*.png"):
    print(f"\n--- Processing {img_path.name} ---")
    image = Image.open(img_path).convert("RGB")
    pil_image = image

    # initial SAM3 state for this image
    inference_state = processor.set_image(pil_image)

    # run players prompt
    state_players = processor.set_text_prompt(state=inference_state, prompt=PROMPT_1)
    out_players = processor.predict(state=state_players)
    det_players = from_sam(out_players)
    if len(det_players.xyxy) == 0:
        det_players = sv.Detections(xyxy=np.zeros((0,4)), confidence=np.zeros((0,)), mask=np.zeros((0,1,1)))
        cls_players = np.array([], dtype=int)
    else:
        cls_players = np.array([prompt_to_class[PROMPT_1]] * len(det_players.xyxy))

    # run ball prompt
    state_ball = processor.set_text_prompt(state=inference_state, prompt=PROMPT_2)
    out_ball = processor.predict(state=state_ball)
    det_ball = from_sam(out_ball)
    if len(det_ball.xyxy) == 0:
        det_ball = sv.Detections(xyxy=np.zeros((0,4)), confidence=np.zeros((0,)), mask=np.zeros((0,1,1)))
        cls_ball = np.array([], dtype=int)
    else:
        cls_ball = np.array([prompt_to_class[PROMPT_2]] * len(det_ball.xyxy))

    # filter by confidence threshold (optional)
    conf_thresh = 0.6
    if len(det_players.xyxy) > 0:
        keep_idx = det_players.confidence > conf_thresh
        det_players = sv.Detections(xyxy=det_players.xyxy[keep_idx], confidence=det_players.confidence[keep_idx], mask=det_players.mask[keep_idx])
        cls_players = cls_players[keep_idx]
    if len(det_ball.xyxy) > 0:
        keep_idx = det_ball.confidence > conf_thresh
        det_ball = sv.Detections(xyxy=det_ball.xyxy[keep_idx], confidence=det_ball.confidence[keep_idx], mask=det_ball.mask[keep_idx])
        cls_ball = cls_ball[keep_idx]

    # merge auto detections so user can edit both at once
    merged_det, merged_cls = merge_detections_and_classes([det_players, det_ball], [cls_players, cls_ball])

    print(f"Auto detections: {len(merged_det.xyxy)} objects (players + ball)")
    print("Controls: [R]emove mode, [A]dd mode, [T] re-run text prompts, [Enter] save & next, [Q] quit")

    current_detections = merged_det
    current_classes = merged_cls

    # main interactive loop for this image
    while True:
        # Show annotated image with labels
        labels_display = [f"class:{int(c)} {conf:.2f}" for c, conf in zip(current_classes, current_detections.confidence)]
        ann_img = annotate(pil_image, current_detections, labels_display)
        cv2.imshow("Annotation (press keys) ", cv2.cvtColor(np.array(ann_img), cv2.COLOR_RGB2BGR))
        key = cv2.waitKey(0) & 0xFF

        if key in (ord('r'), ord('R')):
            print("Entered REMOVE mode.")
            new_det, new_cls = interactive_remove_mode(pil_image, current_detections, current_classes)
            current_detections = new_det
            current_classes = new_cls

        elif key in (ord('a'), ord('A')):
            print("Entered ADD mode.")
            new_det, new_cls = interactive_add_mode(pil_image, processor, current_detections, current_classes, inference_state)
            current_detections = new_det
            current_classes = new_cls

        elif key in (ord('t'), ord('T')):
            # re-run text prompts (recompute autos), then re-merge with manual ones kept
            print("Re-running text prompts (auto-detect)...")
            # recompute autos
            inference_state = processor.set_image(pil_image)
            state_players = processor.set_text_prompt(state=inference_state, prompt=PROMPT_1)
            out_players = processor.predict(state=state_players)
            det_players = from_sam(out_players)
            if len(det_players.xyxy) > 0:
                keep_idx = det_players.confidence > conf_thresh
                det_players = sv.Detections(xyxy=det_players.xyxy[keep_idx], confidence=det_players.confidence[keep_idx], mask=det_players.mask[keep_idx])
                cls_players = np.array([prompt_to_class[PROMPT_1]] * len(det_players.xyxy))
            else:
                det_players = sv.Detections(xyxy=np.zeros((0,4)), confidence=np.zeros((0,)), mask=np.zeros((0,1,1)))
                cls_players = np.array([], dtype=int)

            state_ball = processor.set_text_prompt(state=inference_state, prompt=PROMPT_2)
            out_ball = processor.predict(state=state_ball)
            det_ball = from_sam(out_ball)
            if len(det_ball.xyxy) > 0:
                keep_idx = det_ball.confidence > conf_thresh
                det_ball = sv.Detections(xyxy=det_ball.xyxy[keep_idx], confidence=det_ball.confidence[keep_idx], mask=det_ball.mask[keep_idx])
                cls_ball = np.array([prompt_to_class[PROMPT_2]] * len(det_ball.xyxy))
            else:
                det_ball = sv.Detections(xyxy=np.zeros((0,4)), confidence=np.zeros((0,)), mask=np.zeros((0,1,1)))
                cls_ball = np.array([], dtype=int)

            # We will merge the new autos with current manual additions (detect items that were manually added remain)
            # Simple approach: merge both autos + any existing detections (deduping not implemented)
            merged_det, merged_cls = merge_detections_and_classes([det_players, det_ball, current_detections], [cls_players, cls_ball, current_classes])
            current_detections = merged_det
            current_classes = merged_cls
            print("Text prompts re-run and merged with current detections.")

        elif key in (13,):  # Enter: save & next
            # Save annotated image and YOLO labels
            out_img_path = output_images_dir / f"{img_path.stem}_annotated.png"
            ann_img.save(out_img_path)
            # Save YOLO labels
            out_label_path = yolo_labels_dir / f"{img_path.stem}.txt"
            save_yolo_labels_with_classes(current_detections.xyxy, current_classes, pil_image.size, out_label_path)
            print(f"Saved image and labels for {img_path.name}")
            cv2.destroyAllWindows()
            break

        elif key in (ord('q'), ord('Q')):
            print("Quitting without saving for this image.")
            cv2.destroyAllWindows()
            sys.exit(0)

        else:
            print("Key not recognised. Use R, A, T, Enter, or Q.")

print("All images processed.")
