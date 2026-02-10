import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

// UI Components
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "../components/ui/toggle-group";
import { ScrollArea } from "../components/ui/scroll-area";

// Auth Context
import { useAuth } from "../context/AuthContext";

// Styles
import '../styles/annotate.css';


// Annotate Frame Page Content
const AnnotateFrame = ({ currentFrame, points, setPoints, clickType, objectClass}) => {
  const imgRef = useRef(null);
  const { user: currentUser } = useAuth();

  const handleClick = async (e) => {
    const img = imgRef.current;
    const rect = img.getBoundingClientRect();

    // Get click coordinates relative to the displayed image (for UI)
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Add point for display
    setPoints([...points, { x: clickX, y: clickY, type: clickType, objectClass }]);

    // Scale coordinates for backend (natural image size)
    const scaleX = img.naturalWidth / img.width;
    const scaleY = img.naturalHeight / img.height;
    const backendX = Math.round(clickX * scaleX);
    const backendY = Math.round(clickY * scaleY);

    // Send scaled point to backend
    await fetch("http://localhost:5000/api/annotate-point", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        framePath: currentFrame,
        userId: currentUser.user_id,
        x: backendX,
        y: backendY,
        type: clickType,
        objectClass
      })
    });
  };


  return (
    <div className="annotate-wrapper">
      <img
        ref={imgRef}
        src={`http://localhost:5000${currentFrame}`}
        onClick={handleClick}
        alt="Frame"
        className="annotatable-image"
      />

      {points.map((p, index) => (
        <div
          key={index}
          className={`annotation-point ${p.type}`} // positive or negative
          style={{ left: p.x, top: p.y }}
        />
      ))}

    </div>
  );
};


// Annotate Page Component
export default function AnnotatePage() {
  const [clickType, setClickType] = useState("positive");
  const [objectClass, setObjectClass] = useState("players");
  const [frames, setFrames] = useState([]);
  const [currentFrame, setCurrentFrame] = useState(null);
  const [points, setPoints] = useState([]);
  const [processedImage, setProcessedImage] = useState(null);

  const location = useLocation();
  const fileId = location.state?.fileId;
  const { user: currentUser } = useAuth();

  useEffect(() => {
    async function fetchFrames() {
      try {
        const res = await fetch(`http://localhost:5000/api/files/${fileId}/frames`);
        if (!res.ok) throw new Error("Failed to fetch frames");
        const data = await res.json();
        setFrames(data.frames);
        if (data.frames.length > 0) setCurrentFrame(data.frames[0]);
      } catch (err) {
        console.error("Fetch failed loading frames:", err);
      }
    }
    fetchFrames();
  }, [fileId]);

  const handleNextFrame = () => {
    if (!currentFrame || frames.length === 0) return;

    const currentIndex = frames.indexOf(currentFrame);
    const nextIndex = currentIndex + 1;

    if (nextIndex < frames.length) {
      setCurrentFrame(frames[nextIndex]);
      setPoints([]); // reset clicks for the new frame
      setProcessedImage(null); // reset processed image
    } else {
      alert("You are on the last frame!");
    }
  };


  const handleAnnotateFrame = async () => {
    if (!currentFrame) {
      console.warn("No current frame selected.");
      return;
    }

    try {
      const payload = {
        framePath: currentFrame,
        userId: currentUser?.user_id,
        clickType,      // 'positive' or 'negative'
        objectClass,    // 'players' or 'ball'
        points: points || [] // ensure array
      };

      console.log("Sending frame data to server:", payload);

      const response = await fetch("http://localhost:5000/api/process-frame", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      // Check if server responded
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Server returned error:", response.status, errorText);
        alert(`Server error ${response.status}: ${errorText}`);
        return;
      }

      const data = await response.json();
      console.log("Processed frame response:", data);

      if (data.success && data.processedImagePath) {
        setProcessedImage(`http://localhost:5000/${data.processedImagePath}`);
      } else {
        console.warn("No processed image returned:", data);
        alert("Processing failed: see console for details.");
      }

    } catch (err) {
      console.error("Fetch failed:", err);
      alert("Failed to fetch processed frame. Check server logs.");
    }
  };


  const handleClear = () => {
    setPoints([]);
    setProcessedImage(null);
  };

  return (
    <div className="annotate-page">
      <div className="annotate-left">
        <Card className="card">
          <CardContent className="card-content">
            <h2 className="card-title">Original Frame</h2>
            <div className="image-frame">
              {currentFrame ? (
                <AnnotateFrame
                  currentFrame={currentFrame}
                  points={points}
                  setPoints={setPoints}
                  clickType={clickType}
                  processedImage={processedImage}
                  objectClass={objectClass}
                />
              ) : (
                <div className="placeholder-text">Loading...</div>
              )}
            </div>

            <div className="controls">
              <Button className="button" onClick={handleAnnotateFrame}>Annotate Image</Button>
              <Button variant="outline" className="button outline" onClick={handleClear}>Clear Clicks</Button>
              <Button variant="secondary" className="button" onClick={handleNextFrame}>Next Frame</Button>

              <div className="click-type">
                <p className="click-type-label">Add and Remove Objects</p>
                <ToggleGroup type="single" value={clickType} onValueChange={setClickType}>
                  <ToggleGroupItem value="positive" className="toggle-item">Add</ToggleGroupItem>
                  <ToggleGroupItem value="negative" className="toggle-item">Remove</ToggleGroupItem>
                </ToggleGroup>
              </div>

              <div className="object-class">
                <p className="click-type-label">Object Class</p>
                <ToggleGroup type="single" value={objectClass} onValueChange={setObjectClass}>
                  <ToggleGroupItem value="players" className="toggle-item">Players</ToggleGroupItem>
                  <ToggleGroupItem value="ball" className="toggle-item">Ball</ToggleGroupItem>
                </ToggleGroup>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card">
          <CardContent className="card-content">
            <h2 className="card-title">Segmented Output</h2>
            <div className="image-frame">
              {processedImage ? (
                <img src={processedImage} alt="Segmented" className="processed-image" />
              ) : (
                <div className="placeholder-text">Rendered segmented image</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* RIGHT SIDE – Object List */}
      <div className="annotate-right">
        <Card className="card full-height">
          <CardContent className="card-content full-height">
            <h2 className="card-title">Detected Objects</h2>
            <ScrollArea className="scroll-area">
              <div className="object-list">
                {[...Array(13)].map((_, i) => (
                  <div key={i} className={`object-item ${objectClass}`}>
                    <p className="object-title">Object #{i + 1}</p>
                    <p className="object-subtitle">Label or mask info...</p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}