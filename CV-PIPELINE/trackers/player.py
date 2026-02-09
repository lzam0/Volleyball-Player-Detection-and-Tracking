import cv2
import numpy as np
from ultralytics import YOLO
import time
from utils.bbox_utils import get_foot_anchor

class PlayerTracker:
    def __init__(self, model_path, court_boundary, close_zone, homography_matrix=None,
                 conf=0.25, imgsz=1280, max_speed_px=80):
        self.model = YOLO(model_path)
        self.court_boundary = court_boundary.astype(np.int32)
        self.close_zone = close_zone.astype(np.int32)
        self.H = homography_matrix
        self.conf = conf
        self.imgsz = imgsz
        self.max_speed_px = max_speed_px

        # Player identity management
        self.player_history = {}
        self.player_num_map = {}
        self.next_player_num = 1
        
        # Performance tracking
        self.inference_times = []

        # Trajectory visualization
        self.foot_trajectories = {}
        self.max_trail = 20

    def _map_to_court(self, x, y):
        """Transforms pixel coordinates to 2D tactical map coordinates."""
        if self.H is None:
            return None, None
        
        pt = np.array([[[float(x), float(y)]]], dtype=np.float32)
        mapped = cv2.perspectiveTransform(pt, self.H)
        
        return mapped[0][0][0], mapped[0][0][1]

    def update(self, frame):
        """
        Process a frame and return detections for players in the close zone.
        
        Returns:
            List of detection dicts with keys: track_id, player_num, bbox, foot, court_pos
        """
        detections = []

        start = time.time()

        # Run YOLO tracking with ByteTrack
        results = self.model.track(
            frame, persist=True, classes=[0], conf=self.conf, 
            imgsz=self.imgsz, tracker="bytetrack.yaml", verbose=False
        )

        end = time.time()
        self.inference_times.append(end - start)

        # Exit early if no detections
        if not results or results[0].boxes.id is None:
            return detections

        used_this_frame = set()

        boxes = results[0].boxes.xyxy.cpu().numpy()
        track_ids = results[0].boxes.id.int().cpu().numpy()

        # Mark all known players as inactive
        for pid in self.player_history:
            self.player_history[pid]["active"] = False

        for bbox, tid in zip(boxes, track_ids):
            # Get foot position for spatial analysis
            foot_x, foot_y, h = get_foot_anchor(bbox, foot_offset=0.02)
            pt = (float(foot_x), float(foot_y))

            # Filter 1: Must be within court boundary
            if cv2.pointPolygonTest(self.court_boundary, pt, False) < 0:
                continue

            # Filter 2: Must be in close zone
            if cv2.pointPolygonTest(self.close_zone, pt, False) < 0:
                continue

            # ID Persistence Logic: Match new track_ids to existing player_nums
            if tid not in self.player_num_map:
                found_match = False
                
                # Try to match with recently inactive players
                for old_tid, data in self.player_history.items():
                    potential_num = self.player_num_map.get(old_tid)

                    if not data["active"] and potential_num not in used_this_frame:
                        # Calculate distance from last known position
                        dist = np.sqrt((foot_x - data["last_x"])**2 + (foot_y - data["last_y"])**2)
                        
                        # If close enough, assume it's the same player
                        if dist < self.max_speed_px:
                            self.player_num_map[tid] = self.player_num_map[old_tid]
                            found_match = True
                            break
                
                # No match found - assign new player number
                if not found_match:
                    self.player_num_map[tid] = self.next_player_num
                    self.next_player_num += 1
            
            # Get final player ID
            final_player_num = self.player_num_map[tid]
            used_this_frame.add(final_player_num)
                                
            # Update player history with smoothing
            if tid not in self.player_history:
                self.player_history[tid] = {
                    "last_x": foot_x, 
                    "last_y": foot_y, 
                    "height": h, 
                    "active": True
                }
            else:
                hist = self.player_history[tid]
                # Exponential smoothing (80% new, 20% old)
                foot_x = 0.8 * foot_x + 0.2 * hist["last_x"]
                foot_y = 0.8 * foot_y + 0.2 * hist["last_y"]
                hist.update({
                    "last_x": foot_x, 
                    "last_y": foot_y, 
                    "active": True
                })
            
            # Update trajectory trail
            if final_player_num not in self.foot_trajectories:
                self.foot_trajectories[final_player_num] = []

            self.foot_trajectories[final_player_num].append((int(foot_x), int(foot_y)))

            # Keep trail length bounded
            if len(self.foot_trajectories[final_player_num]) > self.max_trail:
                self.foot_trajectories[final_player_num].pop(0)

            # Map to court coordinates
            cx, cy = self._map_to_court(foot_x, foot_y)

            # Add to detections
            detections.append({
                "track_id": tid,
                "player_num": final_player_num,
                "bbox": bbox,
                "foot": (int(foot_x), int(foot_y)),
                "court_pos": (cx, cy)
            })

        return detections
    
    def draw_foot_trails(self, frame):
        """Draw trajectory lines for all tracked players."""
        for player_num, pts in self.foot_trajectories.items():
            for i in range(1, len(pts)):
                cv2.line(
                    frame,
                    pts[i - 1],
                    pts[i],
                    (0, 255, 0),  # Green trail
                    2
                )