import cv2
import numpy as np
import time
from ultralytics import YOLO

class BallTracker:
    def __init__(self, model_path, max_history=25):
        # Load the YOLOv8 model
        self.model = YOLO(model_path)
        self.trajectory = []

        # Ball trajectory management
        self.max_history = max_history
        self.video_trajectory = []
        self.tactical_trajectory = []
        self.inference_times = []


    def update(self, frame, homography_matrix=None):
        """
        Processes a frame to detect the ball and update trajectories.
        """
        # create a bounding box with the detected ball in frame
        bbox = self.detect_ball(frame)

        if bbox is not None:
            # Calculate the horizontal center (v_cx) and vertical center (v_cy) 
            # by averaging the bounding box corner coordinates
            v_cx = int((bbox[0] + bbox[2]) / 2)
            v_cy = int((bbox[1] + bbox[3]) / 2)

            # Store the pixel-space center point to the main video trajectory list
            self.video_trajectory.append((v_cx, v_cy))
            
            # Map to tactical coordinates if homography calculation is provided
            if homography_matrix is not None:
                # Transform the pixel coordinates (x,y) into 2D court coordinates (x',y')
                t_pos = self._map_to_tactical(v_cx, v_cy, homography_matrix)

                # Save mapping for the mini-map drawing
                if t_pos:
                    self.tactical_trajectory.append(t_pos)

        # Check if the list of points exceeds the length of tail
        # This is for detection view and 2d view
        if len(self.video_trajectory) > self.max_history:
            self.video_trajectory.pop(0)

        if len(self.tactical_trajectory) > self.max_history:
            self.tactical_trajectory.pop(0)
            
        return bbox
    
    def detect_ball(self, frame):

        start = time.time()

        # Set classes=[0] to target your custom volleyball detection
        results = self.model.predict(frame, conf=0.25, classes=[0], imgsz=640, verbose=False)
        
        end = time.time()

        self.inference_times.append(end - start)


        for result in results:
            if len(result.boxes) > 0:
                # Return the coordinates for the main.py bounding box
                return result.boxes[0].xyxy[0].cpu().numpy()
        return None
    
    def _map_to_tactical(self, x, y, H):
        """Internal helper to convert video points to court points."""
        point = np.array([[[x, y]]], dtype='float32')
        transformed = cv2.perspectiveTransform(point, H)
        return int(transformed[0][0][0]), int(transformed[0][0][1])

    def draw_trajectories(self, video_frame, tactical_frame):
        """Draws the trajectory lines on both the main frame and tactical map."""
        # Draw on Main Video
        for i in range(1, len(self.video_trajectory)):
            cv2.line(video_frame, self.video_trajectory[i-1], 
                     self.video_trajectory[i], (0, 255, 255), 3)

        # Draw on Tactical View
        for i in range(1, len(self.tactical_trajectory)):
            cv2.line(tactical_frame, self.tactical_trajectory[i-1], 
                     self.tactical_trajectory[i], (0, 255, 255), 4)
