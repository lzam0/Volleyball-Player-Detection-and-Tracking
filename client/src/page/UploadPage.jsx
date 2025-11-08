import { useState } from "react";

// CSS
import "../App.css";

// Components
import Navbar from "../components/Navbar";
import FileUpload from "../components/FileUpload";
import Gallery from "../components/Gallery";

function UploadPage() {
  const [selectedFile, setSelectedFile] = useState(null); // State to track selected file
  const [refreshGallery, setRefreshGallery] = useState(false); // New state to trigger gallery refresh
  
  // File selection front end validation
  const handleFileSelect = (file) => {
    // Allowed MIME types
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "video/mp4",
      "video/webm",
      "video/ogg",
    ];

    // Create an alert
    if (!allowedTypes.includes(file.type)) {
      alert("Only images and videos are allowed!");
      return;
    }

    setSelectedFile(file);
    console.log("Selected file:", file);
  };

  // Handle file submission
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
        setSelectedFile(null); // Clear selected file after upload
        setRefreshGallery((prev) => !prev); // Toggle flag to refresh gallery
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

        <h2>Upload Gallery</h2>
        <div className="large-widget">
          <Gallery refreshFlag={refreshGallery} />
        </div>
      </div>
    </div>
  );
}

export default UploadPage;
