import cv2
import os

# Paths
video_path = "./dataset/training_video.mp4"  # Replace with your video path
output_folder = "selected_frames"

# Create folder if it doesn't exist
os.makedirs(output_folder, exist_ok=True)

# Load the video
cap = cv2.VideoCapture(video_path)

if not cap.isOpened():
    print("Error: Could not open video.")
    exit()

# Get total number of frames
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
print(f"Total frames in video: {total_frames}")

# Calculate interval
interval = max(total_frames // 10, 1)  # Ensure interval is at least 1

frame_indices = [i * interval for i in range(10)]

# Read frames and save
for idx, frame_no in enumerate(frame_indices):
    cap.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
    ret, frame = cap.read()
    if ret:
        frame_filename = os.path.join(output_folder, f"frame_{idx+1}.png")
        cv2.imwrite(frame_filename, frame)
        print(f"Saved {frame_filename}")
    else:
        print(f"Warning: Could not read frame {frame_no}")

cap.release()
print("Done!")
