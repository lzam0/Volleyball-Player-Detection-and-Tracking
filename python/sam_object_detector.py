import os
import sys
import subprocess
import cv2
import numpy as np
import urllib.request

# --- Auto-install segment-anything if missing ---
try:
    import segment_anything
except ImportError:
    print("segment-anything not found. Installing now...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "git+https://github.com/facebookresearch/segment-anything.git"])
    import segment_anything

from segment_anything import sam_model_registry, SamPredictor

# --- Download SAM checkpoint if missing ---
checkpoint_url = "https://dl.fbaipublicfiles.com/segment_anything/sam_vit_b_01ec64.pth"
checkpoint_path = "sam_vit_b_01ec64.pth"

if not os.path.exists(checkpoint_path):
    print("Downloading SAM checkpoint...")
    urllib.request.urlretrieve(checkpoint_url, checkpoint_path)
    print("Checkpoint downloaded.")

# --- Paths ---
script_dir = os.path.dirname(os.path.abspath(__file__))
video_path = os.path.join(script_dir, "./training_videos/training_video.mp4")
video_path = os.path.abspath(video_path)
print("Using video path:", video_path)

output_image_folder = os.path.join(script_dir, "dataset/images")
output_label_folder = os.path.join(script_dir, "dataset/labels")
os.makedirs(output_image_folder, exist_ok=True)
os.makedirs(output_label_folder, exist_ok=True)

# --- Load SAM model ---
sam = sam_model_registry["vit_b"](checkpoint=checkpoint_path)
predictor = SamPredictor(sam)

# --- Open video ---
cap = cv2.VideoCapture(video_path)
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
interval = max(total_frames // 10, 1)
frame_indices = [i * interval for i in range(10)]

# --- Globals for mouse callback ---
click_coords = []
click_classes = []
frame_copy = None
yolo_labels = []

def mouse_callback(event, x, y, flags, param):
    global click_coords, click_classes, frame_copy, yolo_labels, predictor
    if event == cv2.EVENT_LBUTTONDOWN:
        point = [x, y]
        click_coords.append(point)
        print(f"Clicked at: {x}, {y}")
        cv2.circle(frame_copy, (x, y), 5, (0,255,0), -1)
        cv2.imshow(f"Frame {idx+1}", frame_copy)

        # Ask user for class
        while True:
            cls = input("Enter class for this object (0=ball, 1=close player, 2=far player): ")
            if cls in ["0","1","2"]:
                class_id = int(cls)
                click_classes.append(class_id)
                break
            else:
                print("Invalid input. Press 0, 1, or 2.")

        # --- Immediately predict SAM mask ---
        predictor.set_image(frame_copy)
        point_np = np.array([point], dtype=float)
        masks, _, _ = predictor.predict(point_coords=point_np, point_labels=np.array([1]), multimask_output=False)
        mask = masks[0]

        # Draw mask overlay for visual feedback
        overlay = frame_copy.copy()
        overlay[mask > 0] = (0, 0, 255)  # red overlay
        alpha = 0.5
        cv2.addWeighted(overlay, alpha, frame_copy, 1 - alpha, 0, frame_copy)
        cv2.imshow(f"Frame {idx+1}", frame_copy)

        # Convert mask to YOLO label
        ys, xs = np.where(mask)
        if len(xs) > 0 and len(ys) > 0:
            h, w, _ = frame_copy.shape
            x_min, x_max = xs.min(), xs.max()
            y_min, y_max = ys.min(), ys.max()
            x_center = ((x_min + x_max)/2) / w
            y_center = ((y_min + y_max)/2) / h
            box_width = (x_max - x_min) / w
            box_height = (y_max - y_min) / h
            yolo_labels.append(f"{class_id} {x_center:.6f} {y_center:.6f} {box_width:.6f} {box_height:.6f}")
        else:
            print("Warning: empty mask, skipping YOLO label.")

# --- Process frames ---
for idx, frame_no in enumerate(frame_indices):
    cap.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
    ret, frame = cap.read()
    if not ret:
        print(f"Frame {idx+1} not readable, skipping.")
        continue

    click_coords = []
    click_classes = []
    yolo_labels = []
    frame_copy = frame.copy()

    cv2.imshow(f"Frame {idx+1}", frame_copy)
    cv2.setMouseCallback(f"Frame {idx+1}", mouse_callback)


    print(f"\n--- Frame {idx+1} ---")
    print("Click on objects in the frame. Press Enter key in the window when done with this frame.")

    while True:
        cv2.imshow(f"Frame {idx+1}", frame_copy)
        key = cv2.waitKey(1) & 0xFF
        if key == 13:  # Enter key to finish frame
            break

    cv2.destroyAllWindows()

    # Save original frame
    image_path = os.path.join(output_image_folder, f"frame_{idx+1}.png")
    cv2.imwrite(image_path, frame)

    # Save YOLO labels
    if yolo_labels:
        label_path = os.path.join(output_label_folder, f"frame_{idx+1}.txt")
        with open(label_path, "w") as f:
            f.write("\n".join(yolo_labels))

cap.release()
print("YOLO dataset created successfully!")
