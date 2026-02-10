import sys
import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import cv2

# Path setup
BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.append(BASE_DIR)

from utils.visual_utils import plot_court_image

# Helper functions
def map_points_to_court(points, H):
    """
    Maps (x, y) points from video space → court image space using homography.
    """
    points = np.asarray(points, dtype=np.float32).reshape(-1, 1, 2)
    mapped = cv2.perspectiveTransform(points, H)
    return mapped.reshape(-1, 2)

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

    # Filter for Near Side (Bottom half of the court image)
    # Adjust h/2 if your court 'near side' starts slightly higher or lower
    near_mask = court_coords[:, 1] > (h * 0.5)
    coords = court_coords[near_mask]

    if len(coords) == 0:
        print("No points found in the near-court region.")
        return

    # Compute 2D Histogram
    # Swap bins to (y, x) logic or ensure range matches w, h
    heatmap, xedges, yedges = np.histogram2d(
        coords[:, 1], coords[:, 0], 
        bins=bins, 
        range=[[0, h], [0, w]]
    )

    # Smoothing for the "Glow"
    heatmap = cv2.GaussianBlur(heatmap, blur_kernel, 0)

    # Make lower-density areas more visible or "hotter" - Gamma
    heatmap = np.power(heatmap, gamma)

    # Normalization (0 to 1)
    if heatmap.max() > 0:
        heatmap = heatmap / heatmap.max()

    # Make a mask where intensity is very low so it doesn't dull the court image
    heatmap_masked = np.ma.masked_where(heatmap < 0.05, heatmap)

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

# Paths
csv_path = os.path.join(BASE_DIR, "output", "player_traj_player_data.csv")
court_img_path = os.path.join(BASE_DIR, "data", "court.png")
H_path = os.path.join(BASE_DIR, "court", "homography_matrix.npy")

# Load data
df = pd.read_csv(csv_path)
H = np.load(H_path)
court_img = plot_court_image(court_img_path)

# Map foot positions → court
foot_points = df[["foot_x", "foot_y"]].values
court_coords = map_points_to_court(foot_points, H)

# Show heatmap
show_heatmap_on_court(
    court_img, 
    court_coords, 
    bins=(150, 250), 
    alpha=0.6, 
    cmap="jet", 
    gamma=1.0, 
    blur_kernel=(15, 15)
)