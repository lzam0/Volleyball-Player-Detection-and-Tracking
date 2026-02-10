import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

import "../App.css";

export default function AnalysePage() {
  const { fileId } = useParams();
  const [file, setFile] = useState(null);
  const [annotatedPath, setAnnotatedPath] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/upload/analyse/${fileId}`);

        setFile(res.data.file);
        setAnnotatedPath(`http://localhost:5000/${res.data.annotatedPath}`);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [fileId]); 

  if (loading) return <p>Loading and analysing file...</p>;
  if (!file) return <p>File not found.</p>;

  return (
    <div className="app-container">
      <h2>Processed Image</h2>
      <div className="analyse-grid">
        <div className="original">
          <h3>Original File</h3>
          {file.mime_type.startsWith("image/") ? (
            <img
              className="responsive-image"
              src={`http://localhost:5000/${file.path}`}
              alt={file.original_name}
            />
          ) : (
            <video
              className="responsive-image"
              src={`http://localhost:5000/${file.path}`}
              controls
            />
          )}
        </div>

        {annotatedPath && (
          <div className="annotated">
            <h3>Annotated (YOLO) Output</h3>
            <img
              className="responsive-image"
              src={annotatedPath}
              alt="YOLO Processed Output"
            />
          </div>
        )}
      </div>
    </div>
  );
}
