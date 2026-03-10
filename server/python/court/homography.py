import argparse
import os
import sys
import numpy as np
import pandas as pd
from court_mapper import CourtMapper

def main(video_path):
    try:
        # Directory containing the video
        output_dir = os.path.dirname(video_path)
        os.makedirs(output_dir, exist_ok=True)

        # Path to the CSV of court points
        points_csv_path = os.path.join(output_dir, "court_points.csv")
        if not os.path.exists(points_csv_path):
            raise FileNotFoundError(f"court_points.csv not found in {output_dir}")

        print(f"Loading court points from: {points_csv_path}")
        
        # Load court points from CSV
        df = pd.read_csv(points_csv_path)
        print(f"Loaded {len(df)} court points")
        print(f"CSV columns: {df.columns.tolist()}")
        
        # Sort by pointIndex to ensure correct order
        df = df.sort_values('pointIndex')
        
        # Extract just the x, y coordinates as list of tuples
        court_points = [(row['x'], row['y']) for _, row in df.iterrows()]
        print(f"Court points prepared: {len(court_points)} points")

        # Calibration and homography
        print(f"Computing homography for video: {video_path}")
        mapper = CourtMapper(video_path)
        mapper.set_points(court_points)  # Now passing [(x, y), ...] format
        H = mapper.compute_homography()

        # Save homography matrix
        H_path = os.path.join(output_dir, "homography.npy")
        np.save(H_path, H)
        print(f"Homography matrix saved to: {H_path}")
        print(f"Homography matrix shape: {H.shape}")

        # Output video path placeholder
        output_video_path = os.path.join(output_dir, "output.mp4")

        result = {
            "homography": H_path,
            "court_points": points_csv_path,
            "output_video": output_video_path
        }
        
        print("SUCCESS:", result)
        return result

    except Exception as e:
        print(f"ERROR: {str(e)}", file=sys.stderr)
        import traceback
        traceback.print_exc(file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Compute homography matrix from court points CSV.")
    parser.add_argument("--video_path", type=str, required=True, help="Path to the input video")
    args = parser.parse_args()

    main(args.video_path)