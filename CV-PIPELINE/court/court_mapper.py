import cv2
import numpy as np
import random
import csv
import os

class CourtMapper:
    """
    CourtMapper allows you to manually select reference points in a video frame
    and compute a homography to map pixel coordinates to real-world court coordinates.
    """

    DEFAULT_COURTS = {
        "volleyball": np.array([
            [224, 226], [755, 223], [223, 1295], [754, 1293], # Corners 1, 2, 3, 4
            [221, 761], [756, 759],                          # Net 5, 6
            [219, 581], [222, 937], [755, 580], [756, 938]   # Attack lines 7, 8, 9, 10
        ], dtype='float32')
    }

    def __init__(self, video_path, court_type="volleyball"):
        self.video_path = video_path
        self.points = []
        self.frame = None
        self.H = None

        if court_type not in self.DEFAULT_COURTS:
            raise ValueError(f"Court type '{court_type}' not supported.")
        self.court_coords = self.DEFAULT_COURTS[court_type]

    # --- Mouse callback ---
    def select_points(self, event, x, y, flags, param):
        """
        Mouse click callback to select points on the video frame.
        """
        if event == cv2.EVENT_LBUTTONDOWN and len(self.points) < len(self.court_coords):
            self.points.append((x, y))
            print(f"Point {len(self.points)} selected: {(x, y)}")

            # Draw a small circle and label
            cv2.circle(self.frame, (x, y), 5, (0, 0, 255), -1)
            cv2.putText(
                self.frame, str(len(self.points)), (x + 5, y - 5),
                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 1
            )
            cv2.imshow("Select Court Points", self.frame)

    # --- Frame loading ---
    def load_random_frame(self):
        cap = cv2.VideoCapture(self.video_path)
        if not cap.isOpened():
            raise FileNotFoundError(f"Cannot open video at '{self.video_path}'.")

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        frame_index = random.randint(0, total_frames - 1)
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_index)
        ret, frame = cap.read()
        cap.release()

        if not ret:
            raise RuntimeError("Failed to read frame.")
        self.frame = frame

    # --- Point collection ---
    def collect_points(self):
        if self.frame is None:
            self.load_random_frame()

        cv2.imshow("Select Court Points", self.frame)
        cv2.setMouseCallback("Select Court Points", self.select_points)

        print(f"Please click {len(self.court_coords)} reference points on the court.")
        while len(self.points) < len(self.court_coords):
            cv2.waitKey(1)

        cv2.destroyAllWindows()
        print("All points collected:", self.points)

    def save_homography(self, output_path="homography_matrix.npy"):
        if self.H is None:
            self.compute_homography()
        np.save(output_path, self.H)
        print(f"Homography matrix saved to '{output_path}'")

    def load_homography(self, path="homography_matrix.npy"):
        if os.path.exists(path):
            self.H = np.load(path)
            return self.H
        else:
            raise FileNotFoundError(f"Homography matrix '{path}' not found.")

    # --- CSV export ---
    def save_points_to_csv(self, output_path="court_points.csv"):
        with open(output_path, 'w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(['Point_ID', 'X_Pixel', 'Y_Pixel'])
            for i, (px, py) in enumerate(self.points):
                writer.writerow([i + 1, px, py])
        print(f"Points exported to '{output_path}'")

    def load_points_from_csv(self, input_path="court_points.csv"):
        """
        Loads previously selected points from a CSV file.
        """
        if os.path.exists(input_path):
            self.points = []
            with open(input_path, 'r') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    # UPDATED: Use 'X_Pixel' and 'Y_Pixel' to match your save function
                    try:
                        x = int(float(row['X_Pixel']))
                        y = int(float(row['Y_Pixel']))
                    except KeyError:
                        # Fallback in case you have an old CSV using 'X' and 'Y'
                        x = int(float(row['X']))
                        y = int(float(row['Y']))
                        
                    self.points.append((x, y))
            print(f"Loaded {len(self.points)} points from {input_path}")
            return self.points
        else:
            raise FileNotFoundError(f"Points file {input_path} not found.")
    
    def load_court_image_reference(self, csv_path):
        """
        Loads the pixel coordinates of the landmarks on the court.jpg 
        from the provided CSV file.
        """
        img_pts = []
        if os.path.exists(csv_path):
            with open(csv_path, 'r') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    # Match the headers in your shared CSV (Point_ID, X, Y)
                    img_pts.append([float(row['X']), float(row['Y'])])
            
            # Update court_coords to use these image pixels instead of meters
            self.court_coords = np.array(img_pts, dtype='float32')
            print(f"Loaded {len(self.court_coords)} image reference points.")
        else:
            print(f"Warning: Image reference CSV not found at {csv_path}")

    def compute_homography(self):
        if len(self.points) != len(self.court_coords):
            raise ValueError(f"Selected {len(self.points)} points, but need {len(self.court_coords)} for this court.")
        
        pts_src = np.array(self.points, dtype='float32')
        pts_dst = self.court_coords # These are now pixels on court.jpg
        self.H, _ = cv2.findHomography(pts_src, pts_dst)
        return self.H


# --- Example usage ---
if __name__ == "__main__":
    # Video file path relative to this script
    video_file = 'CV-PIPELINE/data/video3.mp4'

    mapper = CourtMapper(video_file, court_type="volleyball")
    mapper.load_random_frame()
    mapper.collect_points()
    mapper.compute_homography()
    mapper.save_homography()
    mapper.save_points_to_csv()
    print("FINISHED")