from ultralytics import YOLO
import numpy as np
import os

KEYPOINT_NAMES = [
    "nose", "left_eye", "right_eye", "left_ear", "right_ear",
    "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
    "left_wrist", "right_wrist", "left_hip", "right_hip",
    "left_knee", "right_knee", "left_ankle", "right_ankle",
]

MODEL_NAME_MAP = {
    "yolov8-pose":  "yolov8m-pose",
    "yolov11-pose": "yolo11m-pose",
    "yolo26-pose":  "yolo26m-pose",
}

# Resolve weights directory relative to this file: server/python/weights/
_WEIGHTS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "weights")
os.makedirs(_WEIGHTS_DIR, exist_ok=True)


class PoseEstimator:
    def __init__(self, model_name: str, min_crop_size: int = 32):
        ultralytics_name = MODEL_NAME_MAP.get(model_name, model_name)
        weight_path = os.path.join(_WEIGHTS_DIR, f"{ultralytics_name}.pt")

        # If not already downloaded, chdir to weights/ so Ultralytics saves it there
        if not os.path.exists(weight_path):
            _orig_dir = os.getcwd()
            os.chdir(_WEIGHTS_DIR)
            self.model = YOLO(f"{ultralytics_name}.pt")
            os.chdir(_orig_dir)
        else:
            self.model = YOLO(weight_path)

        self.min_crop_size = min_crop_size

    def estimate(self, crop_img) -> list[dict] | None:
        """Run pose estimation on a cropped player image.

        Returns list of 17 keypoint dicts with crop-local coordinates,
        or None if the crop is too small or no keypoints detected.
        """
        # Check crop size before running model
        h, w = crop_img.shape[:2]
        if h < self.min_crop_size or w < self.min_crop_size:
            return None

        # Run pose estimation model on the cropped image
        results = self.model(crop_img, verbose=False)
        if not results or results[0].keypoints is None:
            return None

        # Extract keypoints data: shape (num_people, 17, 3) for x, y, confidence
        kps_data = results[0].keypoints.data
        if kps_data is None or len(kps_data) == 0:
            return None

        # Take the first (highest confidence) person detection
        kps = kps_data[0].cpu().numpy()  # shape (17, 3): x, y, conf
        
        # Convert to list of dicts with keypoint info
        keypoints = []
        for idx, (x, y, conf) in enumerate(kps):
            keypoints.append({
                "index": idx,
                "name": KEYPOINT_NAMES[idx],
                "x": float(x),
                "y": float(y),
                "conf": float(conf),
            })
        return keypoints

