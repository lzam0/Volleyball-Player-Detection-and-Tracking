"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useAnalysis } from "@/context/AnalysisContext";

// Components
import AnalyseHeader from "./analyse/AnalyseHeader";
import AnalyseStepper from "./analyse/AnalyseStepper";
import StepSelectClip from "./analyse/StepSelectClip";
import StepCourtPoints from "./analyse/StepCourtPoints";
import StepModelSelection from "./analyse/StepModelSelection";
import StepReviewRun from "./analyse/StepReviewRun";

// Constants
import { STEPS } from "@/constants/steps";
import { MODEL_FAMILIES } from "@/constants/models";

// ── Main page ────────────────────────────────────────────────────────────────
const AnalysePage = () => {
  const { user: currentUser } = useAuth();
  const { activeFileId, setActiveFileId } = useAnalysis();

  // File States
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  // Clip States
  const [selectedClip, setSelectedClip] = useState<any | null>(null);
  const [courtPointsDone, setCourtPointsDone] = useState(false);
  const [courtPointsLoading, setCourtPointsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState("");
  const [inputResolution, setInputResolution] = useState(640);
  const [poseEnabled, setPoseEnabled] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const derivedPoseModel = poseEnabled && selectedModel
    ? (() => {
        const family = MODEL_FAMILIES.find(f => f.sizes.some(s => s.value === selectedModel));
        return family ? `${family.value}-pose` : null;
      })()
    : null;

  const step1Complete = !!selectedClip;
  const step2Complete = courtPointsDone;
  const step3Complete = !!selectedModel;

  const isCurrentlyProcessing = isRunning || (activeFileId !== null);

  // Combine steps with completion status for the stepper
  const completionFlags = [step1Complete, step2Complete, step3Complete, false];
  // The last step (Run Analysis) is marked as incomplete since it's the final action, not a state to achieve.
  const steps = STEPS.map((step, index) => ({
    ...step,
    complete: completionFlags[index] ?? false,
  }));

  // Refresh file gallery
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        // API Request to fetch files for the current user
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/files/media?type=uploaded`, {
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
        setPoseEnabled(false);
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

  // Check if court points already exist for the selected clip
  useEffect(() => {
    if (!selectedClip) return;

    // If no clip is selected, skip the check and reset court points state
    const checkExistingCourtPoints = async () => {
      setCourtPointsLoading(true);
      // API Request to check if court points exist for the selected clip
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/court-points/${selectedClip.file_id}`,
          { credentials: "include" }
        );
        // 200 means points exist — skip annotation
        setCourtPointsDone(res.ok);
      } catch (err) {
        // Error Message
        // To Do Use toast notification
        console.error("Error checking court points:", err);
        setCourtPointsDone(false);
      } finally {
        setCourtPointsLoading(false);
      }
    };
    // Only check for court points if a clip is selected
    checkExistingCourtPoints();
  }, [selectedClip]);


  // ── Functions ──────────────────────────────────────────────────────────────

  // Reset states when changing clip
  const handleResetSteps = () => {
    // Reset all states except selected clip
    // setCourtPointsDone(false);
    setSelectedModel("");
  };

  // Run analysis
  const handleRun = async () => {
    try {
      setIsRunning(true);
      // Wait for 2 seconds to simulate start
      await new Promise((r) => setTimeout(r, 2000));

      console.log("Analysis Started");
      setActiveFileId(selectedClip.file_id);

      // API Request to start analysis
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/analyse`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileId: selectedClip.file_id,
            model: selectedModel,
            inputResolution,
            ...(derivedPoseModel ? { poseModel: derivedPoseModel } : {}),
          }),
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Analysis failed");
      }
    } catch (err: any) {
      console.error("Error analysing clip:", err);
      toast.error("Model unavailable — try a different one", {
        description: err.message !== "Model unavailable — try a different one" ? err.message : undefined,
      });
      setActiveFileId(null);
    } finally {
      setIsRunning(false);
    }
  };

  // Homography
  const handleHomography = async () => {
    if (!selectedClip) return;
    try {
      // API Request to compute homography for the selected clip
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/homography/compute-homography`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fileId: selectedClip.file_id,
          }),
        }
      );

      // Error Message
      // To Do Use toast notification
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

    // Export court points to the server
    try {
      // Map points to the correct format
      const actualPoints = points.map((p) => ({
        x: p.x,
        y: p.y,
        description: p.description,
      }));

      // Payload for the API request
      const payload = {
        fileId: selectedClip.file_id,
        userId: currentUser.user_id,
        points: actualPoints,
      };

      // API request to export court points
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/export-court-points`,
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

      <AnalyseStepper steps={steps} />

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
          exportCourtPoints={exportCourtPoints} courtPointsLoading={false}
        />

        <StepModelSelection
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
          inputResolution={inputResolution}
          setInputResolution={setInputResolution}
          poseEnabled={poseEnabled}
          setPoseEnabled={setPoseEnabled}
          step2Complete={step2Complete}
          step3Complete={step3Complete}
        />

        <StepReviewRun
          selectedClip={selectedClip}
          selectedModel={selectedModel}
          inputResolution={inputResolution}
          step2Complete={step2Complete}
          step3Complete={step3Complete}
          isRunning={isCurrentlyProcessing}
          onRun={handleRun}
        />
      </div>
    </div>
  );
};

export default AnalysePage;