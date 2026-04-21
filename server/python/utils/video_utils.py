import cv2, json, time
from utils.draw_utils import draw_bbox, draw_label, draw_skeleton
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
    writer.writerow(["frame", "player_num", "tid", "x1", "y1", "x2", "y2", "foot_x", "foot_y", "confidence"])
    return f, writer


def initialize_pose_csv(csv_path):
    """Create pose keypoints CSV and write header."""
    f = open(csv_path, 'w', newline='')
    writer = csv.writer(f)
    writer.writerow(["frame", "track_id", "player_num", "kp_index", "kp_name", "x", "y", "conf"])
    return f, writer


def write_pose_to_csv(writer, frame_num, track_id, player_num, keypoints):
    """Write 17 keypoints for one player to pose CSV (skips low-conf keypoints)."""
    for kp in keypoints:
        if kp["conf"] < 0.3:
            continue
        writer.writerow([
            frame_num,
            track_id,
            player_num,
            kp["index"],
            kp["name"],
            round(kp["x"], 2),
            round(kp["y"], 2),
            round(kp["conf"], 4),
        ])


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
            foot_x, foot_y,
            round(player.get('confidence', 0.0), 4)
        ])


def draw_players_on_frame(frame, player_detections, court_img):
    """Draw bounding boxes on frame and build tactical overlay."""
    color = (255, 0, 0)

    # Always draw bounding boxes on the main frame
    for player in player_detections:
        bbox = player['bbox'].astype(int)
        draw_bbox(frame, bbox, color=color)
        draw_label(frame, f"P{player['player_num']}", (bbox[0], bbox[1] - 10), color=color)

    # Build tactical view only if court image is available
    if court_img is None:
        return None

    tactical_view_copy = court_img.copy()
    for player in player_detections:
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

def process_video(video_path, output_path, player_tracker, court_mapper, court_img,
                  court_boundary, H, process_every_n_frames=2, enable_tactical_view=True,
                  pose_estimator=None):
    """
    Main video processing loop: detect, track, visualize players,
    and export bbox + foot positions to CSV.
    
    Args:
        video_path: Path to input video
        output_path: Path to output video
        player_tracker: PlayerTracker instance
        court_mapper: CourtMapper instance
        court_img: Court reference image
        court_boundary: Court boundary polygon
        H: Homography matrix
        process_every_n_frames: Run inference every N frames (default: 2 for 2x speedup)
        enable_tactical_view: Whether to overlay tactical view (default: True)
    """
    # Open video file
    cap = cv2.VideoCapture(video_path)

    # Get video properties
    fps = cap.get(cv2.CAP_PROP_FPS)
    w, h = int(cap.get(3)), int(cap.get(4))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    log("video_init", "Video opened",
        total_frames=total_frames,
        fps=round(fps, 2),
        width=w,
        height=h,
        process_every_n_frames=process_every_n_frames,
        enable_tactical_view=enable_tactical_view
    )

    # Initialize video writer
    out = cv2.VideoWriter(output_path, cv2.VideoWriter_fourcc(*'avc1'), fps, (w, h))

    # Initialize detection CSV
    csv_path = output_path.replace(".mp4", "_player_data.csv")
    csv_file, csv_writer = initialize_csv(csv_path)

    # Initialize pose CSV if pose estimator is active
    pose_csv_path = None
    pose_csv_file = None
    pose_csv_writer = None
    if pose_estimator is not None:
        pose_csv_path = output_path.replace(".mp4", "_pose_keypoints.csv")
        pose_csv_file, pose_csv_writer = initialize_pose_csv(pose_csv_path)

    # Initialize counters and timers
    frame_num = 0
    inference_count = 0
    start_time = time.time()
    LOG_INTERVAL = 30  # emit a progress log every N frames

    # Performance tracking
    inference_time_total = 0
    drawing_time_total = 0
    encoding_time_total = 0

    # Confidence tracking
    conf_values = []

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame_num += 1
        
        # OPTIMIZATION: Frame skipping for inference
        # Run inference every N frames, reuse detections otherwise
        should_run_inference = (frame_num % process_every_n_frames == 1)
        
        # Timing: Inference
        inference_start = time.time()
        player_detections = player_tracker.update(frame, force_inference=should_run_inference)
        inference_time = time.time() - inference_start
        
        if should_run_inference:
            inference_count += 1
            inference_time_total += inference_time

        # Run pose estimation on inference frames; reuse cached keypoints on skipped frames
        if pose_estimator is not None:
            if should_run_inference:
                for player in player_detections:
                    x1, y1, x2, y2 = [int(v) for v in player['bbox']]
                    crop = frame[y1:y2, x1:x2]
                    player['keypoints'] = pose_estimator.estimate(crop)
                # Write pose keypoints to CSV (inference frames only)
                for player in player_detections:
                    kps = player.get('keypoints')
                    if kps:
                        write_pose_to_csv(
                            pose_csv_writer, frame_num,
                            player['track_id'], player['player_num'], kps
                        )
            else:
                # Reuse keypoints stored from the last inference frame (already in cached detections)
                pass

        # Write detection CSV data
        write_detections_to_csv(csv_writer, frame_num, player_detections)

        # Accumulate confidence scores
        for p in player_detections:
            if 'confidence' in p:
                conf_values.append(p['confidence'])

        # Timing: Drawing
        drawing_start = time.time()
        
        # OPTIMIZATION: Make a single copy for detection frame
        detection_frame = frame.copy()

        # Draw bounding boxes (always) and tactical overlay (if enabled)
        tactical_view = draw_players_on_frame(
            detection_frame,
            player_detections,
            court_img if enable_tactical_view else None
        )

        # Draw pose skeletons on detection frame
        if pose_estimator is not None:
            for player in player_detections:
                kps = player.get('keypoints')
                if kps:
                    x1, y1 = int(player['bbox'][0]), int(player['bbox'][1])
                    draw_skeleton(detection_frame, kps, x1, y1)

        # Draw player trajectory trails
        player_tracker.draw_foot_trails(detection_frame)

        # Draw court boundary
        draw_court_boundary(detection_frame, court_boundary)

        # Overlay tactical map
        if tactical_view is not None:
            final_frame = overlay_tactical_view(detection_frame, tactical_view, scale=0.25)
        else:
            final_frame = detection_frame
        
        drawing_time = time.time() - drawing_start
        drawing_time_total += drawing_time

        # Timing: Encoding
        encoding_start = time.time()
        out.write(final_frame)
        encoding_time = time.time() - encoding_start
        encoding_time_total += encoding_time

        # emit a progress log every N frames
        if frame_num % LOG_INTERVAL == 0 or frame_num == total_frames:
            elapsed = time.time() - start_time
            processing_fps = frame_num / elapsed if elapsed > 0 else 0
            eta = (total_frames - frame_num) / processing_fps if processing_fps > 0 else 0
            percent = round((frame_num / total_frames) * 100, 1)
            
            # Calculate average times
            avg_inference = (inference_time_total / inference_count * 1000) if inference_count > 0 else 0
            avg_drawing = (drawing_time_total / frame_num * 1000) if frame_num > 0 else 0
            avg_encoding = (encoding_time_total / frame_num * 1000) if frame_num > 0 else 0

            log("processing", f"Processing frame {frame_num}/{total_frames}",
                current_frame=frame_num,
                total_frames=total_frames,
                percent=percent,
                elapsed=round(elapsed, 1),
                eta=round(eta, 1),
                processing_fps=round(processing_fps, 1),
                players_detected=len(player_detections),
                inference_count=inference_count,
                avg_inference_ms=round(avg_inference, 1),
                avg_drawing_ms=round(avg_drawing, 1),
                avg_encoding_ms=round(avg_encoding, 1)
            )

    # Cleanup
    cap.release()
    out.release()
    csv_file.close()
    if pose_csv_file is not None:
        pose_csv_file.close()

    elapsed = round(time.time() - start_time, 1)

    # Final statistics
    avg_inference = (inference_time_total / inference_count * 1000) if inference_count > 0 else 0
    avg_drawing = (drawing_time_total / frame_num * 1000) if frame_num > 0 else 0
    avg_encoding = (encoding_time_total / frame_num * 1000) if frame_num > 0 else 0
    total_fps = frame_num / elapsed if elapsed > 0 else 0

    # Confidence aggregates
    avg_confidence = round(sum(conf_values) / len(conf_values), 4) if conf_values else None
    min_confidence = round(min(conf_values), 4) if conf_values else None
    max_confidence = round(max(conf_values), 4) if conf_values else None

    log("video_complete", "Video processing finished",
        total_frames=frame_num,
        elapsed=elapsed,
        total_fps=round(total_fps, 1),
        inference_count=inference_count,
        avg_inference_ms=round(avg_inference, 1),
        avg_drawing_ms=round(avg_drawing, 1),
        avg_encoding_ms=round(avg_encoding, 1),
        avg_confidence=avg_confidence,
        min_confidence=min_confidence,
        max_confidence=max_confidence,
        output_path=output_path,
        csv_path=csv_path,
        pose_keypoints_path=pose_csv_path,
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


def save_video(output_video_frames, output_video_path, fps=24):
    """Write frames to an MP4 video file."""
    if not output_video_frames:
        return
    
    h, w = output_video_frames[0].shape[:2]
    fourcc = cv2.VideoWriter_fourcc(*'avc1')
    out = cv2.VideoWriter(output_video_path, fourcc, fps, (w, h))
    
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

    # OPTIMIZATION: Draw directly on frame instead of making another copy
    frame[y_offset:y_offset+new_h, x_offset:x_offset+new_w] = mini_map

    return frame