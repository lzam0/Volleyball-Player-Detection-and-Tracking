import { BrowserRouter as Router, Routes, Route, useNavigate } from "react-router-dom";
// CSS
import "./App.css";

// Components
import Navbar from "./components/Navbar";

// Pages
import Login from "./page/Login";
import AnalysePage from "./page/AnalysePage";
import Training from "./page/Training";
import Annotate from "./page/Annotate";

// Context
import { AuthProvider } from "./context/AuthContext";

// Protected Route
import ProtectedRoute from "./components/ProtectedRoute";


function Home() {
  const navigate = useNavigate(); 

  // Redirect to Login Page
  const navigateToLogin = () => {
    navigate("/Login");
  };

  return (
    <div className="app-container">
      <div>
        <h1>What is UseCV?</h1>
        <p>UseCV is a web application that allows users to upload images and leverages the You Only Look Once (YOLO) object detection algorithm 
          to identify and label objects within those images. It provides a simple interface for quickly analyzing pictures and visualizing
          detected items.</p>

          <p>This system will be utilising YOLO11 model by <a href="https://docs.ultralytics.com/models/yolo11/"> Ultralytics</a>. The YOLO11 model is the most recent 
            version of YOLO providing the most efficient, accurate and fastest model yet. Furthermore, the model is pretrained on the
            <a href="https://docs.ultralytics.com/datasets/detect/coco/"> Common Objects in Context (COCO)</a> dataset
            which contains 80 different object classes including people, vehicles, animals, and everyday items. This extensive training allows the model
            to accurately detect and classify a wide variety of objects in images.
          </p>
          <button onClick={navigateToLogin}>Login to Start</button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/Login" element={<Login />} />
          <Route
            path="/Training"
            element={
              <ProtectedRoute>
                <Training />
              </ProtectedRoute>
            }
          />
          <Route
            path="/Annotate"
            element={
              <ProtectedRoute>
                <Annotate />
              </ProtectedRoute>
            }
          />
          <Route path="/analyse/:fileId" element={<AnalysePage />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
