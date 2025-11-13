Computer Vision Web ApplicationOverviewThis repository hosts a full-stack web application designed to demonstrate the power of modern Computer Vision (CV) models. It provides a user-friendly interface for uploading images and videos, running various CV tasks (such as object detection and image classification), and visualizing the results directly in the browser.The core object detection logic uses the Python script in the server, which takes an image path, processes it with the YOLOv11 model, and saves the annotated result before returning the path to the Node.js backend.FeaturesImage Upload: Easily upload images in standard formats (JPEG, PNG) using drag-and-drop or file explorer selection.Real-time Object Detection: Utilize the cutting-edge YOLOv11 Nano model (yolo11n.pt) pre-trained on the COCO dataset via Ultralytics to detect and localize multiple objects within an image.Image Classification: Identify the dominant class or classes present in the uploaded image.Result Visualization: Display bounding boxes, confidence scores, and class labels overlaid on the original image. Annotated images are saved to the /results directory.API Endpoint: A RESTful API is provided for programmatic access to the computer vision services.Responsive UI: A clean, responsive user interface built using a modern frontend framework.Technology StackThe project leverages a modern split-stack architecture, utilizing Node.js for the main server and relying on Docker for database management.Frontend (Client): JavaScript/TypeScript (Implied by npm run dev), HTML, CSS (Normal/Custom CSS).Backend (Server): Node.js runtime (Implied by npm run dev).Database: PostgreSQL (managed via Docker).Computer Vision Core: Python, OpenCV, Ultralytics YOLOv11 (pre-trained on COCO dataset) for state-of-the-art object detection.Package Management: npm (Node.js) and pip (Python).Installation and SetupFollow these steps to get the application running on your local machine. This setup requires Node.js (with npm) and Docker to be installed.PrerequisitesNode.js (with npm)DockerPython 3.8+git1. Clone the Repositorygit clone [https://github.com/lzam0/Computer-Vision-Web-Application.git](https://github.com/lzam0/Computer-Vision-Web-Application.git)
cd Computer-Vision-Web-Application



2. Install DependenciesYou need to install dependencies for the Python CV core and the Node.js client/server.A. Python/CV Core DependenciesInstall all required Python packages for the Computer Vision functionality, including ultralytics and opencv-python.pip install -r requirements.txt



B. Node.js Dependencies (Client and Server)Install Node packages for the front-end and back-end applications.# Server Dependencies
cd server
npm install
cd ..

# Client Dependencies
cd client
npm install
cd ..



3. Model Weights Setup (Automatic)The main detection script is configured to automatically download the necessary yolo11n.pt model weights from Ultralytics when the script runs for the first time. The weights will be saved to the /weights folder within the server directory.# Weights Path: /server/weights/yolo11n.pt (Handled automatically on first run)
# Results Path: /results (Created in the root directory)

4. Run the ApplicationThis application runs in three separate, parallel steps. You will need three terminal windows open.A. Start the PostgreSQL DatabaseNavigate to the server directory and run the database using the Docker command.cd server
npm run db
# Wait for the PostgreSQL container to fully initialize before proceeding.



B. Start the Backend Server (API)In a new terminal window, ensure you are in the server directory and start the Node.js backend. This service will execute the Python script upon request.cd server
npm run dev



C. Start the Frontend ApplicationIn a third terminal window, navigate to the client directory and start the development server.cd client
npm run dev



The frontend application should now be accessible, likely at http://localhost:3000 (check the console output for the exact URL).UsageNavigate to the application URL in your web browser.Upload an image by dragging and dropping the file onto the interface or by clicking the upload area to select a file from your file explorer.Once the image is uploaded and visible, select the desired Computer Vision task (e.g., "Object Detection" or "Image Classification").Click the "Analyze" button.The processed image, complete with bounding boxes (for detection) or classification results, will be displayed below.LicenseThis project is licensed under the MIT License - see the LICENSE.md file for details.