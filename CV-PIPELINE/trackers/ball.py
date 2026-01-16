import cv2
import numpy as np
from ultralytics import YOLO

class BallTracker:
    def __init__(self, model_path):
        # Load the YOLOv8 model
        self.model = YOLO(model_path)
        self.trajectory = []

    def detect_ball(self, frame):
        # Set classes=[0] to target your custom volleyball detection
        results = self.model.predict(frame, conf=0.25, classes=[0], imgsz=640, verbose=False)
        
        for result in results:
            if len(result.boxes) > 0:
                # Return the coordinates for the main.py bounding box
                return result.boxes[0].xyxy[0].cpu().numpy()
        return None