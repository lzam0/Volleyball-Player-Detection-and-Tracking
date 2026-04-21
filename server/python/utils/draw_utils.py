import cv2

# COCO skeleton: (keypoint_a, keypoint_b, BGR_colour)
# Indices: 0=nose, 1=left_eye, 2=right_eye, 3=left_ear, 4=right_ear,
#          5=left_shoulder, 6=right_shoulder, 7=left_elbow, 8=right_elbow,
#          9=left_wrist, 10=right_wrist, 11=left_hip, 12=right_hip,
#          13=left_knee, 14=right_knee, 15=left_ankle, 16=right_ankle
SKELETON_SEGMENTS = [
    # Face — cyan
    (0, 1, (0, 255, 255)),
    (0, 2, (0, 255, 255)),
    (1, 3, (0, 255, 255)),
    (2, 4, (0, 255, 255)),
    # Shoulders — white
    (5, 6, (255, 255, 255)),
    # Left arm — green
    (5, 7, (0, 255, 0)),
    (7, 9, (0, 255, 0)),
    # Right arm — orange
    (6, 8,  (0, 165, 255)),
    (8, 10, (0, 165, 255)),
    # Torso — white
    (5, 11,  (255, 255, 255)),
    (6, 12,  (255, 255, 255)),
    (11, 12, (255, 255, 255)),
    # Left leg — blue
    (11, 13, (255, 0, 0)),
    (13, 15, (255, 0, 0)),
    # Right leg — red
    (12, 14, (0, 0, 255)),
    (14, 16, (0, 0, 255)),
]


def draw_skeleton(frame, keypoints: list, offset_x: int = 0, offset_y: int = 0, conf_threshold: float = 0.3):
    """Draw a colour-coded COCO skeleton on frame using crop-local keypoints + bbox offset."""
    kp_by_idx = {kp["index"]: kp for kp in keypoints}

    for a, b, colour in SKELETON_SEGMENTS:
        kpa = kp_by_idx.get(a)
        kpb = kp_by_idx.get(b)
        if kpa is None or kpb is None:
            continue
        if kpa["conf"] < conf_threshold or kpb["conf"] < conf_threshold:
            continue
        pt1 = (int(kpa["x"]) + offset_x, int(kpa["y"]) + offset_y)
        pt2 = (int(kpb["x"]) + offset_x, int(kpb["y"]) + offset_y)
        cv2.line(frame, pt1, pt2, colour, 2, cv2.LINE_AA)

    for kp in keypoints:
        if kp["conf"] < conf_threshold:
            continue
        pt = (int(kp["x"]) + offset_x, int(kp["y"]) + offset_y)
        cv2.circle(frame, pt, 3, (0, 255, 255), -1, cv2.LINE_AA)


def draw_bbox(frame, bbox, color=(0, 255, 0), thickness=2):
    x1, y1, x2, y2 = bbox
    cv2.rectangle(frame, (x1, y1), (x2, y2), color, thickness)

def draw_point(frame, point, color=(0, 0, 255), radius=5):
    cv2.circle(frame, point, radius, color, -1)

def draw_label(frame, text, position, color=(255, 255, 255)):
    cv2.putText(
        frame,
        text,
        position,
        cv2.FONT_HERSHEY_SIMPLEX,
        0.5,
        color,
        1,
        cv2.LINE_AA
    )
