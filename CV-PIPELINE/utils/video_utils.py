import cv2
import numpy as np

# Read video file
def read_video(video_path):
    cap = cv2.VideoCapture(video_path)
    frames = []
    while True:
        ret, frame = cap.read()
        if ret:
            frames.append(frame)
        else:
            break
    cap.release()
    return frames

# Save video in mp4 format
def save_video(output_video_frames, output_video_path):
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out=cv2.VideoWriter(output_video_path, fourcc, 24, (output_video_frames[0].shape[1], output_video_frames[0].shape[0]))
    for frame in output_video_frames:
        out.write(frame)
    out.release()

def overlay_tactical_view(frame, tactical_map, scale=0.25, padding=20):
    """
    Resizes the tactical map and overlays it onto the top-right corner 
    of the main video frame.
    """
    # 1. Get dimensions
    h_main, w_main = frame.shape[:2]
    h_map, w_map = tactical_map.shape[:2]

    # 2. Calculate new dimensions
    new_w = int(w_map * scale)
    new_h = int(h_map * scale)

    # 3. Resize the map
    mini_map = cv2.resize(tactical_map, (new_w, new_h))

    # 4. Add a white border around the mini-map
    cv2.rectangle(mini_map, (0, 0), (new_w - 1, new_h - 1), (255, 255, 255), 3)

    # 5. Define top-right coordinates
    x_offset = w_main - new_w - padding
    y_offset = padding

    # 6. Overlay onto frame
    # We use a copy to ensure we don't accidentally modify the map itself elsewhere
    combined_frame = frame.copy()
    combined_frame[y_offset:y_offset+new_h, x_offset:x_offset+new_w] = mini_map

    return combined_frame