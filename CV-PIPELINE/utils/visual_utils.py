import cv2
import numpy as np
import matplotlib.pyplot as plt

def map_points_to_court(points, H):
    """
    Map a list of (x, y) points using homography matrix H.
    """
    pts = np.array(points, dtype=np.float32).reshape(-1, 1, 2)
    mapped = cv2.perspectiveTransform(pts, H)
    return mapped.reshape(-1, 2)

def plot_court_image(court_path):
    """
    Load court image and convert to RGB for matplotlib plotting.
    """
    court_img = cv2.imread(court_path)
    return cv2.cvtColor(court_img, cv2.COLOR_BGR2RGB)

def show_heatmap_on_court(court_img, x, y, bins=(100, 50), alpha=0.6, cmap='Reds', title="Heatmap"):
    """
    Overlay a 2D heatmap on top of the court image.
    """
    plt.figure(figsize=(12, 6))
    plt.imshow(court_img)

    heatmap, xedges, yedges = np.histogram2d(x, y, bins=bins)
    extent = [xedges[0], xedges[-1], yedges[0], yedges[-1]]
    plt.imshow(heatmap.T, cmap=cmap, alpha=alpha, extent=extent, origin='lower')

    plt.title(title)
    plt.xlabel("Court X")
    plt.ylabel("Court Y")
    plt.show()
