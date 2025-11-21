from ultralytics import YOLO

model = 0 # load a model
video_path = 'training_data.mp4'

# Load video
cap = cv2.VideoCapture(video_path)

# Check if video opened successfully
if not cap.isOpened():
    print("Error: Could not open video.")
    exit()

frame_idx = 0 # Frame counter