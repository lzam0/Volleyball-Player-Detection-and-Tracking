import numpy as np

def get_foot_anchor(bbox, foot_offset=0.02):
    """
    Returns a stable foot anchor point for sports players.
    """
    x1, y1, x2, y2 = bbox
    h = y2 - y1
    foot_x = (x1 + x2) / 2
    foot_y = y2 - (h * foot_offset)
    return int(foot_x), int(foot_y), h


def measure_distance(p1, p2):
    """
    Euclidean distance between two 2D points.
    """
    return np.sqrt((p1[0] - p2[0])**2 + (p1[1] - p2[1])**2)
