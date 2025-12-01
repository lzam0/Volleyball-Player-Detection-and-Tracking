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

    // Prepare FormData to send to backend
    const formData = new FormData();
    formData.append("file", selectedFile);

    // POST request to upload the file
    fetch("http://localhost:5000/upload", {
      method: "POST",
      body: formData,
      credentials: "include", // include cookies for authentication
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
        <h1>Upload Video Footage</h1>

        <div className="large-widget">
          <p>Start by uploading videos that you will use for training oyur object dector(s)</p>
          <p>Here you will also select frames from your training videos for labelling</p>
          <p>Here you can do the following:</p>
          <p> 
            <li> Upload videos for use as training data</li>
            <li> Select frames from videos for labelling/ annotating</li>
            
          </p>
          <FileUpload onFileSelect={handleFileSelect} />
          {selectedFile && <p>Selected file: {selectedFile.name}</p>}

          <button onClick={handleSubmit} className="submit-button" disabled={!selectedFile}>
            Submit
          </button>
        </div>

        <h1>Upload Gallery</h1>
        <div className="large-widget">
          <Gallery refreshFlag={refreshGallery} />
        </div>
      </div>
    </div>
  );
}

export default UploadPage;
