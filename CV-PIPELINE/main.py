import os
import cv2
import numpy as np
from court.court_mapper import CourtMapper
from trackers.player import PlayerTracker
from trackers.ball import BallTracker
from utils.video_utils import process_video

def main():
    # --- 1. CONFIGURATION & PATHS ---
    SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
    
    VIDEO_PATH = os.path.join(SCRIPT_DIR, 'data/video3.mp4')
    COURT_IMG_PATH = os.path.join(SCRIPT_DIR, 'data/court.jpg')
    H_MATRIX_PATH = os.path.join(SCRIPT_DIR, 'court/homography_matrix.npy')
    POINTS_CSV_PATH = os.path.join(SCRIPT_DIR, 'court/court_points.csv')
    OUTPUT_PATH = os.path.join(SCRIPT_DIR, 'output/final_combined.mp4')
    
    PLAYER_MODEL_PATH = os.path.join(SCRIPT_DIR, 'models/yolo11n.pt')
    BALL_MODEL_PATH = os.path.join(SCRIPT_DIR, 'models/best.pt')

    if not os.path.exists(os.path.dirname(OUTPUT_PATH)):
        os.makedirs(os.path.dirname(OUTPUT_PATH))

    # --- 2. CALIBRATION & HOMOGRAPHY ---
    court_img = cv2.imread(COURT_IMG_PATH)
    court_mapper = CourtMapper(VIDEO_PATH)

    # Load or collect points for the Homography Matrix (H)
    if os.path.exists(H_MATRIX_PATH) and os.path.exists(POINTS_CSV_PATH):
        H = court_mapper.load_homography(H_MATRIX_PATH)
        video_points = court_mapper.load_points_from_csv(POINTS_CSV_PATH)
    else:
        court_mapper.collect_points()
        H = court_mapper.compute_homography()
        court_mapper.save_homography(H_MATRIX_PATH)
        court_mapper.save_points_to_csv(POINTS_CSV_PATH)
        video_points = court_mapper.points

    # --- 3. TRACKER INITIALIZATION ---
    all_pts = np.array(video_points, dtype=np.int32)
    court_boundary = cv2.convexHull(all_pts).reshape((-1, 1, 2))
    
    # Define zones for player side detection
    far_pts = np.array([video_points[0], video_points[1], video_points[5], video_points[4]], dtype=np.int32)
    close_pts = np.array([video_points[2], video_points[3], video_points[5], video_points[4]], dtype=np.int32)

    player_tracker = PlayerTracker(
        model_path=PLAYER_MODEL_PATH, 
        court_boundary=court_boundary,
        far_zone=far_pts.reshape((-1, 1, 2)),
        close_zone=close_pts.reshape((-1, 1, 2)),
        homography_matrix=H
    )
    
    # The BallTracker now handles its own trajectory history internally
    ball_tracker = BallTracker(model_path=BALL_MODEL_PATH, max_history=25)

    process_video(
        video_path=VIDEO_PATH,
        output_path=OUTPUT_PATH,
        player_tracker=player_tracker,
        ball_tracker=ball_tracker,
        court_mapper=court_mapper,
        court_img=court_img,
        court_boundary=court_boundary,
        H=H
    )

    print(f"Analysis complete. Output saved to: {OUTPUT_PATH}")

if __name__ == "__main__":
    main()