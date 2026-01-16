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
    
    if not os.path.exists(os.path.dirname(OUTPUT_PATH)):
        os.makedirs(os.path.dirname(OUTPUT_PATH))

    # --- 2. ASSETS & CALIBRATION ---
    court_img = cv2.imread(COURT_IMG_PATH)
    if court_img is None:
        print(f"Error: Could not load court image at {COURT_IMG_PATH}")
        return
    court_h, court_w, _ = court_img.shape # 980x1520

    court_mapper = CourtMapper(VIDEO_PATH)

    # Destination pixels for your 980x1520 court.jpg
    # Ensure these indices match the order you click in the video!
    court_mapper.court_coords = np.array([
        [224, 226], [755, 223], [223, 1295], [754, 1293], # 1, 2, 3, 4 (Corners)
        [221, 761], [756, 759],                          # 5, 6 (Net)
        [219, 581], [222, 937], [755, 580], [756, 938]   # 7, 8, 9, 10 (Attack Lines)
    ], dtype='float32')

    # Load points and compute H
    if os.path.exists(H_MATRIX_PATH) and os.path.exists(POINTS_CSV_PATH):
        print("Loading existing calibration...")
        H = court_mapper.load_homography(H_MATRIX_PATH)
        video_points = court_mapper.load_points_from_csv(POINTS_CSV_PATH)
    else:
        print("Calibration files missing. Starting manual selection...")
        court_mapper.collect_points()
        H = court_mapper.compute_homography()
        court_mapper.save_homography(H_MATRIX_PATH)
        court_mapper.save_points_to_csv(POINTS_CSV_PATH)
        video_points = court_mapper.points

    # --- 3. ZONE DEFINITIONS ---
    # Convert points list to numpy array for CV2 polygon testing
    all_pts = np.array(video_points, dtype=np.int32)
    court_boundary = cv2.convexHull(all_pts).reshape((-1, 1, 2))
    
    # Far Court: IDs 1, 2, 6, 5 (Indices 0, 1, 5, 4)
    far_pts = np.array([video_points[0], video_points[1], video_points[5], video_points[4]], dtype=np.int32)
    # Close Court: IDs 3, 4, 6, 5 (Indices 2, 3, 5, 4)
    close_pts = np.array([video_points[2], video_points[3], video_points[5], video_points[4]], dtype=np.int32)

    # --- 4. TRACKER INITIALIZATION ---
    player_tracker = PlayerTracker(
        model_path='models/yolo11n.pt', 
        court_boundary=court_boundary,
        far_zone=far_pts.reshape((-1, 1, 2)),
        close_zone=close_pts.reshape((-1, 1, 2)),
        homography_matrix=H
    )
    ball_tracker = BallTracker()

    # --- 5. VIDEO PROCESSING ---
    cap = cv2.VideoCapture(VIDEO_PATH)
    fps = cap.get(cv2.CAP_PROP_FPS)
    w, h = int(cap.get(3)), int(cap.get(4))
    out = cv2.VideoWriter(OUTPUT_PATH, cv2.VideoWriter_fourcc(*'mp4v'), fps, (w, h))

    print(f"Processing video: {w}x{h} at {fps} FPS")

    for _ in tqdm(range(int(cap.get(cv2.CAP_PROP_FRAME_COUNT))), desc="Frames"):
        ret, frame = cap.read()
        if not ret: break
        
        detection_frame = frame.copy()
        tactical_view = court_img.copy() # Fresh copy for every frame

        # Update Tracker
        player_detections = player_tracker.update(frame)
        
        for player in player_detections:
            # Color logic
            side = player.get('court_side', 'Unknown')
            color = (0, 0, 255) if side == "Far" else (255, 0, 0)
            
            # A. DRAW ON MAIN POV
            bbox = player['bbox'].astype(int)
            draw_bbox(detection_frame, bbox, color=color)
            draw_label(detection_frame, f"P{player['player_num']}", (bbox[0], bbox[1] - 10), color=color)
            
            # B. DRAW ON TACTICAL VIEW (2D Map)
            # Pull coordinates from player.py
            raw_cx, raw_cy = player.get('court_pos', (None, None))
            
            if raw_cx is not None and raw_cy is not None:
                cx, cy = int(raw_cx), int(raw_cy)
                
                # Check bounds before drawing to prevent crashes or "edge stuck" nodes
                if 0 <= cx < court_w and 0 <= cy < court_h:
                    # Plot the player circle
                    cv2.circle(tactical_view, (cx, cy), 20, color, -1)
                    # White border
                    cv2.circle(tactical_view, (cx, cy), 20, (255, 255, 255), 2)
                    # Number label inside circle
                    cv2.putText(tactical_view, str(player['player_num']), (cx - 15, cy + 12),
                                cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 3)

        # Ball Detection
        ball_pos = ball_tracker.detect_ball(frame)
        if ball_pos:
            draw_point(detection_frame, ball_pos, color=(0, 255, 255))

        # --- 6. MERGE & OUTPUT ---
        # Add visual court boundary on main video for diagnostic
        draw_court_boundary(detection_frame, court_boundary)

        # Apply your overlay function
        final_frame = overlay_tactical_view(detection_frame, tactical_view, scale=0.25)
        
        out.write(final_frame)

    cap.release()
    out.release()
    print(f"Analysis complete. File saved to: {OUTPUT_PATH}")

if __name__ == "__main__":
    main()