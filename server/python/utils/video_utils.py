import cv2, json, time
from utils.draw_utils import draw_bbox, draw_label
from utils.diagnostics import draw_court_boundary
import csv


def log(stage, message, **kwargs):
    payload = {"stage": stage, "message": message, **kwargs}
    print(json.dumps(payload), flush=True)


# Helper Functions

def initialize_csv(csv_path):
    """Create CSV file and write header."""
    f = open(csv_path, 'w', newline='')
    writer = csv.writer(f)
    writer.writerow(["frame", "player_num", "tid", "x1", "y1", "x2", "y2", "foot_x", "foot_y"])
    return f, writer


def write_detections_to_csv(writer, frame_num, player_detections):
    """Write player detections for one frame to CSV."""
    for player in player_detections:
        x1, y1, x2, y2 = player['bbox']
        foot_x, foot_y = player['foot']
        writer.writerow([
            frame_num,
            player['player_num'],
            player['track_id'],
            x1, y1, x2, y2,
            foot_x, foot_y
        ])


def draw_players_on_frame(frame, tactical_view, player_detections, court_img):
    """Draw bounding boxes and tactical overlay for a frame."""
    if court_img is None:
        return frame.copy()

    tactical_view_copy = court_img.copy()
    for player in player_detections:
        color = (255, 0, 0)

        bbox = player['bbox'].astype(int)
        draw_bbox(frame, bbox, color=color)
        draw_label(frame, f"P{player['player_num']}", (bbox[0], bbox[1] - 10), color=color)

        court_pos = player.get('court_pos')
        if court_pos:
            cx, cy = int(court_pos[0]), int(court_pos[1])
            cv2.circle(tactical_view_copy, (cx, cy), 20, color, -1)
            cv2.putText(
                tactical_view_copy,
                str(player['player_num']),
                (cx - 15, cy + 12),
                cv2.FONT_HERSHEY_SIMPLEX,
                1.2,
                (255, 255, 255),
                3
            )
    return tactical_view_copy


# Main Video Processing

def process_video(video_path, output_path, player_tracker, court_mapper, court_img, court_boundary, H):
    """
    Main video processing loop: detect, track, visualize players,
    and export bbox + foot positions to CSV.
    """
    # Open video file
    cap = cv2.VideoCapture(video_path)

    # Get video properties
    fps = cap.get(cv2.CAP_PROP_FPS)

    # Get video width and height
    w, h = int(cap.get(3)), int(cap.get(4))

    # Get total number of frames
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    log("video_init", "Video opened",
        total_frames=total_frames,
        fps=round(fps, 2),
        width=w,
        height=h
    )

    # Initialize video writer
    out = cv2.VideoWriter(output_path, cv2.VideoWriter_fourcc(*'avc1'), fps, (w, h))

    # Initialize CSV
    csv_path = output_path.replace(".mp4", "_player_data.csv")
    csv_file, csv_writer = initialize_csv(csv_path)

    # Initialize frame counter and timer
    frame_num = 0
    start_time = time.time()
    LOG_INTERVAL = 30  # emit a progress log every N frames

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame_num += 1
        detection_frame = frame.copy()

        # Update trackers
        player_detections = player_tracker.update(frame)

        # Write CSV data
        write_detections_to_csv(csv_writer, frame_num, player_detections)

        # Draw tactical overlay
        if court_img is not None:
            tactical_view = draw_players_on_frame(detection_frame, court_img.copy(), player_detections, court_img)
        else:
            tactical_view = None

        # Draw player trajectory trails
        player_tracker.draw_foot_trails(detection_frame)

        # Draw court boundary
        draw_court_boundary(detection_frame, court_boundary)

        # Overlay tactical map
        if tactical_view is not None:
            final_frame = overlay_tactical_view(detection_frame, tactical_view, scale=0.25)
        else:
            final_frame = detection_frame

        out.write(final_frame)

        # emit a progress log every N frames
        if frame_num % LOG_INTERVAL == 0 or frame_num == total_frames:
            elapsed = time.time() - start_time
            processing_fps = frame_num / elapsed if elapsed > 0 else 0
            eta = (total_frames - frame_num) / processing_fps if processing_fps > 0 else 0
            percent = round((frame_num / total_frames) * 100, 1)

            log("processing", f"Processing frame {frame_num}/{total_frames}",
                current_frame=frame_num,
                total_frames=total_frames,
                percent=percent,
                elapsed=round(elapsed, 1),
                eta=round(eta, 1),
                processing_fps=round(processing_fps, 1),
                players_detected=len(player_detections)
            )

    # Cleanup
    cap.release()
    out.release()
    csv_file.close()

    elapsed = round(time.time() - start_time, 1)
    log("video_complete", "Video processing finished",
        total_frames=frame_num,
        elapsed=elapsed,
        output_path=output_path,
        csv_path=csv_path
    )


# Video Read / Save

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


def save_video(output_video_frames, output_video_path):
    """Write frames to an MP4 video file."""
    fourcc = cv2.VideoWriter_fourcc(*'avc1')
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
    """
    h_main, w_main = frame.shape[:2]
    h_map, w_map = tactical_map.shape[:2]

    new_w = int(w_map * scale)
    new_h = int(h_map * scale)

    mini_map = cv2.resize(tactical_map, (new_w, new_h))
    cv2.rectangle(mini_map, (0, 0), (new_w - 1, new_h - 1), (255, 255, 255), 3)

    x_offset = w_main - new_w - padding
    y_offset = padding

    combined_frame = frame.copy()
    combined_frame[y_offset:y_offset+new_h, x_offset:x_offset+new_w] = mini_map

    return combined_frame