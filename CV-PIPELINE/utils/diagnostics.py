import cv2
import numpy as np

def draw_court_boundary(frame, boundary, color=(255, 0, 255), thickness=2):
    """
    Draws the full ROI polygon on the frame and labels it.
    """
    if boundary is None or len(boundary) == 0:
        return

    pts = boundary.astype(np.int32).reshape((-1, 1, 2))
    cv2.polylines(frame, [pts], True, color, thickness)
    
    # Find the topmost point to place the label
    top_point = pts[pts[:, :, 1].argmin()][0]
    
    cv2.putText(frame, "DETECTION ZONE", (top_point[0], top_point[1] - 10),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)

def draw_diagnostic_info(frame, detections, filtered_counts):
    """
    Overlays count of active vs filtered detections.
    """
    text = f"Active: {len(detections)} | Filtered: {filtered_counts}"
    cv2.rectangle(frame, (15, 20), (450, 60), (0, 0, 0), -1) 
    cv2.putText(frame, text, (20, 50), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)