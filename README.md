# Computer Vision Web Application

## Overview

This repository hosts a full-stack web application designed to demonstrate the power of modern Computer Vision (CV) models. It provides a user-friendly interface for uploading images and videos, running various CV tasks (such as object detection and image classification), and visualizing the results directly in the browser.

The core object detection logic uses a Python script on the server, which takes an image path, processes it with the YOLOv11 model, saves the annotated result, and returns the path to the Node.js backend.

---

## Features

- **Image Upload:** Easily upload images in standard formats (JPEG, PNG) via drag-and-drop or file selection.
- **Real-time Object Detection:** Utilize the YOLOv11 Nano model (`yolo11n.pt`) pre-trained on the COCO dataset via Ultralytics to detect and localize multiple objects.
- **Image Classification:** Identify the dominant class or classes present in the uploaded image.
- **Result Visualization:** Display bounding boxes, confidence scores, and class labels overlaid on the original image. Annotated images are saved to the `/results` directory.
- **API Endpoint:** RESTful API for programmatic access to the computer vision services.
- **Responsive UI:** Clean, responsive interface built using custom CSS.

---

## Technology Stack

- **Frontend (Client):** JavaScript/TypeScript, HTML, CSS
- **Backend (Server):** Node.js
- **Database:** PostgreSQL (managed via Docker)
- **Computer Vision Core:** Python, OpenCV, Ultralytics YOLOv11
- **Package Management:** npm (Node.js) and pip (Python)

---

## Installation and Setup

Follow these steps to get the application running on your local machine.  

### Prerequisites

- Node.js (with npm)
- Docker
- Python 3.8+
- Git

---

### 1. Clone the Repository

```bash
git clone https://github.com/lzam0/Computer-Vision-Web-Application.git
cd Computer-Vision-Web-Application
```

### 2. Install Dependencies

#### A. Python/CV Core Dependencies

```bash
cd server
pip install -r requirements.txt
```

#### B. Node.js Dependencies

```bash
# Server Dependencies
cd server
npm install
cd ..

# Client Dependencies
cd client
npm install
cd ..
```

### 3. Model Weights Setup (Automatic)

The main detection script automatically downloads the necessary yolo11n.pt model weights from Ultralytics on the first run.

- Weights Path: /server/weights/yolo11n.pt

- Results Path: /results (created in the root directory)

### 4. Run the Application

The application runs in three parallel steps. Open three terminal windows.

#### A. Start the PostgreSQL Database

```bash
cd server
npm run db
```

Wait for the PostgreSQL container to fully initialize before proceeding.

#### B. Start the Backend Server (API)

```bash
cd server
npm run dev
```

#### C. Start the Frontend Application

```bash
cd client
npm run dev

```

The frontend application should now be accessible, likely at http://localhost:5173

### Usage

1. **Sign In/Up**: Access the application through the authentication gate.
2. **Upload Footage**: Use the **File Uploader** to add MP4/MOV videos with custom titles and footage dates.
3. **Media Gallery**: View all uploaded clips with real-time extracted metadata (resolution, duration, etc.).
4. **Analyse Pipeline**:
    - **Step 1**: Select a clip from your real library.
    - **Step 2**: **Annotate Court Points** — Place 10 reference points on a randomly extracted frame.
    - **Step 3**: Select a YOLO detection model.
    - **Step 4**: Review configuration and **Run Analysis**.
5. **Visualize**: View processed tracking results and performance metrics.

---

## Technical Implementation Details

### Responsive Court Annotation
To ensure annotation points remain accurate across all screen sizes and resolutions:
- **Normalized Coordinates**: Points are stored as decimal percentages (0.0 to 1.0) relative to the image dimensions rather than absolute pixels.
- **Dynamic Scaling**: The UI uses CSS percentage-based positioning (`left: x%`, `top: y%`) to render points and SVG lines, keeping them perfectly locked to the video frame during browser resizing.

### Random Frame Extraction (In-Memory)
The "Analyse" step uses a custom Node.js controller that:
- Uses `ffprobe` to determine the total duration of a video.
- Picks a random timestamp (avoiding the extreme start/end).
- Spawns an `ffmpeg` process to extract a single frame and pipes it directly to the response as a **Base64 Data URL**, avoiding unnecessary disk I/O.

### Dynamic State Management
- **React Hooks**: Utilizes `useEffect` for synchronized data fetching on component mount.
- **Environment Variables**: API endpoints are externalized via `NEXT_PUBLIC_API_URL` for flexible deployment across development and production environments.
- **Real Metadata Binding**: Files are processed upon upload to extract physical properties (width, height, fps, duration) which are saved to the PostgreSQL database and bound to the frontend components.