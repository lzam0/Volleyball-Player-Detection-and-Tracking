import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

// CSS
import "../App.css";

// Components
import FileUpload from "../components/FileUpload";
import Gallery from "../components/Gallery";

export default function Training() {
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
        credentials: "include",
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
            <h1>Training</h1>

            <div className="app-container">
                <div className="large-widget">
                    <h2>Upload Training Footage</h2>
                    <p>Start by drag and dropping or selecting a video file and submit the video.</p>
                    <p>For <b>best</b> training footage, use a static camera angle.</p>

                    <FileUpload onFileSelect={handleFileSelect} />
                    {selectedFile && <p>Selected file: {selectedFile.name}</p>}
                    
                    <button onClick={handleSubmit} className="submit-button" disabled={!selectedFile}>
                    Submit
                    </button>
                    
                </div>

                <div className="large-widget">
                    <h2>Training Gallery</h2>
                    <p>View uploaded training footage and selected frames for labelling here.</p>
                    <p>The upload gallery displays the meta data of each video uploaded. There has been 15 frames your training videos selected for labelling</p>
                    <Gallery refreshFlag={refreshGallery} />
                    <p>After training all 15 frames, the program will then run image augmentation</p>
                </div>

                <div className="large-widget">
                    <h2>Training Progress</h2>
                    <p>Monitor the progress of your model training here.</p>
                    <p>Model training functionality coming soon!</p>
                </div>
            </div>
        </div>
    );
}