import numpy as np, cv2, pandas as pd
from pathlib import Path

DIR = Path(__file__).parent

# Fixed reference court coordinates (metres) ordered by pointIndex 1-10
# point 1 - top left corner        point 2 - top right corner
# point 3 - bottom left corner     point 4 - bottom right corner
# point 5 - left half court        point 6 - right half court
# point 7 - left far attack line   point 8 - left close attack line
# point 9 - right far attack line  point 10 - right close attack line
COURT_COORDS = np.array([
    [224, 226], [755, 223], [223, 1295], [754, 1293],
    [221, 761], [756, 759],
    [219, 581], [222, 937], [755, 580], [756, 938],
], dtype='float32')

print("Evaluating homography accuracy...")
H = np.load(DIR / 'homography.npy')
pts = pd.read_csv(DIR / 'court_points.csv').sort_values('pointIndex')

src = pts[['x','y']].values.reshape(-1,1,2).astype(np.float32)
dst_expected = COURT_COORDS[:len(pts)]

projected = cv2.perspectiveTransform(src, H).reshape(-1,2)
errors = np.linalg.norm(projected - dst_expected, axis=1)
print(f"Per-point errors: {errors.round(2)}")
print(f"Mean: {errors.mean():.2f}px, Max: {errors.max():.2f}px")