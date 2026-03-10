import argparse
import os
import sys
import cv2
import numpy as np
from court.court_mapper import CourtMapper
from trackers.player import PlayerTracker
from utils.video_utils import process_video

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATHS = {
    "yolov8n": os.path.join(BASE_DIR, 'models', 'yolov8n.pt'),
    "yolov8s": os.path.join(BASE_DIR, 'models', 'yolov8s.pt'),
    "yolov11n": os.path.join(BASE_DIR, 'models', 'yolo11n.pt'),
    "yolov11s": os.path.join(BASE_DIR, 'models', 'yolo11s.pt'),
    "yolov11s-pose": os.path.join(BASE_DIR, 'models', 'yolo11s-pose.pt'),
}

def main(video_path, model):
    """
    Main analysis pipeline
    """
    model_path = MODEL_PATHS.get(model, model)

    print(f"Selected model key: {model}")
    print(f"Resolved model path: {model_path}")
    print(f"Model file exists: {os.path.exists(model_path)}")
        
    output_dir = os.path.dirname(video_path)
    os.makedirs(output_dir, exist_ok=True)

    print(f"Processing video: {video_path}")
    print(f"Output directory: {output_dir}")

    # Paths to pre-computed files
    H_path = os.path.join(output_dir, "homography.npy")
    points_csv_path = os.path.join(output_dir, "court_points.csv")

    # Verify prerequisites
    if not os.path.exists(H_path):
        raise FileNotFoundError(f"Homography matrix not found. Run homography computation first.")
    if not os.path.exists(points_csv_path):
        raise FileNotFoundError(f"Court points CSV not found. Annotate court points first.")

    # Initialize CourtMapper and load data
    mapper = CourtMapper(video_path)
    H = mapper.load_homography(H_path)
    mapper.load_points_from_csv(points_csv_path)
    video_points = mapper.points

    print(f"Loaded {len(video_points)} court points")

    # Create court boundary
    all_pts = np.array(video_points, dtype=np.int32)
    court_boundary = cv2.convexHull(all_pts).reshape((-1, 1, 2))
    
    # Define zones for player side detection
    close_pts = np.array([
        video_points[2], 
        video_points[3], 
        video_points[5], 
        video_points[4]
    ], dtype=np.int32)

    # Select Model
    model_path = MODEL_PATHS.get(model, model)

    print(f"Initializing player tracker with model: {model_path}")

    # Initialize PlayerTracker
    player_tracker = PlayerTracker(
        model_path=model_path, 
        court_boundary=court_boundary,
        close_zone=close_pts.reshape((-1, 1, 2)),
        homography_matrix=H
    )

    # Load court reference image
    court_img_path = os.path.join(os.path.dirname(__file__), 'court', 'court.png')

    if os.path.exists(court_img_path):
        court_img = cv2.imread(court_img_path)
        print(f"Loaded court reference image: {court_img_path}")
    else:
        print(f"Warning: Court image not found at {court_img_path}, tactical view will be disabled")
        court_img = None

    # Output video path
    output_video_path = os.path.join(output_dir, "output.mp4")

    print("Starting video processing...")

    # Process video
    process_video(
        video_path=video_path,
        output_path=output_video_path,
        player_tracker=player_tracker,
        court_mapper=mapper,
        court_img=court_img,
        court_boundary=court_boundary,
        H=H
    )

    result = {
        "homography": H_path,
        "court_points": points_csv_path,
        "output_video": output_video_path,
        "status": "success"
    }
    
    print("SUCCESS:", result)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Analyze volleyball video with player tracking."
    )
    parser.add_argument(
        "--video_path", 
        type=str, 
        required=True, 
        help="Path to the input video."
    )
    parser.add_argument(
        "--model", 
        type=str, 
        default="yolov11n",
        choices=list(MODEL_PATHS.keys()),
        help="YOLO model to use (default: yolov11n)"
    )
    
    args = parser.parse_args()

    try:
        results = main(args.video_path, args.model)
        print("\n=== Pipeline Complete ===")
        for key, value in results.items():
            print(f"{key}: {value}")
    except Exception as e:
        print(f"ERROR: {str(e)}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        exit(1)