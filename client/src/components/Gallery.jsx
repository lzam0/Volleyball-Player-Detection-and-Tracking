import React, { useEffect, useState } from "react";
import axios from "axios";
import "./Files.css";

export default function Gallery({ refreshFlag }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) return <p>Loading gallery...</p>;
  if (!files.length) return <p>No files uploaded yet.</p>;

  return (
    <div className="gallery">
      {files.map((file) => (
        <div key={file.id} className="file-row">
          {/* Media on the left */}
          <div className="file-media">
            {file.mime_type.startsWith("image/") ? (
              <img src={`http://localhost:5000/${file.path}`} alt={file.original_name} />
            ) : (
              <video src={`http://localhost:5000/${file.path}`} controls />
            )}
          </div>

          {/* Metadata on the right */}
          <div className="file-info">
            <p><strong>Name:</strong> {file.original_name}</p>
            <p><strong>Size:</strong> {(file.size / 1024).toFixed(2)} KB</p>
            <p><strong>Resolution:</strong> {file.width && file.height ? `${file.width} x ${file.height}` : "N/A"}</p>
            <p><strong>Uploaded At:</strong> {new Date(file.uploaded_at).toLocaleString()}</p>
          </div>
        </div>
      ))}
    </div>
  );
}