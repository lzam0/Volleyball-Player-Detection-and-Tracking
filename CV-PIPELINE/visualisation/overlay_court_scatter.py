import pandas as pd
import matplotlib.pyplot as plt
from utils.visual_utils import map_points_to_court, plot_court_image

# Paths
csv_path = "output/player_traj_player_data.csv"
court_path = "data/court.jpg"
H_path = "court/homography_matrix.npy"

# Load data
df = pd.read_csv(csv_path)
H = np.load(H_path)
court_img = plot_court_image(court_path)

# Plot scatter overlay
plt.figure(figsize=(12, 6))
plt.imshow(court_img)

players = df['player_num'].unique()
colors = plt.cm.get_cmap('tab10', len(players))  # assign colors per player

for idx, p in enumerate(players):
    player_df = df[df['player_num'] == p]
    court_points = map_points_to_court(player_df[['foot_x', 'foot_y']].values, H)
    plt.scatter(court_points[:, 0], court_points[:, 1], s=15, alpha=0.6, color=colors(idx), label=f"P{p}")

plt.title("Player Positions Overlayed on Court")
plt.legend()
plt.show()
