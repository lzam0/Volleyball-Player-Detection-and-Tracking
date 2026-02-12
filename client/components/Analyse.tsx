"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

interface Video {
  id: string;
  name: string;
  url: string;
}

interface AnalysisResults {
  boxplotVideo: string;
  courtVideo: string;
  heatmap: string;
  csv: string;
}

const Analyse = () => {
  const { user } = useAuth();
  const [videos, setVideos] = useState<Video[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [courtPoints, setCourtPoints] = useState<{ x: number; y: number }[]>([]);
  const [selectedModel, setSelectedModel] = useState("yolov8-11");
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<AnalysisResults | null>(null);

  // Fetch videos for this user
  useEffect(() => {
    if (!user) return;

    fetch(`/api/media?userId=${user.id}`)
      .then((res) => res.json())
      .then((data) => setVideos(data.documents))
      .catch(console.error);
  }, [user]);

  // Handle click to add a court point
  const handlePointClick = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!selectedVideo || courtPoints.length >= 10) return;

    const rect = (e.target as HTMLDivElement).getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCourtPoints([...courtPoints, { x, y }]);
  };

  // Reset court points
  const resetPoints = () => setCourtPoints([]);

  // Run analysis
  const runAnalysis = async () => {
    if (!selectedVideo || courtPoints.length < 10) {
      alert("Select a video and all 10 court points!");
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId: selectedVideo.id,
          courtPoints,
          model: selectedModel,
        }),
      });

      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error(err);
      alert("Analysis failed. Try again.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Analyse Video</h1>

      {/* 1. Video Selection */}
      <section className="mb-6">
        <label className="font-semibold mr-2">Select Video:</label>
        <select
          value={selectedVideo?.id || ""}
          onChange={(e) =>
            setSelectedVideo(videos.find((v) => v.id === e.target.value) || null)
          }
          className="border p-2 rounded"
        >
          <option value="">--Select--</option>
          {videos.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </section>

      {/* 2. Court Point Selection */}
      <section className="mb-6">
        <label className="font-semibold mb-2 block">Select 10 Court Points:</label>
        <div
          onClick={handlePointClick}
          className="relative w-full h-64 bg-gray-100 flex items-center justify-center border rounded"
        >
          {selectedVideo ? (
            <img src={selectedVideo.url} alt="Selected Video" className="h-full" />
          ) : (
            <p>Select a video first</p>
          )}

          {courtPoints.map((p, idx) => (
            <div
              key={idx}
              style={{
                position: "absolute",
                left: `${p.x}%`,
                top: `${p.y}%`,
                width: 12,
                height: 12,
                backgroundColor: "red",
                borderRadius: "50%",
                transform: "translate(-50%, -50%)",
              }}
            />
          ))}
        </div>
        <p className="mt-2">
          Points selected: {courtPoints.length} / 10{" "}
          {courtPoints.length > 0 && (
            <button
              onClick={resetPoints}
              className="ml-2 text-sm text-blue-500 underline"
            >
              Reset
            </button>
          )}
        </p>
      </section>

      {/* 3. Model Selection */}
      <section className="mb-6">
        <label className="font-semibold mr-2">Select Model:</label>
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          className="border p-2 rounded"
        >
          <option value="yolov8-11">YOLOv8-11</option>
          <option value="yolov8-20">YOLOv8-20</option>
        </select>
      </section>

      {/* 4. Run Analysis */}
      <section className="mb-6">
        <button
          onClick={runAnalysis}
          disabled={processing}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          {processing ? "Processing..." : "Run Analysis"}
        </button>
      </section>

      {/* 5. Display Results */}
      {results && (
        <section>
          <h2 className="font-semibold mb-2">Results:</h2>
          <ul className="space-y-2">
            <li>
              Boxplot Video:{" "}
              <a href={results.boxplotVideo} target="_blank" className="text-blue-500 underline">
                Download
              </a>
            </li>
            <li>
              2D Court Render:{" "}
              <a href={results.courtVideo} target="_blank" className="text-blue-500 underline">
                Download
              </a>
            </li>
            <li>
              Heatmap:{" "}
              <a href={results.heatmap} target="_blank" className="text-blue-500 underline">
                Download
              </a>
            </li>
            <li>
              CSV Data:{" "}
              <a href={results.csv} target="_blank" className="text-blue-500 underline">
                Download
              </a>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
};

export default Analyse;
