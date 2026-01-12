import cv2
import numpy as np
import os
from ultralytics import YOLO
from tqdm import tqdm

# --- 1. SETTINGS & PATHS ---
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
VIDEO_PATH = os.path.join(SCRIPT_DIR, 'video3.mp4')
COURT_IMG_PATH = os.path.join(SCRIPT_DIR, 'court.jpg')

TACTICAL_OUTPUT = os.path.join(SCRIPT_DIR, 'tactical_analysis.mp4')
DETECTION_OUTPUT = os.path.join(SCRIPT_DIR, 'detection_preview.mp4')

JUMP_HEIGHT_THRESHOLD = 1.15 
STABILIZE_FRAMES = 10         
RECOVERY_DISTANCE_THRESHOLD = 60 # Pixels on the 2D court image to match "lost" players

model = YOLO('yolo11n.pt') 

# --- 2. HOMOGRAPHY SETUP ---
src_pts = np.array([
    [409, 538], [1494, 542], [1839, 1036], [159, 1039],
    [310, 734], [1629, 737],
    [350, 659], [269, 816], [1578, 663], [1687, 820]
], dtype="float32")

dst_pts = np.array([
    [224, 226], [755, 223], [223, 1295], [754, 1293], # 1, 2, 3, 4
    [221, 761], [756, 759],                          # 5, 6
    [219, 581], [222, 937], [755, 580], [756, 938]    # 7, 8, 9, 10
], dtype="float32")

H, _ = cv2.findHomography(src_pts, dst_pts)
court_boundary = src_pts[:4].astype(np.int32)

def map_to_court(x, y, matrix):
    point = np.array([[[x, y]]], dtype="float32")
    transformed = cv2.perspectiveTransform(point, matrix)
    return int(transformed[0][0][0]), int(transformed[0][0][1])

# --- 3. PROCESSING SETUP ---
court_img = cv2.imread(COURT_IMG_PATH)
cap = cv2.VideoCapture(VIDEO_PATH)
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
fps = int(cap.get(cv2.CAP_PROP_FPS))
orig_w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
orig_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

h_out, w_out, _ = court_img.shape
fourcc = cv2.VideoWriter_fourcc(*'mp4v') 
out_tactical = cv2.VideoWriter(TACTICAL_OUTPUT, fourcc, fps, (w_out, h_out))
out_detection = cv2.VideoWriter(DETECTION_OUTPUT, fourcc, fps, (orig_w, orig_h))

# player_history stores: {actual_id: {'mapped_id': int, 'last_cx': int, 'last_cy': int, 'active': bool, ...}}
player_history = {}

print(f"Starting analysis. Saving to:\n1. {TACTICAL_OUTPUT}\n2. {DETECTION_OUTPUT}")

for frame_idx in tqdm(range(total_frames), desc="Processing"):
    ret, frame = cap.read()
    if not ret: break
    
    detection_frame = frame.copy()
    current_court_view = court_img.copy()

    # Reduced confidence to 0.25 to help track diving players
    results = model.track(frame, persist=True, classes=[0], conf=0.25, tracker="bytetrack.yaml", verbose=False)

    # Set all known players to inactive initially for this frame
    for pid in player_history:
        player_history[pid]['active'] = False

    if results[0].boxes.id is not None:
        boxes = results[0].boxes.xyxy.cpu().numpy()
        track_ids = results[0].boxes.id.int().cpu().numpy()
        
        for box, tid in zip(boxes, track_ids):
            x1, y1, x2, y2 = box
            foot_x, foot_y = (x1 + x2) / 2, y2
            current_h = y2 - y1

            # ROI Filter
            is_on_court = cv2.pointPolygonTest(court_boundary, (int(foot_x), int(foot_y)), False)
            if is_on_court < 0: continue 

            # Map the point to get 2D court coordinates for ID matching
            # We use a temp mapping here for the ID recovery check
            temp_cx, temp_cy = map_to_court(foot_x, foot_y, H)

            # --- ID RECOVERY LOGIC ---
            if tid not in player_history:
                resolved_id = tid # Default
                best_dist = RECOVERY_DISTANCE_THRESHOLD
                
                # Check if this "new" tid is actually an "old" tid that stood back up
                for old_id, data in player_history.items():
                    if not data['active']:
                        dist = np.sqrt((temp_cx - data['last_cx'])**2 + (temp_cy - data['last_cy'])**2)
                        if dist < best_dist:
                            best_dist = dist
                            resolved_id = data['mapped_id']
                
                player_history[tid] = {
                    'mapped_id': resolved_id,
                    'last_y': foot_y,
                    'h': current_h,
                    'lock': 0,
                    'last_cx': temp_cx,
                    'last_cy': temp_cy,
                    'active': True
                }
            else:
                player_history[tid]['active'] = True
                resolved_id = player_history[tid]['mapped_id']

            hist = player_history[tid]
            
            # --- JUMP FILTER ---
            is_jumping = (foot_y < hist['last_y'] - 12) or (current_h > hist['h'] * JUMP_HEIGHT_THRESHOLD)
            
            if is_jumping:
                hist['lock'] = STABILIZE_FRAMES
                draw_y = hist['last_y']
            elif hist['lock'] > 0:
                hist['lock'] -= 1
                draw_y = hist['last_y']
            else:
                draw_y = foot_y
                hist['last_y'] = foot_y
            
            hist['h'] = current_h
            
            # Mapping to Court
            cx, cy = map_to_court(foot_x, draw_y, H)
            hist['last_cx'], hist['last_cy'] = cx, cy # Save for next frame recovery

            if 0 <= cx < w_out and 0 <= cy < h_out:
                # Tactical View Drawing
                dot_color = (255, 0, 0) if hist['lock'] > 0 else (0, 0, 255)
                cv2.circle(current_court_view, (cx, cy), 12, dot_color, -1)
                cv2.putText(current_court_view, f"P{resolved_id}", (cx-10, cy-15), 
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 2)

                # Detection View Drawing
                cv2.rectangle(detection_frame, (int(x1), int(y1)), (int(x2), int(y2)), (0, 255, 0), 2)
                cv2.putText(detection_frame, f"ID:{resolved_id}", (int(x1), int(y1)-10), 
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)

    out_tactical.write(current_court_view)
    out_detection.write(detection_frame)
    
    cv2.imshow('Detection Preview', cv2.resize(detection_frame, (640, 360)))
    cv2.imshow('Tactical View', current_court_view)
    
    if cv2.waitKey(1) & 0xFF == ord('q'): break

cap.release()
out_tactical.release()
out_detection.release()
cv2.destroyAllWindows()