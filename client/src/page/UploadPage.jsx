import { useState } from "react";

// CSS
import "../App.css";

// Components
import Navbar from "../components/Navbar";
import FileUpload from "../components/FileUpload";

function UploadPage() {
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    console.log("Selected file:", file);
  };

  const handleSubmit = () => {
    if (!selectedFile) return;

    // Example: prepare FormData to send to backend
    const formData = new FormData();
    formData.append("file", selectedFile);

    // Replace with your backend API call
    fetch("http://localhost:5000/upload", {
      method: "POST",
      body: formData,
    })
      .then((res) => res.json())
      .then((data) => {
        console.log("Server response:", data);
        alert("File submitted successfully!");
      })
      .catch((err) => {
        console.error(err);
        alert("Error uploading file");
      });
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

          <button onClick={handleSubmit} className="submit-button" disabled={!selectedFile}>
            Submit
          </button>
        </div>

        <div className="large-widget">
          <h2>Upload Gallary</h2>
        </div>
      </div>
    </div>
  );
}

export default UploadPage;
