# Computer Vision Pipeline Overview

This document explains how the Python-based Computer Vision (CV) pipeline operates within the server environment.

## 1. Pipeline Execution Flow

The pipeline is triggered via the Express backend, specifically through the `analysisController.js`:
- The client sends a request to the `/api/runAnalysis` endpoint (or similar) with a `fileId` and an optional `model` selection (defaulting to `yolov11n`).
- The server looks up the video file's physical path based on the `fileId`.
- The controller verifies that two prerequisite pre-computed files exist in the same directory as the uploaded video:
  - `court_points.csv`: The annotated points defining the court.
  - `homography.npy`: The computed homography matrix for top-down mapping.
- The server spawns a child Python process executing `server/python/main.py`, passing `--video_path` and `--model` as arguments.

## 2. Python Script Operations (`server/python/main.py`)

When the Python script is executed, it follows this sequence:

### A. Initialization & Validation
- Parses the `--video_path` and `--model` arguments.
- Validates the existence of the homography matrix (`homography.npy`) and court points (`court_points.csv`).
- Determines the output path for the processed video (`output.mp4` in the same directory as the input video).

### B. Court Setup & Homography
- Uses `CourtMapper` to load the saved homography matrix and court points.
- Computes the convex hull of the points to create a 2D bounding polygon (`court_boundary`) for the playing area.
- Defines specific zones (e.g., `close_pts`) that help determine which side of the court players are on.

### C. Player Tracking configuration
- Initializes a `PlayerTracker` using the selected YOLO model (e.g., YOLOv11n). 
- The tracker is provided with the YOLO model path, court boundary, side zones, and homography matrix to enable both tracking in the frame and mapping those coordinates to a 2D top-down view.
- Attempts to load a reference `court.png` image for tactical/top-down visualisations.

### D. Video Processing
- Calls `process_video` from `utils.video_utils`. This function iterates over the video frames.
- For each frame, it detects players, filtering out those outside the `court_boundary`.
- Maps the players' feet coordinates to the 2D tactical view using the homography matrix.
- Generates annotations (bounding boxes, trails) and visualises the tactical view.
- Saves the processed video frames to `output.mp4`.

### E. Completion
- Once all frames are processed, the script prints the paths of the resulting files and exits with a success status.
- The Express server detects the process exit, reads the success status, and replies to the client indicating the analysis is complete. The user can then fetch the output video via the `/results` storage endpoint.

## 3. Player Tracker Operations (`trackers/player.py`)

The `PlayerTracker` class handles the core logic for detecting, tracking, and mapping players across video frames. Here is a breakdown of its internal operations per frame:

### A. Detection and Tracking setup
- Uses the Ultralytics YOLO model with ByteTrack to perform object detection and tracking on the current frame constrainted to the `person` class (class 0).
- Records the inference time for performance monitoring.
- If no detections are found, it exits early for that frame.

### B. Spatial Filtering
For each detected bounding box:
- Calculates the "foot anchor" (the bottom center of the bounding box) which represents the point where the player touches the ground.
- **Court Boundary Filter:** Ignores detections where the foot anchor falls outside the computed 2D `court_boundary`.
- **Close Zone Filter:** Continues processing only if the player is within the designated `close_zone` (for instance, the near side of the court).

### C. Identity Persistence and Assignment
The tracker maintains continuous identities for players even if ByteTrack assigns a new tracking ID:
- It maintains a `player_history` containing the active/inactive state, last known coordinates, last seen time, and a "frozen" flag for known players.
- If a ByteTrack ID is unrecognized, it attempts to match it against inactive known players based on three conditions:
  1. The known player is not currently active.
  2. The time elapsed since the known player was last seen is greater than an `entry_timeout` threshold (0.4s).
  3. The spatial distance between the new detection and the last known position is within a `max_speed_px` threshold.
- If a match is found, the new ByteTrack ID inherits the matched player's number and history ("frozen" is set to True).
- If no match is found, a brand new player number is assigned.

### D. Trajectory and Coordinate Mapping
- Applies exponential smoothing (80% new position, 20% historic position) to the foot coordinates to reduce jitter.
- Updates the player's history with the smoothed path, the current timestamp, and marks them active.
- Maintains a trailing history (`foot_trajectories`) of up to `max_trail` points (20 frames) for drawing trajectory lines.
- Uses the provided Homography Matrix (`H`) and the `_map_to_court` method to project the smoothed foot pixel coordinates into the 2D tactical court system.

### E. Cleanup and Return
- At the end of the update loop, any players who were "frozen" (recently matched) but are no longer active in the frame have their "frozen" status reset.
- Returns a structured list of detections including `track_id`, `player_num`, `bbox`, pixel `foot` position, and mapped 2D `court_pos`.
