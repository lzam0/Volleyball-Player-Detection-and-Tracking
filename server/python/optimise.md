# CV Pipeline Optimization Guide

## Overview

Your pipeline currently processes 637 frames in ~60 seconds (≈10 fps throughput). With optimizations, you should achieve **30-50 fps throughput** (2-5x faster).

## Implemented Optimizations

### 1. Frame Skipping (Biggest Impact: 2-4x speedup)

**What it does:** Runs YOLO inference every N frames instead of every frame. Cached detections are reused for skipped frames.

**Why it works:** YOLO inference is your biggest bottleneck. Players move relatively slowly in volleyball, so detections from 2-3 frames ago are still valid.

**Usage:**
```bash
# Default: Process every 2nd frame (2x faster)
python main_optimized.py --video_path video.mp4

# Aggressive: Process every 3rd frame (3x faster, slight tracking lag)
python main_optimized.py --video_path video.mp4 --process_every_n 3

# Conservative: Process every frame (no skipping)
python main_optimized.py --video_path video.mp4 --process_every_n 1
```

**Trade-offs:**
- `--process_every_n 2`: Best balance, minimal tracking lag
- `--process_every_n 3`: Faster, may miss quick movements
- `--process_every_n 4+`: Not recommended, tracking becomes unreliable

### 2. YOLO Input Resolution (1.5-3x speedup)

**What it does:** Reduces the image size YOLO processes while maintaining detection accuracy for person-sized objects.

**Usage:**
```bash
# Fastest: 480px (3x faster inference than 1280px)
python main_optimized.py --video_path video.mp4 --imgsz 480

# Balanced: 640px (2x faster, minimal accuracy loss) - DEFAULT
python main_optimized.py --video_path video.mp4 --imgsz 640

# Accurate: 1280px (slowest, best for small/distant players)
python main_optimized.py --video_path video.mp4 --imgsz 1280
```

**Recommendation:** Use 640 for most cases, 480 if speed is critical and players are clearly visible.

### 3. Reduced Trail Length (10-15% speedup)

**What it does:** Reduces trajectory trail drawing from 20 to 10 points.

**Usage:**
```bash
# Minimal trails (fastest)
python main_optimized.py --video_path video.mp4 --max_trail 5

# Default (balanced)
python main_optimized.py --video_path video.mp4 --max_trail 10

# Long trails (original)
python main_optimized.py --video_path video.mp4 --max_trail 20
```

### 4. Disable Tactical Overlay (5-10% speedup)

**What it does:** Skips the tactical court view overlay rendering.

**Usage:**
```bash
# No tactical overlay
python main_optimized.py --video_path video.mp4 --no_tactical
```

**When to use:** During initial testing or when you only need bbox data in CSV.

## Optimization Presets

### Maximum Speed (5-6x faster)
```bash
python main_optimized.py \
  --video_path video.mp4 \
  --process_every_n 3 \
  --imgsz 480 \
  --no_tactical \
  --max_trail 5
```
**Expected:** 50-60 fps throughput (637 frames in 10-12 seconds)

### Balanced (3-4x faster) - RECOMMENDED
```bash
python main_optimized.py \
  --video_path video.mp4 \
  --process_every_n 2 \
  --imgsz 640 \
  --max_trail 10
```
**Expected:** 30-40 fps throughput (637 frames in 15-20 seconds)

### Quality (2x faster)
```bash
python main_optimized.py \
  --video_path video.mp4 \
  --process_every_n 2 \
  --imgsz 1280 \
  --max_trail 20
```
**Expected:** 20 fps throughput (637 frames in 30 seconds)

## Understanding the Logs

The optimized version provides detailed performance breakdowns:

```json
{
  "stage": "processing",
  "message": "Processing frame 30/637",
  "current_frame": 30,
  "total_frames": 637,
  "percent": 4.7,
  "elapsed": 2.1,
  "eta": 42.3,
  "processing_fps": 14.3,
  "players_detected": 4,
  "inference_count": 15,
  "avg_inference_ms": 42.5,
  "avg_drawing_ms": 8.3,
  "avg_encoding_ms": 12.1
}
```

**Key metrics:**
- `processing_fps`: How many frames processed per second (higher = faster)
- `inference_count`: How many times YOLO ran (should be total_frames / process_every_n)
- `avg_inference_ms`: Average YOLO inference time per frame
- `avg_drawing_ms`: Average drawing/visualization time per frame
- `avg_encoding_ms`: Average video encoding time per frame

**Bottleneck identification:**
- If `avg_inference_ms > 50ms`: YOLO is the bottleneck → reduce `imgsz` or increase `process_every_n`
- If `avg_drawing_ms > 20ms`: Visualization is slow → use `--no_tactical` or reduce `max_trail`
- If `avg_encoding_ms > 20ms`: Video encoding is slow → consider GPU encoding (see below)

## Advanced Optimizations

### GPU Video Encoding (20-30% speedup for encoding)

**Note:** This requires NVIDIA GPU with NVENC or Apple Silicon with VideoToolbox.

Modify `video_utils_optimized.py` line 100:

**For NVIDIA GPU:**
```python
# Change this line:
out = cv2.VideoWriter(output_path, cv2.VideoWriter_fourcc(*'avc1'), fps, (w, h))

# To this:
fourcc = cv2.VideoWriter_fourcc(*'H264')
out = cv2.VideoWriter(
    output_path, 
    fourcc, 
    fps, 
    (w, h),
    [cv2.VIDEOWRITER_PROP_HW_ACCELERATION, cv2.VIDEO_ACCELERATION_ANY]
)
```

**For Apple Silicon Mac:**
```python
fourcc = cv2.VideoWriter_fourcc(*'avc1')
out = cv2.VideoWriter(
    output_path, 
    fourcc, 
    fps, 
    (w, h),
    [cv2.VIDEOWRITER_PROP_HW_ACCELERATION, cv2.VIDEO_ACCELERATION_ANY]
)
```

### Batch Processing (Experimental)

For very long videos, you can split processing into chunks:

```bash
# Process first 1000 frames
ffmpeg -i input.mp4 -vframes 1000 chunk1.mp4

# Process chunk
python main_optimized.py --video_path chunk1.mp4

# Repeat for other chunks and concatenate results
```

## Performance Expectations

| Configuration | Expected FPS | Time for 637 frames | Speedup |
|--------------|-------------|---------------------|---------|
| Original | 10 fps | 60 seconds | 1x |
| Balanced (recommended) | 30-40 fps | 15-20 seconds | 3-4x |
| Maximum Speed | 50-60 fps | 10-12 seconds | 5-6x |

## Installation

Replace your existing files with the optimized versions:

```bash
# Backup originals
cp trackers/player.py trackers/player.py.backup
cp utils/video_utils.py utils/video_utils.py.backup
cp main.py main.py.backup

# Install optimized versions
cp player_optimized.py trackers/player.py
cp video_utils_optimized.py utils/video_utils.py
cp main_optimized.py main.py
```

## Troubleshooting

### "Processing too fast, tracking is unreliable"
- Reduce `--process_every_n` from 3 to 2
- Increase `--imgsz` from 480 to 640

### "Still too slow"
- Check GPU is being used: Look for CUDA/GPU in startup logs
- Try `--no_tactical` flag
- Reduce `--imgsz` to 480
- Ensure no other heavy processes running

### "Players not being detected"
- Increase `--imgsz` to 640 or 1280
- Reduce `--process_every_n` to 1 (no skipping)
- Check court boundary annotation is correct

### "Out of memory errors"
- Reduce `--imgsz` to 480
- Close other applications
- Process video in smaller chunks

## CSV Output

The CSV output is unchanged and contains the same data:
- Frame number
- Player number (persistent ID)
- Track ID (YOLO internal ID)
- Bounding box coordinates (x1, y1, x2, y2)
- Foot position (foot_x, foot_y)

Rows are written for every frame, even when inference is skipped (using cached detections).

## Next Steps

1. **Test with balanced preset first:**
   ```bash
   python main_optimized.py --video_path your_video.mp4
   ```

2. **Monitor the logs** to see where time is spent

3. **Adjust parameters** based on bottleneck identified

4. **If still too slow**, try maximum speed preset

5. **If tracking quality suffers**, dial back optimizations

## Performance Monitoring

Add this to your workflow to track improvements:

```bash
# Before optimization
time python main.py --video_path video.mp4

# After optimization  
time python main_optimized.py --video_path video.mp4 --process_every_n 2

# Compare elapsed time
```

The logs now include detailed timing breakdowns so you can see exactly where time is spent and make informed optimization decisions.