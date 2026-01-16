import cv2
import numpy as np


class BallTracker:
    def __init__(self):
        self.last_position = None
        self.trajectory = []

    def detect_ball(self, frame):
        """
        Detects the ball in a single frame.
        Returns (x, y) center of the ball or None.
        """

        # Convert to HSV (common for ball detection)
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)

        # Example: white ball mask (adjust for your sport)
        lower = np.array([0, 0, 200])
        upper = np.array([180, 50, 255])
        mask = cv2.inRange(hsv, lower, upper)

        # Remove noise
        mask = cv2.GaussianBlur(mask, (7, 7), 0)

        contours, _ = cv2.findContours(
            mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )

        if not contours:
            return None

        # Largest contour assumed to be the ball
        largest = max(contours, key=cv2.contourArea)

        if cv2.contourArea(largest) < 50:
            return None

        (x, y), radius = cv2.minEnclosingCircle(largest)

        return int(x), int(y)

    def update(self, frame):
        """
        Updates ball position for current frame.
        """
        position = self.detect_ball(frame)

        if position is not None:
            self.last_position = position
            self.trajectory.append(position)

        return position

    def get_trajectory(self):
        return self.trajectory
