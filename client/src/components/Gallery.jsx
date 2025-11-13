import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import "./Files.css";

export default function Gallery({ refreshFlag }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate(); 

  // Fetch files from the server whenever refreshFlag changes
  useEffect(() => {
    const fetchFiles = async () => {
      setLoading(true); // indicate loading state
      try {
        // GET request to fetch all uploaded files
        const res = await axios.get("http://localhost:5000/upload");
        
        // update state with files
        setFiles(res.data);
      } catch (err) {
        console.error("Failed to fetch files:", err);
      } finally {
        setLoading(false); // stop loading indicator
      }
    };

    fetchFiles();
  }, [refreshFlag]); // Refresh the page when upload successful

  const handleAnalyse = async (file) => {
    setLoading(true);
    try {
      // Trigger YOLO analysis on the server
      const res = await axios.get(`http://localhost:5000/upload/analyse/${file.id}`);

      // Once analysis is done, navigate to AnalysePage
      // You can pass annotated path via state
      navigate(`/analyse/${file.id}`, { state: { annotatedPath: res.data.annotatedPath } });

    } catch (err) {
      console.error("Error analysing file:", err);
      alert("Analysis failed. Check server logs.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Loading gallery...</p>;
  if (!files.length) return <p>No files uploaded yet.</p>;

  return (
    <div className="gallery">
      {files.map((file) => (
        <div key={file.id} className="file-row">
          {/* Media preview */}
          <div className="file-media">
            {file.mime_type.startsWith("image/") ? (
              <img
                src={`http://localhost:5000/${file.path}`}
                alt={file.original_name}
              />
            ) : (
              <video
                src={`http://localhost:5000/${file.path}`}
                controls
              />
            )}
          </div>

          {/* Info + Analyse button */}
          <div className="file-info">
            <p><strong>Name:</strong> {file.original_name}</p>
            <p><strong>Size:</strong> {(file.size / 1024).toFixed(2)} KB</p>
            <p><strong>Resolution:</strong> {file.width && file.height ? `${file.width} x ${file.height}` : "N/A"}</p>
            <p><strong>Uploaded At:</strong> {new Date(file.uploaded_at).toLocaleString()}</p>
            
            <button
              className="analyse-button"
              onClick={() => handleAnalyse(file)}
            >
              Analyse
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}