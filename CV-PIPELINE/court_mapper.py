import cv2
import numpy as np
import random
import csv
import os

class CourtMapper:
    def __init__(self, video_path):
        self.video_path = video_path
        self.points = []
        self.frame = None
        # Real-world coordinates (18m x 9m court)
        self.court_coords = np.array([
            [0,0], [18,0], [0,9], [18,9],   # corners
            [9,0], [9,9],                   # half-court line
            [6,0], [6,9],                   # left attack line (3m from center)
            [12,0], [12,9]                  # right attack line (3m from center)
        ], dtype='float32')

    # This is your callback function
    def select_points(self, event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN and len(self.points) < 10:
            self.points.append((x, y))
            print(f"Point {len(self.points)} selected: {(x, y)}")

            # Draw a small circle and label it on the frame
            cv2.circle(self.frame, (x, y), 5, (0, 0, 255), -1)
            cv2.putText(self.frame, str(len(self.points)), (x+5, y-5), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,0,255), 1)
            cv2.imshow("Select Court Points", self.frame)

    def load_random_frame(self):
        cap = cv2.VideoCapture(self.video_path)
        if not cap.isOpened():
            print(f"Error: Cannot open video at {self.video_path}")
            exit()

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        frame_index = random.randint(0, total_frames - 1)
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_index)
        ret, frame = cap.read()
        cap.release()

        if not ret:
            raise RuntimeError("Failed to read frame.")
        self.frame = frame

    def collect_points(self):
        cv2.imshow("Select Court Points", self.frame)
        # FIX: Point to the correct method name
        cv2.setMouseCallback("Select Court Points", self.select_points)
        
        print("Please click the 10 reference points on the court.")
        while len(self.points) < 10:
            cv2.waitKey(1)

        cv2.destroyAllWindows()
        print("All points collected:", self.points)

    def compute_homography(self):
        pts_src = np.array(self.points, dtype='float32')
        H, _ = cv2.findHomography(pts_src, self.court_coords)
        return H
    
    def save_homography(self, output_path='homography_matrix.npy'):
        H = self.compute_homography()
        np.save(output_path, H)
        print(f"Homography matrix saved to '{output_path}'")

    def save_points_to_csv(self, output_path='court_points.csv'):
        with open(output_path, 'w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(['Point_ID', 'X_Coordinate', 'Y_Coordinate'])
            for i, (px, py) in enumerate(self.points):
                writer.writerow([i + 1, px, py])
        print(f"Points exported to '{output_path}'")

if __name__ == "__main__":
    # Ensure path is correct relative to where you run the script
    video_file = 'CV-PIPELINE/video3.mp4'
    
    mapper = CourtMapper(video_file)
    mapper.load_random_frame()
    mapper.collect_points()
    mapper.save_homography()
    mapper.save_points_to_csv()