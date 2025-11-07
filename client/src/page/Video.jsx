import { useState } from "react";

// CSS
import "../App.css";

// Components
import Navbar from "../components/Navbar";
import FileUpload from "../components/FileUpload";

function Video() {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    console.log("Selected file:", file);
  };

  return (
    <div>
      <Navbar />
      <div className="app-container">
        <h1>Upload Images</h1>
        <p>Here you can upload your own images and photos for the system to analyse.</p>

        <div className="large-widget">
          <FileUpload onFileSelect={handleFileSelect} />
          {selectedFile && <p>Selected file: {selectedFile.name}</p>}
        </div>
      </div>
    </div>
  );
}

export default Video;
