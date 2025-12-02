import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";

// UI Components
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "../components/ui/toggle-group";
import { ScrollArea } from "../components/ui/scroll-area";

// Styles
import '../styles/annotate.css';

export default function AnnotatePage() {
  const [clickType, setClickType] = useState("positive");
  const [objectClass, setObjectClass] = useState("players");
  const [frames, setFrames] = useState([]);
  const [currentFrame, setCurrentFrame]  = useState(null);

  // Get fileId from location state
  const location = useLocation();
  const { fileId } = location.state;

  useEffect(() => {
    async function fetchFrames() {
      try {
        const res = await fetch(`http://localhost:5000/api/files/${fileId}/frames`);
        if (!res.ok) throw new Error("Failed to fetch frames");

        const data = await res.json();
        setFrames(data.frames);
        if (data.frames.length > 0) setCurrentFrame(data.frames[0]); // show first frame
      } catch (err) {
        console.error("Fetch failed loading frames:", err);
      }
    }

    fetchFrames();
  }, [fileId]);
  
  return (
    <div>
      <div className="annotate-page">
        
        {/* LEFT SIDE – IMAGES */}
        <div className="annotate-left">
          {/* Original Image */}
          <Card className="card">
            <CardContent className="card-content">
              <h2 className="card-title">Original Frame</h2>
              <div className="image-frame">
                {currentFrame ? (
                  <img src={`http://localhost:5000${currentFrame}`} alt="Original Frame" />
                ) : (
                  <span className="placeholder-text">Loading...</span>
                )}
              </div>

              <div className="controls">
                <Button className="button">Run Image Segmentation</Button>
                <Button variant="outline" className="button outline">Clear Clicks</Button>

                <div className="click-type">
                  <p className="click-type-label">Click Type</p>
                  <ToggleGroup type="single" value={clickType} onValueChange={setClickType}>
                    <ToggleGroupItem value="positive" className="toggle-item">Positive</ToggleGroupItem>
                    <ToggleGroupItem value="negative" className="toggle-item">Negative</ToggleGroupItem>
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

          {/* Segmented Output */}
          <Card className="card">
            <CardContent className="card-content">
              <h2 className="card-title">Segmented Output</h2>
              <div className="image-frame">
                <span className="placeholder-text">Rendered segmented image</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT SIDE – OBJECT LIST */}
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
    </div>
  );
}