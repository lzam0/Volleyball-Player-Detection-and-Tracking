import os
import cv2
import numpy as np
from tqdm import tqdm

from court.court_mapper import CourtMapper
from trackers.player import PlayerTracker
from trackers.ball import BallTracker
from utils.draw_utils import draw_bbox, draw_point, draw_label
from utils.diagnostics import draw_court_boundary
from utils.video_utils import overlay_tactical_view

def main():
    # --- 1. CONFIGURATION ---
    SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
    
    VIDEO_PATH = os.path.join(SCRIPT_DIR, 'data/video3.mp4')
    COURT_IMG_PATH = os.path.join(SCRIPT_DIR, 'data/court.jpg')
    H_MATRIX_PATH = os.path.join(SCRIPT_DIR, 'court/homography_matrix.npy')
    POINTS_CSV_PATH = os.path.join(SCRIPT_DIR, 'court/court_points.csv')
    OUTPUT_PATH = os.path.join(SCRIPT_DIR, 'output/final_combined.mp4')
    
    # Absolute paths for your custom models
    PLAYER_MODEL_PATH = os.path.join(SCRIPT_DIR, 'models/yolo11n.pt')
    BALL_MODEL_PATH = os.path.join(SCRIPT_DIR, 'models/best.pt') 

    if not os.path.exists(os.path.dirname(OUTPUT_PATH)):
        os.makedirs(os.path.dirname(OUTPUT_PATH))

    # --- 2. ASSETS & CALIBRATION ---
    court_img = cv2.imread(COURT_IMG_PATH)
    if court_img is None:
        print(f"Error: Could not load court image at {COURT_IMG_PATH}")
        return
    court_h, court_w, _ = court_img.shape

    court_mapper = CourtMapper(VIDEO_PATH)
    court_mapper.court_coords = np.array([
        [224, 226], [755, 223], [223, 1295], [754, 1293],
        [221, 761], [756, 759],                         
        [219, 581], [222, 937], [755, 580], [756, 938]  
    ], dtype='float32')

    if os.path.exists(H_MATRIX_PATH) and os.path.exists(POINTS_CSV_PATH):
        H = court_mapper.load_homography(H_MATRIX_PATH)
        video_points = court_mapper.load_points_from_csv(POINTS_CSV_PATH)
    else:
        court_mapper.collect_points()
        H = court_mapper.compute_homography()
        court_mapper.save_homography(H_MATRIX_PATH)
        court_mapper.save_points_to_csv(POINTS_CSV_PATH)
        video_points = court_mapper.points

    # --- 3. ZONE DEFINITIONS ---
    all_pts = np.array(video_points, dtype=np.int32)
    court_boundary = cv2.convexHull(all_pts).reshape((-1, 1, 2))
    far_pts = np.array([video_points[0], video_points[1], video_points[5], video_points[4]], dtype=np.int32)
    close_pts = np.array([video_points[2], video_points[3], video_points[5], video_points[4]], dtype=np.int32)

    # --- 4. TRACKER INITIALIZATION ---
    player_tracker = PlayerTracker(
        model_path=PLAYER_MODEL_PATH, 
        court_boundary=court_boundary,
        far_zone=far_pts.reshape((-1, 1, 2)),
        close_zone=close_pts.reshape((-1, 1, 2)),
        homography_matrix=H
    )
    ball_tracker = BallTracker(model_path=BALL_MODEL_PATH)
    
    # TRAJECTORY LISTS: 
    # 1. For the 2D mini-map
    ball_tactical_trajectory = [] 
    # 2. For the main object detection video frame
    ball_video_trajectory = [] 

    # --- 5. VIDEO PROCESSING ---
    cap = cv2.VideoCapture(VIDEO_PATH)
    fps = cap.get(cv2.CAP_PROP_FPS)
    w, h = int(cap.get(3)), int(cap.get(4))
    out = cv2.VideoWriter(OUTPUT_PATH, cv2.VideoWriter_fourcc(*'mp4v'), fps, (w, h))

    for _ in tqdm(range(int(cap.get(cv2.CAP_PROP_FRAME_COUNT))), desc="Frames"):
        ret, frame = cap.read()
        if not ret: break
        
        detection_frame = frame.copy()
        tactical_view = court_img.copy() 

        # A. Update Players
        player_detections = player_tracker.update(frame)
        for player in player_detections:
            side = player.get('court_side', 'Unknown')
            color = (0, 0, 255) if side == "Far" else (255, 0, 0)
            
            bbox = player['bbox'].astype(int)
            draw_bbox(detection_frame, bbox, color=color)
            draw_label(detection_frame, f"P{player['player_num']}", (bbox[0], bbox[1] - 10), color=color)
            
            raw_cx, raw_cy = player.get('court_pos', (None, None))
            if raw_cx is not None and raw_cy is not None:
                cx, cy = int(raw_cx), int(raw_cy)
                cv2.circle(tactical_view, (cx, cy), 20, color, -1)
                cv2.circle(tactical_view, (cx, cy), 20, (255, 255, 255), 2)
                cv2.putText(tactical_view, str(player['player_num']), (cx - 15, cy + 12),
                            cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 3)

        # B. Ball Detection & Mapping
        ball_bbox = ball_tracker.detect_ball(frame) 
        if ball_bbox is not None:
            # Drawing current box
            draw_bbox(detection_frame, np.array(ball_bbox).astype(int), color=(0, 255, 255), thickness=2)
            
            # Get center for tracking
            v_cx = int((ball_bbox[0] + ball_bbox[2]) / 2)
            v_cy = int((ball_bbox[1] + ball_bbox[3]) / 2)
            
            # Add to Video Trajectory (Main Frame)
            ball_video_trajectory.append((v_cx, v_cy))
            
            # Map and Add to Tactical Trajectory (2D Map)
            court_x, court_y = player_tracker._map_to_court(v_cx, v_cy)
            if court_x is not None and court_y is not None:
                ball_tactical_trajectory.append((int(court_x), int(court_y)))

        # C. Draw Visual Tails (Limit length to keep it clean)
        max_tail = 25 
        if len(ball_video_trajectory) > max_tail: ball_video_trajectory.pop(0)
        if len(ball_tactical_trajectory) > max_tail: ball_tactical_trajectory.pop(0)

        # Draw on Main Video Frame
        for i in range(1, len(ball_video_trajectory)):
            cv2.line(detection_frame, ball_video_trajectory[i-1], 
                     ball_video_trajectory[i], (0, 255, 255), 3)

        # Draw on Tactical View Map
        for i in range(1, len(ball_tactical_trajectory)):
            cv2.line(tactical_view, ball_tactical_trajectory[i-1], 
                     ball_tactical_trajectory[i], (0, 255, 255), 4)

        # Draw current position dot on map
        if ball_tactical_trajectory:
            cv2.circle(tactical_view, ball_tactical_trajectory[-1], 12, (0, 255, 255), -1)

        # --- 6. MERGE & OUTPUT ---
        draw_court_boundary(detection_frame, court_boundary)
        final_frame = overlay_tactical_view(detection_frame, tactical_view, scale=0.25)
        out.write(final_frame)

    cap.release()
    out.release()
    print(f"Analysis complete. Output: {OUTPUT_PATH}")

if __name__ == "__main__":
    main()