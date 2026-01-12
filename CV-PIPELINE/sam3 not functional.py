import cv2
import numpy as np
import torch
from PIL import Image
from transformers import Sam3Processor, Sam3Model

token = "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"

# --- 1. SETUP MODEL ---
device = "cuda" if torch.cuda.is_available() else "cpu"
model = Sam3Model.from_pretrained("facebook/sam3", token=token).to(device)
processor = Sam3Processor.from_pretrained("facebook/sam3", token=token)

# --- 2. HOMOGRAPHY SETUP ---
src_pts = np.array([
    [409, 538], [1494, 542], [1839, 1036], [159, 1039],
    [310, 734], [1629, 737],
    [350, 659], [269, 816], [1578, 663], [1687, 820]
], dtype="float32")

dst_pts = np.array([
    [220, 757], [221, 224], [1298, 754], [1296, 221],
    [760, 757], [761, 219],
    [578, 758], [939, 756], [576, 222], [940, 223]
], dtype="float32")

H, _ = cv2.findHomography(src_pts, dst_pts)

def map_to_court(x, y, matrix):
    point = np.array([[[x, y]]], dtype="float32")
    transformed = cv2.perspectiveTransform(point, matrix)
    return int(transformed[0][0][0]), int(transformed[0][0][1])

# --- 3. TRACKING & SMOOTHING ---
smoothed_players = {}
ALPHA = 0.2

def smooth_point(player_id, new_coords):
    if player_id not in smoothed_players:
        smoothed_players[player_id] = new_coords
        return new_coords

    px, py = smoothed_players[player_id]
    nx, ny = new_coords

    sx = int(px + ALPHA * (nx - px))
    sy = int(py + ALPHA * (ny - py))

    smoothed_players[player_id] = (sx, sy)
    return (sx, sy)

# --- 4. VIDEO SETUP ---
court_img = cv2.imread('CV-PIPELINE/court.jpg')
cap = cv2.VideoCapture('CV-PIPELINE/video3.mp4')

fps = cap.get(cv2.CAP_PROP_FPS)
height, width = court_img.shape[:2]

fourcc = cv2.VideoWriter_fourcc(*'mp4v')
out = cv2.VideoWriter(
    'CV-PIPELINE/2d_tactical_view.mp4',
    fourcc,
    fps,
    (width, height)
)

# --- 5. MAIN LOOP ---
while cap.isOpened():
    ret, frame = cap.read()
    if not ret:
        break

    pil_img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    inputs = processor(images=pil_img, text="players", return_tensors="pt").to(device)

    with torch.no_grad():
        outputs = model(**inputs)

    results = processor.post_process_instance_segmentation(
        outputs, threshold=0.5, target_sizes=[pil_img.size[::-1]]
    )[0]

    current_court_view = court_img.copy()

    boxes = sorted(results["boxes"].tolist(), key=lambda x: x[0])

    for i, box in enumerate(boxes):
        x_min, y_min, x_max, y_max = box

        foot_x = (x_min + x_max) / 2
        foot_y = y_max

        raw_cx, raw_cy = map_to_court(foot_x, foot_y, H)
        cx, cy = smooth_point(i, (raw_cx, raw_cy))

        if 0 <= cx < width and 0 <= cy < height:
            cv2.circle(current_court_view, (cx, cy), 12, (0, 0, 255), -1)
            cv2.putText(
                current_court_view,
                f"P{i}",
                (cx - 10, cy - 15),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (0, 0, 0),
                2
            )

    # WRITE FRAME TO VIDEO
    out.write(current_court_view)

    cv2.imshow('2D Tactical View', current_court_view)
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# --- 6. CLEANUP ---
cap.release()
out.release()
cv2.destroyAllWindows()
