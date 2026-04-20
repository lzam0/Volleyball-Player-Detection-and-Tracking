import cv2
import numpy as np
from ultralytics import YOLO
import time
from utils.bbox_utils import get_foot_anchor

class PlayerTracker:
    def __init__(self, model_path, court_boundary, close_zone, homography_matrix=None,
                 conf=0.25, imgsz=640, max_speed_px=80, max_trail=10):
        self.model = YOLO(model_path)
        self.court_boundary = court_boundary.astype(np.int32)
        self.close_zone = close_zone.astype(np.int32)
        self.H = homography_matrix
        self.conf = conf
        self.imgsz = imgsz
        self.max_speed_px = max_speed_px

        # Player identity management
        self.player_num_map = {}      # YOLO track_id -> player_num
        self.player_history = {}      # player_num -> state dict
        self.next_player_num = 1
        
        # Time threshold for matching inactive players
        self.entry_timeout = 0.4 # seconds

        # Performance tracking
        self.inference_times = []

        # Trajectory visualization - OPTIMIZED: reduced from 20 to 10
        self.foot_trajectories = {}
        self.max_trail = max_trail
        
        # Cache last detections for frame skipping
        self.last_detections = []

    def _map_to_court(self, x, y):
        """Transforms pixel coordinates to 2D tactical map coordinates."""
        if self.H is None:
            return None, None
        
        pt = np.array([[[float(x), float(y)]]], dtype=np.float32)
        mapped = cv2.perspectiveTransform(pt, self.H)
        
        return mapped[0][0][0], mapped[0][0][1]

    def update(self, frame, force_inference=True):
        """
        Process a frame and return detections for players in the close zone.
        
        Args:
            frame: Input video frame
            force_inference: If False, return cached detections (for frame skipping)
        
        Returns:
            List of detection dicts with keys: track_id, player_num, bbox, foot, court_pos
        """
        # OPTIMIZATION: Return cached detections if not forcing inference
        if not force_inference:
            return self.last_detections
        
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
            self.last_detections = detections
            return detections

        boxes = results[0].boxes.xyxy.cpu().numpy()
        track_ids = results[0].boxes.id.int().cpu().numpy()
        confidences = results[0].boxes.conf.cpu().numpy()

        used_this_frame = set()
        now = time.time()

        # Mark all known players as inactive at frame start
        for player_num, data in self.player_history.items():
            data["active"] = False

        for bbox, tid, conf_score in zip(boxes, track_ids, confidences):
            # Get foot position for spatial analysis
            foot_x, foot_y, h = get_foot_anchor(bbox, foot_offset=0.02)
            pt = (float(foot_x), float(foot_y))

            # Filter 1: Must be within court boundary
            if cv2.pointPolygonTest(self.court_boundary, pt, False) < 0:
                continue

            # Filter 2: Must be in close zone
            if cv2.pointPolygonTest(self.close_zone, pt, False) < 0:
                continue

            # ID Persistence Logic: Assign player_num only if not frozen
            if tid not in self.player_num_map:
                matched_player = None

                for player_num, data in self.player_history.items():
                    # Skip active players
                    if data["active"]:
                        continue

                    # Skip recently seen players
                    if now - data["last_seen"] < self.entry_timeout:
                        continue

                    # Check spatial proximity
                    dist = np.hypot(foot_x - data["last_x"], foot_y - data["last_y"])
                    if dist < self.max_speed_px:
                        matched_player = player_num
                        break
                
                # No match found - assign new player number
                if matched_player is not None:
                    self.player_num_map[tid] = matched_player
                    self.player_history[matched_player]["frozen"] = True # Freezes identity
                else:
                    self.player_num_map[tid] = self.next_player_num
                    self.player_history[self.next_player_num] = {
                        "last_x": foot_x,
                        "last_y": foot_y,
                        "last_seen": now,
                        "active": True,
                        "frozen": True  # Newly assigned identity is frozen
                    }
                    self.next_player_num += 1

            # Active tracking: update player history
            player_num = self.player_num_map[tid]
            used_this_frame.add(player_num)
            hist = self.player_history[player_num]

            # Exponential smoothing for trajectory
            foot_x = 0.8 * foot_x + 0.2 * hist["last_x"]
            foot_y = 0.8 * foot_y + 0.2 * hist["last_y"]

            hist.update({
                "last_x": foot_x,
                "last_y": foot_y,
                "last_seen": now,
                "active": True
            })

            # Update trajectory trail
            if player_num not in self.foot_trajectories:
                self.foot_trajectories[player_num] = []
            self.foot_trajectories[player_num].append((int(foot_x), int(foot_y)))
            if len(self.foot_trajectories[player_num]) > self.max_trail:
                self.foot_trajectories[player_num].pop(0)

            # Map to court coordinates
            cx, cy = self._map_to_court(foot_x, foot_y)

            # Append detection
            detections.append({
                "track_id": tid,
                "player_num": player_num,
                "bbox": bbox,
                "foot": (int(foot_x), int(foot_y)),
                "court_pos": (cx, cy),
                "confidence": float(conf_score)
            })

        # Unfreeze players who left close zone
        for player_num, data in self.player_history.items():
            if not data["active"] and data["frozen"]:
                data["frozen"] = False

        # Cache detections for frame skipping
        self.last_detections = detections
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
    
    def get_avg_inference_time(self):
        """Return average inference time in milliseconds."""
        if not self.inference_times:
            return 0
        return (sum(self.inference_times) / len(self.inference_times)) * 1000