import cv2
from tqdm import tqdm
from utils.draw_utils import draw_bbox, draw_label
from utils.diagnostics import draw_court_boundary

# Read video file
def read_video(video_path):
    """Load all frames from a video file into memory."""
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
    """Write frames to an MP4 video file."""
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(
        output_video_path, 
        fourcc, 
        24, 
        (output_video_frames[0].shape[1], output_video_frames[0].shape[0])
    )
    for frame in output_video_frames:
        out.write(frame)
    out.release()

def overlay_tactical_view(frame, tactical_map, scale=0.25, padding=20):
    """
    Overlays a resized tactical map onto the top-right corner of the main frame.
    
    Args:
        frame: Main video frame
        tactical_map: Court tactical view (2D court image)
        scale: Resize factor for tactical map (default 0.25 = 25% of original)
        padding: Pixel padding from edge of frame
        
    Returns:
        Combined frame with tactical map overlay
    """
    h_main, w_main = frame.shape[:2]
    h_map, w_map = tactical_map.shape[:2]

    # Calculate overlay dimensions
    new_w = int(w_map * scale)
    new_h = int(h_map * scale)

    # Resize the tactical map
    mini_map = cv2.resize(tactical_map, (new_w, new_h))

    # Add white border
    cv2.rectangle(mini_map, (0, 0), (new_w - 1, new_h - 1), (255, 255, 255), 3)

    # Calculate position (top-right corner)
    x_offset = w_main - new_w - padding
    y_offset = padding

    # Overlay onto frame
    combined_frame = frame.copy()
    combined_frame[y_offset:y_offset+new_h, x_offset:x_offset+new_w] = mini_map

    return combined_frame

def process_video(video_path, output_path, player_tracker, court_mapper, court_img, court_boundary, H):
    """
    Main video processing loop: detect, track, and visualize players.
    
    Args:
        video_path: Input video file path
        output_path: Output video file path
        player_tracker: PlayerTracker instance
        ball_tracker: BallTracker instance (removed as it won't impact the final data)
        court_mapper: CourtMapper instance (unused but kept for compatibility)
        court_img: Court tactical view image
        court_boundary: Court polygon for visualization
        H: Homography matrix
    """
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS)
    w, h = int(cap.get(3)), int(cap.get(4))
    
    # Initialize video writer
    out = cv2.VideoWriter(output_path, cv2.VideoWriter_fourcc(*'mp4v'), fps, (w, h))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    for _ in tqdm(range(total_frames), desc="Processing Frames"):
        ret, frame = cap.read()
        if not ret:
            break
        
        detection_frame = frame.copy()
        tactical_view = court_img.copy() 

        # Update trackers
        player_detections = player_tracker.update(frame)

        # Draw players (all in close zone, use consistent blue color)
        for player in player_detections:
            color = (255, 0, 0)  # Blue for all close-zone players
            
            # Draw on main video frame
            bbox = player['bbox'].astype(int)
            draw_bbox(detection_frame, bbox, color=color)
            draw_label(
                detection_frame, 
                f"P{player['player_num']}", 
                (bbox[0], bbox[1] - 10), 
                color=color
            )
            
            # Draw on tactical map
            court_pos = player.get('court_pos')
            if court_pos:
                cx, cy = int(court_pos[0]), int(court_pos[1])
                cv2.circle(tactical_view, (cx, cy), 20, color, -1)
                cv2.putText(
                    tactical_view, 
                    str(player['player_num']), 
                    (cx - 15, cy + 12),
                    cv2.FONT_HERSHEY_SIMPLEX, 
                    1.2, 
                    (255, 255, 255), 
                    3
                )

        # Draw player trajectory trails
        player_tracker.draw_foot_trails(detection_frame)

        # Add court boundary visualization and tactical overlay
        draw_court_boundary(detection_frame, court_boundary)
        final_frame = overlay_tactical_view(detection_frame, tactical_view, scale=0.25)
        
        out.write(final_frame)

    # Cleanup
    cap.release()
    out.release()