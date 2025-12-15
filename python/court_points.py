import cv2
import numpy as np
import random

# point 1 - top left corner 
# point 2 - top right corner
# point 3 - bottom left corner
# point 4 - bottom right corner
# point 5 - left half court
# point 6 - right half court
# point 7 - left far attack line
# point 8 - left close attack line
# point 9 - right far attack line
# point 10 - right close attack line

class CourtMapper:
    def __init__(self, video_path):
        self.video_path = video_path
        self.points = []
        self.frame = None
        self.court_coords = np.array([
            [0,0], [18,0], [0,9], [18,9],  # corners
            [9,0], [9,9],                   # half-court line
            [6,0], [6,9],                   # left attack line (3m from center)
            [12,0], [12,9]                  # right attack line (3m from center)
        ], dtype='float32')


    # User must click 10 times to select court
    def select_points(self, event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN and len(self.points) < 10:
            self.points.append((x, y))
            print(f"Point {len(self.points)} selected: {(x, y)}")

            # Draw a small circle at the clicked point
            cv2.circle(self.frame, (x, y), 5, (0, 0, 255), -1)  # red dot

            # Label the point
            cv2.putText(self.frame, str(len(self.points)), (x+5, y-5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,0,255), 1)

            # Update display
            cv2.imshow("Select 10 Court Points", self.frame)


    def load_random_frame(self):
        # Open video file
        cap = cv2.VideoCapture(self.video_path)
        print(self.video_path)
        # Check if video opened successfully
        if not cap.isOpened():
            print("Cannot open video")
            exit()

        # Get total number of frames
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        print(f"Total frames in video: {total_frames}")

        # Pick a random frame
        frame_index = random.randint(0, total_frames - 1)
        print(f"Random frame selected: {frame_index}")

        # Jump to the random frame
        # In the future can implement a slider to choose frame manually
        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_index)
        ret, frame = cap.read()

        # Close the video file
        cap.release()

        if not ret:
            raise RuntimeError("Failed to read frame.")

        self.frame = frame

    def collect_points(self):
        # Display the frame and set mouse callback
        cv2.imshow("Select Court Points", self.frame)
        cv2.setMouseCallback("Select Court Points", self.select_points)
        
        # Click 10 points of the court
        while len(self.points) < 10:
            if cv2.waitKey(20) & 0xFF == 27:  # allow ESC to quit
                break

        # Close window
        cv2.destroyAllWindows()
        print("All points collected:", self.points)


    def compute_homography(self):
        pts_src = np.array(self.points, dtype='float32')
        H, _ = cv2.findHomography(pts_src, self.court_coords)
        print("Homography matrix computed:\n", H)
        return H
    
    def save_homography(self, output_path='homography_matrix.npy'):
        H = self.compute_homography()
        np.save(output_path, H)
        print(f"Homography matrix saved to '{output_path}'")

# Main execution
if __name__ == "__main__":
    video_path = "python/training_videos/video3.mp4"


    mapper = CourtMapper(video_path)
    mapper.load_random_frame()
    mapper.collect_points()
    mapper.save_homography()
