import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// CSS
import "./App.css";

// Components
import Navbar from "./components/Navbar";

// Pages
import UploadPage from "./page/UploadPage";

function Home() {
  return (
    <div className="app-container">
      <div>
        <h1>What is UseCV?</h1>
        <p>UseCV is a web application that allows users to upload images and leverages the You Only Look Once (YOLO) object detection algorithm 
          to identify and label objects within those images. It provides a simple interface for quickly analyzing pictures and visualizing
          detected items.</p>

          <p>This system will be utilising YOLOv8 model by <a href="https://docs.ultralytics.com/models/yolov8/"> Ultralytics</a>. The YOLOv8 model is pretrained on the
            <a href="https://docs.ultralytics.com/datasets/detect/coco/"> Common Objects in Context (COCO)</a> dataset
            which contains 80 different object classes including people, vehicles, animals, and everyday items. This extensive training allows the model
            to accurately detect and classify a wide variety of objects in images.
          </p>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/Uploadpage" element={<UploadPage />} />
      </Routes>
    </Router>
  );
}

export default App;