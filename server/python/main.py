import argparse, os, sys, cv2, json, numpy as np
from datetime import datetime
from court.court_mapper import CourtMapper
from trackers.player import PlayerTracker
from trackers.pose_estimator import PoseEstimator
from utils.video_utils import process_video

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WEIGHTS_DIR = os.path.join(BASE_DIR, 'weights')
os.makedirs(WEIGHTS_DIR, exist_ok=True)

MODEL_PATHS = {
    # YOLOv8
    "yolov8n": os.path.join(WEIGHTS_DIR, 'yolov8n.pt'),
    "yolov8s": os.path.join(WEIGHTS_DIR, 'yolov8s.pt'),
    "yolov8m": os.path.join(WEIGHTS_DIR, 'yolov8m.pt'),
    "yolov8l": os.path.join(WEIGHTS_DIR, 'yolov8l.pt'),
    "yolov8x": os.path.join(WEIGHTS_DIR, 'yolov8x.pt'),
    # YOLO11
    "yolov11n": os.path.join(WEIGHTS_DIR, 'yolo11n.pt'),
    "yolov11s": os.path.join(WEIGHTS_DIR, 'yolo11s.pt'),
    "yolov11m": os.path.join(WEIGHTS_DIR, 'yolo11m.pt'),
    "yolov11l": os.path.join(WEIGHTS_DIR, 'yolo11l.pt'),
    "yolov11x": os.path.join(WEIGHTS_DIR, 'yolo11x.pt'),
    # YOLO26
    "yolo26n": os.path.join(WEIGHTS_DIR, 'yolo26n.pt'),
    "yolo26s": os.path.join(WEIGHTS_DIR, 'yolo26s.pt'),
    "yolo26m": os.path.join(WEIGHTS_DIR, 'yolo26m.pt'),
    "yolo26l": os.path.join(WEIGHTS_DIR, 'yolo26l.pt'),
    "yolo26x": os.path.join(WEIGHTS_DIR, 'yolo26x.pt'),
    # Pose
    "yolov11s-pose": os.path.join(WEIGHTS_DIR, 'yolo11s-pose.pt'),
}

def log(stage, message, **kwargs):
    payload = {"stage": stage, "message": message, **kwargs}
    print(json.dumps(payload), flush=True)


def main(video_path, model, process_every_n=2, imgsz=640, enable_tactical=True, max_trail=10, pose_model=None):
    """
    Main analysis pipeline with optimization parameters
    
    Args:
        video_path: Path to input video
        model: Model key/path
        process_every_n: Run inference every N frames (2 = 2x speedup)
        imgsz: YOLO input image size (640 recommended, 480 for faster)
        enable_tactical: Whether to render tactical overlay
        max_trail: Maximum trail length (10 = half the drawing calls vs 20)
    """
    model_path = MODEL_PATHS.get(model, model)
    _original_dir = None
    if not os.path.exists(model_path):
        # chdir to weights/ so Ultralytics downloads the file there
        _original_dir = os.getcwd()
        os.chdir(WEIGHTS_DIR)
        model_path = os.path.basename(model_path)

    log("init", "Starting analysis pipeline",
        model=model,
        model_exists=os.path.exists(model_path),
        process_every_n_frames=process_every_n,
        imgsz=imgsz,
        enable_tactical=enable_tactical,
        max_trail=max_trail,
        pose_model=pose_model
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

    # Initialize PlayerTracker with optimization parameters
    log("tracker", "Initializing player tracker", 
        model=model_path,
        imgsz=imgsz,
        max_trail=max_trail
    )
    player_tracker = PlayerTracker(
        model_path=model_path,
        court_boundary=court_boundary,
        close_zone=close_pts.reshape((-1, 1, 2)),
        homography_matrix=H,
        imgsz=imgsz,  # OPTIMIZATION: Configurable resolution
        max_trail=max_trail  # OPTIMIZATION: Reduced trail length
    )
    if _original_dir:
        os.chdir(_original_dir)

    # Initialize pose estimator if requested
    pose_estimator = None
    if pose_model:
        log("tracker", "Initializing pose estimator", pose_model=pose_model)
        pose_estimator = PoseEstimator(pose_model)

    # Load court reference image
    court_img_path = os.path.join(os.path.dirname(__file__), 'court', 'court.png')
    if os.path.exists(court_img_path):
        court_img = cv2.imread(court_img_path)
        log("court", "Court reference image loaded")
    else:
        log("warning", "Court image not found, tactical view will be disabled")
        court_img = None
        enable_tactical = False  # Force disable if no court image

    # Output video path — unique per run to preserve previous analyses
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    output_filename = f"output-{model}-{imgsz}px-{timestamp}.mp4"
    output_video_path = os.path.join(output_dir, output_filename)

    log("processing", "Starting video processing")

    # Process video with optimization parameters
    process_video(
        video_path=video_path,
        output_path=output_video_path,
        player_tracker=player_tracker,
        court_mapper=mapper,
        court_img=court_img,
        court_boundary=court_boundary,
        H=H,
        process_every_n_frames=process_every_n,
        enable_tactical_view=enable_tactical,
        pose_estimator=pose_estimator,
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
        description="Analyze volleyball video with player tracking (optimized)."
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
    parser.add_argument(
        "--process_every_n",
        type=int,
        default=2,
        help="Run inference every N frames (2 = 2x faster, default: 2)"
    )
    parser.add_argument(
        "--imgsz",
        type=int,
        default=640,
        choices=[480, 640, 1280],
        help="YOLO input image size (480=fastest, 640=balanced, 1280=accurate, default: 640)"
    )
    parser.add_argument(
        "--no_tactical",
        action="store_true",
        help="Disable tactical overlay for faster processing"
    )
    parser.add_argument(
        "--max_trail",
        type=int,
        default=10,
        help="Maximum trajectory trail length (default: 10)"
    )
    parser.add_argument(
        "--pose_model",
        type=str,
        default=None,
        choices=["yolov8-pose", "yolov11-pose", "yolo26-pose"],
        help="Optional pose estimation model (default: disabled)"
    )

    args = parser.parse_args()

    try:
        results = main(
            args.video_path,
            args.model,
            process_every_n=args.process_every_n,
            imgsz=args.imgsz,
            enable_tactical=not args.no_tactical,
            max_trail=args.max_trail,
            pose_model=args.pose_model,
        )
    except Exception as e:
        log("error", str(e))
        import traceback
        traceback.print_exc()
        exit(1)