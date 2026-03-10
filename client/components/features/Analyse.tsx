"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

// Components
import AnalyseHeader from "./analyse/AnalyseHeader";
import AnalyseStepper from "./analyse/AnalyseStepper";
import StepSelectClip from "./analyse/StepSelectClip";
import StepCourtPoints from "./analyse/StepCourtPoints";
import StepModelSelection from "./analyse/StepModelSelection";
import StepReviewRun from "./analyse/StepReviewRun";

// ── Main page ────────────────────────────────────────────────────────────────
const AnalysePage = () => {
  const { user: currentUser } = useAuth();

  // File States
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  // Clip States
  const [selectedClip, setSelectedClip] = useState<any | null>(null);
  const [courtPointsDone, setCourtPointsDone] = useState(false);
  const [selectedModel, setSelectedModel] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  const step1Complete = !!selectedClip;
  const step2Complete = courtPointsDone;
  const step3Complete = !!selectedModel;

  // Refresh file gallery
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        // API Request
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}upload`, {
          credentials: "include",
        });

        // Error Message
        // To Do Use toast notification
        if (!res.ok) throw new Error("Failed to fetch files");

        const data = await res.json();
        setFiles(data);

        // Set default clip if available
        if (data.length > 0) {
          setSelectedClip(data[0]);
        }
        // Reset states
        setCourtPointsDone(false);
        setSelectedModel("");
      } catch (err) {
        // Error Message
        // To Do Use toast notification
        console.error("Error fetching gallery files:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchFiles();
  }, []);

  // ── Functions ──────────────────────────────────────────────────────────────
  const handleResetSteps = () => {
    setCourtPointsDone(false);
    setSelectedModel("");
  };

  // Run analysis
  const handleRun = async () => {
    try {
      setIsRunning(true);
      // Wait for 2 seconds to simulate start
      await new Promise((r) => setTimeout(r, 2000));

      console.log("Analysis Started");

      // API Request
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}analyse`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileId: selectedClip.id,
            model: selectedModel,
          }),
        }
      );

      // Error Message
      // To Do Use toast notification
      if (!response.ok) {
        throw new Error("Analysis request failed");
      }
    } catch (err) {
      // Error Message
      // To Do Use toast notification
      console.error("Error analysing clip:", err);
    } finally {
      setIsRunning(false);
    }
  };

  // Homography 
  const handleHomography = async () => {
    if (!selectedClip) return;
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/homography/compute-homography`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fileId: selectedClip.id,
          }),
        }
      );

      if (!res.ok) throw new Error("Failed to compute homography");

      setCourtPointsDone(true);
    } catch (err) {
      // Error Message
      // To Do Use toast notification
      console.error("Error computing homography:", err);
    }
  };

  const exportCourtPoints = async (points: any[]) => {
    // Error Message
    // To Do Use toast notification
    if (!selectedClip || !currentUser) {
      alert("Please ensure you are logged in and a clip is selected.");
      return;
    }

    try {
      // Map points to the correct format
      const actualPoints = points.map((p) => ({
        x: p.x,
        y: p.y,
        description: p.description,
      }));

      // Payload for the API request
      const payload = {
        fileId: selectedClip.id,
        userId: currentUser.user_id,
        points: actualPoints,
      };

      // API request
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/export-court-points`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      // Error Message
      // To Do Use toast notification
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Server error:", response.status, errorText);
        alert(`Server error ${response.status}: ${errorText}`);
        return;
      }

      await handleHomography();
    } catch (err) {
      // Error Message
      // To Do Use toast notification
      console.error("Export failed:", err);
      alert("Failed to export CSV. Check server logs.");
    }
  };

  return (
    <div className="main-content">
      <AnalyseHeader />

      <AnalyseStepper
        step1Complete={step1Complete}
        step2Complete={step2Complete}
        step3Complete={step3Complete}
      />

      <div className="flex flex-col gap-6 w-full max-w-6xl mx-auto">
        <StepSelectClip
          selectedClip={selectedClip}
          setSelectedClip={setSelectedClip}
          files={files}
          loading={loading}
          step1Complete={step1Complete}
          onResetSteps={handleResetSteps}
        />

        <StepCourtPoints
          selectedClip={selectedClip}
          step1Complete={step1Complete}
          step2Complete={step2Complete}
          setCourtPointsDone={setCourtPointsDone}
          setSelectedModel={setSelectedModel}
          exportCourtPoints={exportCourtPoints}
        />

        <StepModelSelection
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
          step2Complete={step2Complete}
          step3Complete={step3Complete}
        />

        <StepReviewRun
          selectedClip={selectedClip}
          selectedModel={selectedModel}
          step2Complete={step2Complete}
          step3Complete={step3Complete}
          isRunning={isRunning}
          onRun={handleRun}
        />
      </div>
    </div>
  );
};

export default AnalysePage;