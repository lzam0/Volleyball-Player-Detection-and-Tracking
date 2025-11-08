import "./Files.css";

import { useState, useEffect } from "react";

function Gallery( {refreshFlag }) {
  const [images, setImages] = useState([]);

  useEffect(() => {

    // Fetch all files from the backend
    fetch("http://localhost:5000/upload")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setImages(data); // Data should be an arry of file info
        } else {
          console.error("Data is not an array:", data);
        }
      })
      .catch((err) => console.error(err));
  }, [refreshFlag]); // Refresh the page when upload successful

  if (!images.length) return <p>No uploads yet.</p>;

  return (
    <div className="gallery">
      {images.map((img) => (
        <div key={img.id} className="gallery-item">
          <img
            src={`http://localhost:5000/${img.path}`} // make sure path is accessible
            alt={img.original_name}
            width="200"
          />
        </div>
      ))}
    </div>
  );
}


export default Gallery;
