import { useState } from "react";
import "../styles/Files.css";

export default function FileUpload({ onFileSelect }) {
  // Tracks whether a file is being dragged over the component so we can
  // toggle an "active" visual state.
  const [dragActive, setDragActive] = useState(false);

  // Handle drag events to set/unset the dragActive flag. We prevent default
  // so the browser doesn't try to open the file when it's dropped.
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Handle file drop: clear drag state and forward the first file to the
  // provided `onFileSelect` callback.
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  // Handle file selection via the file input (when user clicks to pick a file).
  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  // The rendered markup uses a hidden file input and a visible label. The
  // label text changes when a drag is active to give the user feedback.
  return (
    <div
      className={`file-upload ${dragActive ? "active" : ""}`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
    >
      {/* Hidden native file input used for click-to-upload */}
      <input
        type="file"
        className="file-input"
        onChange={handleChange}
        id="fileUploadInput"
      />
      {/* Label that acts as the visible drop/click target */}
      <label htmlFor="fileUploadInput" className="file-label">
        {dragActive ? "Drop your file here..." : "Click or drag file to upload"}
      </label>
    </div>
  );
}
