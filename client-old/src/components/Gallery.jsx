import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import "../styles/Files.css";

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
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}upload`);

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

  // Annotation Page
  const navigateToAnnotate = () => {
    navigate("/Annotate");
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
                src={`${process.env.NEXT_PUBLIC_API_URL}${file.path}`}

                alt={file.original_name}
              />
            ) : (
              <video
                src={`${process.env.NEXT_PUBLIC_API_URL}${file.path}`}
                controls
              />
            )}
          </div>

          {/* File Data*/}
          <div className="file-info">
            {/* Line 1 - Original File Name | File Size*/}
            <div className="info-line">
              <p><strong>Original Name:</strong> {file.original_name}</p>
              <p><strong>Size:</strong> {(file.size / 1024).toFixed(2)} KB</p>
            </div>

            {/* Line 2 - Resolution | FPS | Duration | Total Frames */}
            <div className="info-line">
              <p><strong>Resolution:</strong>
                {file.width && file.height ? `${file.width} x ${file.height}` : "N/A"}
              </p>

              {file.mime_type.startsWith("video/") && (
                <>
                  <p><strong>FPS:</strong> {file.fps ? file.fps.toFixed(2) : "N/A"}</p>
                  <p><strong>Duration:</strong>
                    {file.duration ? `${file.duration.toFixed(2)} seconds` : "N/A"}
                  </p>
                  <p><strong>Total Frames:</strong>
                    {file.total_frames ?? "N/A"}
                  </p>
                </>
              )}
            </div>

            {/* Line 3 */}
            <div className="info-line">
              <button
                className="small-button"
                onClick={async () => {
                  try {
                    // Call backend to split frames, sending credentials
                    const res = await axios.post(
                      `${process.env.NEXT_PUBLIC_API_URL}video/split/${file.id}`,
                      {},
                      { withCredentials: true }
                    );
                    console.log(res.data.message);

                    // Navigate to annotation page after frames are ready
                    navigate("/Annotate", { state: { fileId: file.id } });
                  } catch (err) {
                    console.error("Failed to extract frames:", err);
                    alert("Failed to extract frames. Check console for details.");
                  }
                }}
              >
                Label Frames
              </button>

              <p>(15 Frames Chosen)</p>
            </div>


            {/* Action buttons on right */}
            <div className="file-actions">
              <button className="small-button">Download Video</button>
              <button className="small-button">Play / View</button>
            </div>

          </div>
        </div>
      ))}
    </div>
  );
}