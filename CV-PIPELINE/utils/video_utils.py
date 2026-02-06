import cv2
from tqdm import tqdm
from utils.draw_utils import draw_bbox, draw_label
from utils.diagnostics import draw_court_boundary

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

def process_video(video_path, output_path, player_tracker, ball_tracker, court_mapper, court_img, court_boundary, H):
    """
    Handles the frame-by-frame loop: reading, updating trackers, drawing, and saving.
    """
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    w, h = int(cap.get(3)), int(cap.get(4))
    
    # Initialize the video writer
    out = cv2.VideoWriter(output_path, cv2.VideoWriter_fourcc(*'mp4v'), fps, (w, h))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    for _ in tqdm(range(total_frames), desc="Processing Frames"):
        ret, frame = cap.read()
        if not ret:
            break
        
        detection_frame = frame.copy()
        tactical_view = court_img.copy() 

        # Update Trackers - player and ball
        player_detections = player_tracker.update(frame)
        ball_bbox = ball_tracker.update(frame, homography_matrix=H)

        # Draw Players
        for player in player_detections:
            side = player.get('court_side', 'Unknown')
            color = (0, 0, 255) if side == "Far" else (255, 0, 0)
            
            # Main Video Drawing
            bbox = player['bbox'].astype(int)
            draw_bbox(detection_frame, bbox, color=color)
            draw_label(detection_frame, f"P{player['player_num']}", (bbox[0], bbox[1] - 10), color=color)
            
            # Tactical Map Drawing
            raw_pos = player.get('court_pos')
            if raw_pos:
                cx, cy = int(raw_pos[0]), int(raw_pos[1])
                cv2.circle(tactical_view, (cx, cy), 20, color, -1)
                cv2.putText(tactical_view, str(player['player_num']), (cx - 15, cy + 12),
                            cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 3)

        # Draw Player Trajectory Lines
        player_tracker.draw_foot_trails(detection_frame)
        
        # Draw Ball & Trajectories Lines
        if ball_bbox is not None:
            draw_bbox(detection_frame, ball_bbox.astype(int), color=(0, 255, 255), thickness=2)
        
        # Draw trajectory lines
        ball_tracker.draw_trajectories(detection_frame, tactical_view)

        # Compile together
        draw_court_boundary(detection_frame, court_boundary)
        final_frame = overlay_tactical_view(detection_frame, tactical_view, scale=0.25)
        
        out.write(final_frame)

    # release the video file to prevent memory usage
    cap.release()
    out.release()