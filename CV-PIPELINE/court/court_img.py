import cv2
import numpy as np
import csv
import os

class ImageClickMapper:
    def __init__(self, image_path):
        self.image_path = image_path
        self.points = []
        self.image = None

    # Mouse callback
    def select_points(self, event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN:
            self.points.append((x, y))
            print(f"Clicked at pixel position: (x={x}, y={y})")

            # Draw point
            cv2.circle(self.image, (x, y), 5, (0, 0, 255), -1)
            cv2.putText(
                self.image,
                f"{len(self.points)}",
                (x + 5, y - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (0, 0, 255),
                1
            )

            cv2.imshow("Click Image", self.image)

    def load_image(self):
        self.image = cv2.imread(self.image_path)
        if self.image is None:
            raise FileNotFoundError(f"Could not load image: {self.image_path}")

    def collect_points(self):
        cv2.imshow("Click Image", self.image)
        cv2.setMouseCallback("Click Image", self.select_points)

        print("Click anywhere on the image.")
        print("Press 'q' to quit.")

        while True:
            key = cv2.waitKey(1) & 0xFF
            if key == ord('q'):
                break

        cv2.destroyAllWindows()
        print("Collected points:", self.points)

    def save_points_to_csv(self, output_path='clicked_points.csv'):
        with open(output_path, 'w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(['Point_ID', 'X', 'Y'])
            for i, (x, y) in enumerate(self.points):
                writer.writerow([i + 1, x, y])

        print(f"Points saved to '{output_path}'")


if __name__ == "__main__":
    image_file = "CV-PIPELINE/data/court.jpg"
    mapper = ImageClickMapper(image_file)
    mapper.load_image()
    mapper.collect_points()
    mapper.save_points_to_csv()
