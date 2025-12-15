import cv2
import numpy as np
from ultralytics import YOLO
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation

# ---- Utility: map pixel to court coordinates ----
def map_player_to_court(px, py, H):
    pt = np.array([[[px, py]]], dtype=np.float32)
    mapped = cv2.perspectiveTransform(pt, H)
    return mapped[0][0]

# ---- Load homography ----
H = np.load('homography_matrix.npy')

# ---- Load YOLOv11 model ----
model = YOLO("yolo11n.pt")  # pretrained
video_path = "python/training_videos/video3.mp4"

# ---- Track players using ByteTrack ----
results = model.track(
    source=video_path,
    tracker="bytetrack.yaml",
    persist=True
)

# ---- Draw volleyball court ----
COURT_LENGTH = 18
COURT_WIDTH  = 9

fig, ax = plt.subplots(figsize=(9, 5))
ax.set_xlim(0, COURT_LENGTH)
ax.set_ylim(0, COURT_WIDTH)
ax.set_xlabel("Court X (m)")
ax.set_ylabel("Court Y (m)")
ax.set_title("Real-time Volleyball Court Player Positions")

# Draw static court lines
def draw_court(ax):
    ax.plot([0, COURT_LENGTH], [0,0], color='black')
    ax.plot([0, COURT_LENGTH], [COURT_WIDTH,COURT_WIDTH], color='black')
    ax.plot([0,0], [0,COURT_WIDTH], color='black')
    ax.plot([COURT_LENGTH,COURT_LENGTH], [0,COURT_WIDTH], color='black')
    ax.plot([COURT_LENGTH/2, COURT_LENGTH/2], [0,COURT_WIDTH], color='gray', linestyle='--')  # center line
    ax.plot([COURT_LENGTH/2 - 3, COURT_LENGTH/2 - 3], [0, COURT_WIDTH], color='red', linestyle='--')  # left attack
    ax.plot([COURT_LENGTH/2 + 3, COURT_LENGTH/2 + 3], [0, COURT_WIDTH], color='red', linestyle='--')  # right attack

draw_court(ax)

colors = plt.cm.get_cmap('tab10')
player_scatters = {}  # player_id -> scatter plot object
player_positions = {}  # player_id -> current position

frames_data = []

# ---- Preprocess results into frame-wise player positions ----
for frame_data in results:
    frame_positions = []
    for box in frame_data.boxes:
        cls = int(box.cls)
        track_id = int(box.id)
        if cls != 0:  # only persons
            continue
        x1, y1, x2, y2 = box.xyxy.cpu().numpy()[0]
        px = (x1 + x2) / 2
        py = y2
        cx, cy = map_player_to_court(px, py, H)
        frame_positions.append((track_id, cx, cy))
    frames_data.append(frame_positions)

# ---- Animation update function ----
def update(frame_idx):
    ax.collections.clear()  # clear previous scatters
    ax.lines = [line for line in ax.lines if line.get_linestyle() in ['-', '--']]  # keep court lines
    
    if frame_idx >= len(frames_data):
        return

    frame_positions = frames_data[frame_idx]

    for track_id, cx, cy in frame_positions:
        player_positions[track_id] = (cx, cy)

    for i, (track_id, pos) in enumerate(player_positions.items()):
        ax.scatter(pos[0], pos[1], s=100, color=colors(i % 10), label=f'Player {track_id}')

ani = FuncAnimation(fig, update, frames=len(frames_data), interval=50)  # 50 ms per frame ~ 20 FPS
plt.show()
