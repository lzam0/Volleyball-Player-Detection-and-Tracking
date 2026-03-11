import argparse, os, sys, cv2, json, numpy as np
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

def log(stage, message, **kwargs):
    payload = {"stage": stage, "message": message, **kwargs}
    print(json.dumps(payload), flush=True)


def main(video_path, model):
    """
    Main analysis pipeline
    """
    model_path = MODEL_PATHS.get(model, model)

    log("init", "Starting analysis pipeline",
        model=model,
        model_exists=os.path.exists(model_path)
    )

    output_dir = os.path.dirname(video_path)
    os.makedirs(output_dir, exist_ok=True)

    # Paths to pre-computed files
    H_path = os.path.join(output_dir, "homography.npy")
    points_csv_path = os.path.join(output_dir, "court_points.csv")

    # Verify prerequisites
    if not os.path.exists(H_path):
        raise FileNotFoundError("Homography matrix not found. Run homography computation first.")
    if not os.path.exists(points_csv_path):
        raise FileNotFoundError("Court points CSV not found. Annotate court points first.")

    # Initialize CourtMapper and load data
    log("court", "Loading court data")
    mapper = CourtMapper(video_path)
    H = mapper.load_homography(H_path)
    mapper.load_points_from_csv(points_csv_path)
    video_points = mapper.points
    log("court", "Court data loaded", point_count=len(video_points))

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

    # Initialize PlayerTracker
    log("tracker", "Initializing player tracker", model=model_path)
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
        log("court", "Court reference image loaded")
    else:
        log("warning", "Court image not found, tactical view will be disabled")
        court_img = None

    # Output video path
    output_video_path = os.path.join(output_dir, "output.mp4")

    log("processing", "Starting video processing")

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

    log("complete", "Pipeline finished successfully", **result)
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
    except Exception as e:
        log("error", str(e))
        import traceback
        traceback.print_exc()
        exit(1)