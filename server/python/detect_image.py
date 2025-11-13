from ultralytics import YOLO
import sys, os, cv2

# Get image path from command line argument
img_path = sys.argv[1]

# Download YOLO11 weights
weights_path = os.path.join(os.path.dirname(__file__), 'weights', 'yolo11n.pt')
output_dir = os.path.join(os.path.dirname(__file__), '..', 'results')
os.makedirs(output_dir, exist_ok=True)

# Load YOLO11 model
print("Loading YOLO11 model...")
model = YOLO(weights_path)
print("Model loaded successfully.")

# Return a list of Results objects in YOLO11
results_list = model(img_path) 

annotated_image_paths = []

for i, r in enumerate(results_list):
      # Return an image array (NumPy)
    annotated_img = r.plot()
    
    # Save using OpenCV
    filename = f"{os.path.splitext(os.path.basename(img_path))[0]}_annotated{i}.jpg"
    save_path = os.path.join(output_dir, filename)
    cv2.imwrite(save_path, annotated_img)
    
    # Append saved path to list
    annotated_image_paths.append(save_path)

# Print the first annotated image path for NodeJS to read
print(annotated_image_paths[0])
