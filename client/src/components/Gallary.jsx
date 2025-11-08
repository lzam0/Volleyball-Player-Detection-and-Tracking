import { useEffect, useState } from "react";
import "./Files.css";

function Gallery() {
  const [images, setImages] = useState([]);

  useEffect(() => {
    fetch("http://localhost:5000/upload") // your GET endpoint
      .then((res) => res.json())
      .then((data) => setImages(data))
      .catch((err) => console.error(err));
  }, []);

  return (
    <div className="gallery">
      {images.length === 0 && <p>No images uploaded yet.</p>}
      <div className="image-grid">
        {images.map((img) => (
          <div key={img.id} className="image-card">
            <img src={`http://localhost:5000/uploads/${img.filename}`} alt={img.original_name} />
            <p>{img.original_name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Gallery;
