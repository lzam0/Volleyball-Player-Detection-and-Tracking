# visual/heatmap.py
import sys
import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import cv2

# ---------------------------------------------------
# Path setup
# ---------------------------------------------------
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.append(BASE_DIR)

from utils.visual_utils import plot_court_image

# ---------------------------------------------------
# Helper functions
# ---------------------------------------------------
def map_points_to_court(points, H):
    """
    Maps (x, y) points from video space → court image space using homography.
    """
    points = np.asarray(points, dtype=np.float32).reshape(-1, 1, 2)
    mapped = cv2.perspectiveTransform(points, H)
    return mapped.reshape(-1, 2)


# def show_heatmap_on_court(
#     court_img,
#     court_coords,
#     bins=(192, 122),
#     alpha=0.55,
#     cmap="hot",
#     gamma=0.4,              # 🔥 lower = stronger red emphasis
#     blur_kernel=(31, 31),   # 🔥 glow size
#     debug_scatter=False
# ):
#     """
#     Draw player position heatmap on top of court image.
#     """
#     h, w = court_img.shape[:2]

#     # ---------------------------------------
#     # Clamp points to court bounds
#     # ---------------------------------------
#     court_coords[:, 0] = np.clip(court_coords[:, 0], 0, w - 1)
#     court_coords[:, 1] = np.clip(court_coords[:, 1], 0, h - 1)

#     # ---------------------------------------
#     # Keep NEAR side only (bottom half)
#     # ---------------------------------------
#     near_mask = court_coords[:, 1] > h / 2
#     court_coords = court_coords[near_mask]

#     if len(court_coords) == 0:
#         print("⚠️ No points in near-court region.")
#         return

#     x = court_coords[:, 0]
#     y = court_coords[:, 1]

#     # ---------------------------------------
#     # 2D histogram
#     # ---------------------------------------
#     heatmap, _, _ = np.histogram2d(
#         x,
#         y,
#         bins=bins,
#         range=[[0, w], [0, h]]
#     )

#     # ---------------------------------------
#     # Smooth (glow effect)
#     # ---------------------------------------
#     heatmap = cv2.GaussianBlur(heatmap, blur_kernel, 0)

#     # ---------------------------------------
#     # Normalize + power-law boost
#     # ---------------------------------------
#     heatmap = heatmap / heatmap.max()
#     heatmap = np.power(heatmap, gamma)

#     # Mask empty bins (prevents grey overlay)
#     heatmap = np.ma.masked_where(heatmap == 0, heatmap)

#     # ---------------------------------------
#     # Plot
#     # ---------------------------------------
#     plt.figure(figsize=(6, 10))
#     plt.imshow(court_img)

#     plt.imshow(
#         heatmap.T,
#         cmap=cmap,
#         alpha=alpha,
#         extent=[0, w, h, 0],
#         vmin=0,
#         vmax=1
#     )

#     if debug_scatter:
#         plt.scatter(x, y, s=3, c="cyan")

#     plt.title("Player Position Heatmap (Near Court)")
#     plt.axis("off")
#     plt.tight_layout()
#     plt.show()

def show_heatmap_on_court(
    court_img, 
    court_coords, 
    bins=(100, 100), 
    alpha=0.6, 
    cmap="jet", 
    gamma=0.5, 
    blur_kernel=(51, 51)
):
    h, w = court_img.shape[:2]

    # 1. Filter for Near Side (Bottom half of the court image)
    # Adjust h/2 if your court 'near side' starts slightly higher or lower
    near_mask = court_coords[:, 1] > (h * 0.5)
    coords = court_coords[near_mask]

    if len(coords) == 0:
        print("No points found in the near-court region.")
        return

    # 2. Compute 2D Histogram
    # We swap bins to (y, x) logic or ensure range matches w, h
    heatmap, xedges, yedges = np.histogram2d(
        coords[:, 1], coords[:, 0], 
        bins=bins, 
        range=[[0, h], [0, w]]
    )

    # 3. Smoothing for the "Glow"
    heatmap = cv2.GaussianBlur(heatmap, blur_kernel, 0)

    # 4. Power-law scaling (Gamma)
    # This makes lower-density areas more visible or "hotter"
    heatmap = np.power(heatmap, gamma)

    # 5. Normalization (0 to 1)
    if heatmap.max() > 0:
        heatmap = heatmap / heatmap.max()

    # 6. Transparency Masking
    # We create a mask where intensity is very low so it doesn't dull the court image
    heatmap_masked = np.ma.masked_where(heatmap < 0.05, heatmap)

    # 7. Plotting
    plt.figure(figsize=(10, 12))
    plt.imshow(court_img)
    
    # Use 'extent' to align the histogram bins with the image pixels
    plt.imshow(
        heatmap_masked, 
        cmap=cmap, 
        alpha=alpha, 
        extent=[0, w, h, 0], 
        origin='upper',
        interpolation='bilinear' # Smoother transitions
    )

    plt.title("Player Near-Court Density")
    plt.axis("off")
    plt.show()

# ---------------------------------------------------
# Paths
# ---------------------------------------------------
csv_path = os.path.join(BASE_DIR, "output", "player_traj_player_data.csv")
court_img_path = os.path.join(BASE_DIR, "data", "court.png")
H_path = os.path.join(BASE_DIR, "court", "homography_matrix.npy")

# ---------------------------------------------------
# Load data
# ---------------------------------------------------
df = pd.read_csv(csv_path)
H = np.load(H_path)
court_img = plot_court_image(court_img_path)

# ---------------------------------------------------
# Map foot positions → court
# ---------------------------------------------------
foot_points = df[["foot_x", "foot_y"]].values
court_coords = map_points_to_court(foot_points, H)

# ---------------------------------------------------
# Show heatmap
# ---------------------------------------------------
# show_heatmap_on_court(
#     court_img,
#     court_coords,
#     bins=(192, 122),    # matches 1219x1920 aspect
#     alpha=1,
#     gamma=0.3,
#     blur_kernel=(32,32),
#     debug_scatter=False
# )

show_heatmap_on_court(
    court_img, 
    court_coords, 
    bins=(150, 250), 
    alpha=0.6, 
    cmap="jet", 
    gamma=1.0, 
    blur_kernel=(15, 15)
)