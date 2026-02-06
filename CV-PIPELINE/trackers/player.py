import cv2
import numpy as np
from ultralytics import YOLO
import time
from utils.bbox_utils import get_foot_anchor

class PlayerTracker:
    def __init__(self, model_path, court_boundary, far_zone, close_zone, homography_matrix=None,
                 conf=0.25, imgsz=1280, max_speed_px=100):
        self.model = YOLO(model_path)
        self.court_boundary = court_boundary.astype(np.int32)
        self.far_zone = far_zone.astype(np.int32)
        self.close_zone = close_zone.astype(np.int32)
        self.H = homography_matrix
        self.conf = conf
        self.imgsz = imgsz
        self.max_speed_px = max_speed_px

        self.player_history = {}
        self.player_num_map = {}
        self.next_player_num = 1
        self.inference_times = []

        # Tracers
        self.foot_trajectories = {}
        self.max_trail = 20

    def _map_to_court(self, x, y):
        """Transforms pixel coordinates to 2D tactical map coordinates."""
        if self.H is None:
            return None, None
        
        pt = np.array([[[float(x), float(y)]]], dtype=np.float32)
        
        # Perform transformation
        mapped = cv2.perspectiveTransform(pt, self.H)
        
        # Extract and return as floats
        return mapped[0][0][0], mapped[0][0][1]

    def update(self, frame):
        detections = []

        start = time.time()

        # Run YOLO11 tracking with ByteTrack persistence
        results = self.model.track(
            frame, persist=True, classes=[0], conf=self.conf, 
            imgsz=self.imgsz, tracker="bytetrack.yaml", verbose=False
        )

        end = time.time()
        self.inference_times.append(end - start)

        # Exit early if no players are detected or tracked
        if not results or results[0].boxes.id is None:
            return detections

        used_this_frame = set()

        boxes = results[0].boxes.xyxy.cpu().numpy()
        track_ids = results[0].boxes.id.int().cpu().numpy()

        # Mark all known players as inactive before processing the current frame
        for pid in self.player_history:
            self.player_history[pid]["active"] = False

        for bbox, tid in zip(boxes, track_ids):
            # Calculate the foot positions (based of bounding box) for spatial logic
            foot_x, foot_y, h = get_foot_anchor(bbox, foot_offset=0.02)
            pt = (float(foot_x), float(foot_y))

            # ROI filter: Is player on the court at all?
            if cv2.pointPolygonTest(self.court_boundary, pt, False) < 0:
                continue

            # Side Detection using the sub-polygons
            if cv2.pointPolygonTest(self.far_zone, pt, False) >= 0:
                court_side = "Far"
            elif cv2.pointPolygonTest(self.close_zone, pt, False) >= 0:
                court_side = "Close"
            else:
                court_side = "Line"

            # Prevent ID Swapping when players overlap/ blocked
            if tid in self.player_history:
                prev_side = self.player_history[tid].get("last_side")
                # If a player 'teleports' from Far to Close instantly, it's likely a swap
                if prev_side and prev_side != "Line" and court_side != "Line":
                    if prev_side != court_side:
                        # Log the swap for debugging
                        print(f"Warning: Potential swap detected for ID {tid}")
                        pass

            # Handle ID Persistence - to prevent the same person being identified with a new ID
            if tid not in self.player_num_map:
                found_match = False
                
                # Check recently inactive tracks to see if this is a reappearing player
                for old_tid, data in self.player_history.items():
                    potential_num = self.player_num_map.get(old_tid)

                    if not data["active"] and potential_num not in used_this_frame:
                        # Calculate Euclidean distance between new detection and old location
                        dist = np.sqrt((foot_x - data["last_x"])**2 + (foot_y - data["last_y"])**2)
                        
                        # If distance is small, it's likely the same person who was occluded
                        if dist < self.max_speed_px and data.get("last_side") == court_side:
                            self.player_num_map[tid] = self.player_num_map[old_tid]
                            found_match = True
                            break
                
                # If no nearby match found, assign a brand new player number
                if not found_match:
                    self.player_num_map[tid] = self.next_player_num
                    self.next_player_num += 1
            
            # Finalise the ID for the person and mark it as taken for the curr frame
            final_player_num = self.player_num_map[tid]
            used_this_frame.add(final_player_num)
                                
            # History / Smoothing
            if tid not in self.player_history:
                self.player_history[tid] = {"last_x": foot_x, "last_y": foot_y, "height": h, "active": True, "last_side": court_side}
            else:
                hist = self.player_history[tid]
                # Simple smoothing
                foot_x = 0.8 * foot_x + 0.2 * hist["last_x"]
                foot_y = 0.8 * foot_y + 0.2 * hist["last_y"]
                hist.update({"last_x": foot_x, "last_y": foot_y, "active": True, "last_side": court_side})

            if tid not in self.player_num_map:
                self.player_num_map[tid] = self.next_player_num
                self.next_player_num += 1
            
            if final_player_num not in self.foot_trajectories:
                self.foot_trajectories[final_player_num] = []

            self.foot_trajectories[final_player_num].append((int(foot_x), int(foot_y)))

            # Keep trail length bounded
            if len(self.foot_trajectories[final_player_num]) > self.max_trail:
                self.foot_trajectories[final_player_num].pop(0)

            cx, cy = self._map_to_court(foot_x, foot_y)

            detections.append({
                "track_id": tid,
                "player_num": self.player_num_map[tid],
                "bbox": bbox,
                "foot": (int(foot_x), int(foot_y)),
                "court_pos": (cx, cy),
                "court_side": court_side
            })

        return detections
    
    def draw_foot_trails(self, frame):
        for player_num, pts in self.foot_trajectories.items():
            for i in range(1, len(pts)):
                cv2.line(
                    frame,
                    pts[i - 1],
                    pts[i],
                    (0, 255, 0),  # green trail
                    2
                )
