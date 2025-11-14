import cv2
import numpy as np
import random

# List to store selected points
points = []

# User must click 10 times to select court
def select_points(event, x, y, flags, param):
    global points, frame
    if event == cv2.EVENT_LBUTTONDOWN and len(points) < 10:
        points.append((x, y))
        print(f"Point {len(points)} selected: {(x, y)}")
        # Draw a small circle at the clicked point
        cv2.circle(frame, (x, y), 5, (0, 0, 255), -1)  # red dot
        # Optionally, label the point
        cv2.putText(frame, str(len(points)), (x+5, y-5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,0,255), 1)
        cv2.imshow("Select 10 Court Points", frame)


# Load video
video_path = 'training_data.mp4'
cap = cv2.VideoCapture(video_path)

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

if not ret:
    print("Failed to read the frame")
    exit()

# Display the frame and set mouse callback
cv2.imshow("Select 10 Court Points", frame)
cv2.setMouseCallback("Select 10 Court Points", select_points)

# Wait until 10 points are clicked
while len(points) < 10:
    cv2.waitKey(1)

cv2.destroyAllWindows()
print("All 10 points selected:", points)

# Define the corresponding real-world court coordinates (meters)
# Make sure you match the order of points carefully!
court_coords = np.array([
    [0,0], [18,0], [0,9], [18,9],  # corners
    [9,0], [9,9],                   # half-court line
    [6,0], [6,9],                   # left attack line (3m from center)
    [12,0], [12,9]                  # right attack line (3m from center)
], dtype='float32')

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

# Compute homography
pts_src = np.array(points, dtype='float32')
H, _ = cv2.findHomography(pts_src, court_coords)
print("Homography matrix computed:\n", H)

