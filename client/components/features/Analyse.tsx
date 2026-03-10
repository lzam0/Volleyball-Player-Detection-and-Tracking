"use client";

import React, { useState, useEffect } from "react";
import {
  CheckCircle2,
  Film,
  MapPin,
  Cpu,
  Play,
  Edit2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import StepBadge from "@/components/shared/StepBadge";
import StepDivider from "@/components/shared/StepDivider";
import ClipCard from "./ClipCard";
import Annotate from "./Annotate";
import { useAuth } from "@/context/AuthContext";

const MODELS = [
  { value: "yolov8n", label: "YOLOv8 Nano", description: "Fast, lower accuracy" },
  { value: "yolov8s", label: "YOLOv8 Small", description: "Balanced" },
  { value: "yolov11n", label: "YOLOv11 Nano", description: "Balanced, lower accuracy" },
  { value: "yolov11s", label: "YOLOv11 Small", description: "Best accuracy, slower" },
];

// ── Main page ────────────────────────────────────────────────────────────────
const AnalysePage = () => {
  const { user: currentUser } = useAuth();
  // File States
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  // Clip States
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
        // Fetch files from API
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}upload`, {
          credentials: "include"
        });

        // Check response
        if (!res.ok) throw new Error("Failed to fetch files");

        // Set files
        const data = await res.json();
        setFiles(data);

        // Set default clip
        setSelectedClip(data[0]);
        setCourtPointsDone(false);
        setSelectedModel("");
      } catch (err) {

        console.error("Error fetching gallery files:", err);
      } finally {
        // Set loading to false
        setLoading(false);
      }
    };

    // Fetch files
    fetchFiles();
  }, []);

  // ── Functions ──────────────────────────────────────────────────────────────
  // Select Clip
  const handleSelectClip = (clip: any) => {
    setSelectedClip(clip);
    setCourtPointsDone(false);
    setSelectedModel("");
  };

  const handleRun = async () => {
    try {
      setIsRunning(true);
      await new Promise((r) => setTimeout(r, 2000));

      setIsRunning(false);
      console.log("Analysis Started");

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}analyse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileId: selectedClip.id,
          model: selectedModel,
        }),
      });
    } catch (err) {
      // Error Message
      // Use toast notifications
      console.error("Error analysing clip:", err);
    }
  };

  const handleHomography = async () => {
    if (!selectedClip) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/homography/compute-homography`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileId: selectedClip.id,
        }),
      });

      if (!res.ok) throw new Error("Failed to compute homography");

      const data = await res.json();
      setCourtPointsDone(true);
    } catch (err) {
      console.error("Error computing homography:", err);
    }
  };

  const exportCourtPoints = async (points: any[]) => {
    console.log("currentUser:", currentUser);
    // Check if user is logged in and clip is selected
    if (!selectedClip || !currentUser) {
      // Change to toast notification
      alert("Please ensure you are logged in and a clip is selected.");
      return;
    }

    try {
      // Send only actual coordinates, not display coordinates
      const actualPoints = points.map(p => ({
        x: p.x,
        y: p.y,
        description: p.description
      }));

      // Create payload for json
      const payload = {
        fileId: selectedClip.id,
        userId: currentUser.user_id,
        points: actualPoints
      };

      console.log("Exporting points:", actualPoints);

      // Send request to backend
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/export-court-points`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      // Check if response is ok
      if (!response.ok) {
        // Get error text
        // Use toast notification
        const errorText = await response.text();
        console.error("Server error:", response.status, errorText);
        alert(`Server error ${response.status}: ${errorText}`);
        return;
      }

      console.log("Court points exported successfully!");
      // Automatically compute homography after points are saved
      await handleHomography();
    } catch (err) {
      // Error Message
      // Use toast notifications
      console.error("Export failed:", err);
      alert("Failed to export CSV. Check server logs.");
    }
  };

  const selectedModelMeta = MODELS.find((m) => m.value === selectedModel);

  return (
    <div className="main-content">
      {/* Page heading */}
      <div className="mb-8">
        <h1 className="h2 text-dark-200">Analyse</h1>
        <p className="body-2 text-light-100 mt-1">
          Select a clip and configure analysis settings to begin player tracking
        </p>
      </div>

      {/* Step progress */}
      <div className="flex items-center mb-8 px-1">
        <StepBadge number={1} label="Select Clip" state={step1Complete ? "complete" : "active"} />
        <StepDivider active={step1Complete} />
        <StepBadge number={2} label="Court Points" state={!step1Complete ? "locked" : step2Complete ? "complete" : "active"} />
        <StepDivider active={step2Complete} />
        <StepBadge number={3} label="Select Model" state={!step2Complete ? "locked" : step3Complete ? "complete" : "active"} />
        <StepDivider active={step3Complete} />
        <StepBadge number={4} label="Run" state={!step3Complete ? "locked" : "active"} />
      </div>

      <div className="flex flex-col gap-6 w-full max-w-6xl mx-auto">

        {/* ── STEP 1: Select clip ─────────────────────────────────────────── */}
        <Card className="shadow-drop-1 border-light-300">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className={cn("w-4 h-4", step1Complete ? "text-emerald-500" : "text-brand")} />
                <CardTitle className="h4 text-dark-200">Step 1 — Select a Clip</CardTitle>
                {step1Complete && (
                  <Badge className="bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-50">
                    Complete
                  </Badge>
                )}
              </div>
              {step1Complete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setSelectedClip(null); setCourtPointsDone(false); setSelectedModel(""); }}
                  className="text-light-100 hover:text-dark-200 gap-1.5 h-8"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </Button>
              )}
            </div>
          </CardHeader>

          <Separator />

          <CardContent className="pt-4">
            {/* Selected clip pill */}
            {selectedClip && (
              <div className="flex items-center gap-3 bg-brand/5 border border-brand/20 rounded-xl px-4 py-3 mb-4">
                <Film className="w-4 h-4 text-brand shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="subtitle-2 text-dark-200 truncate">{selectedClip.title || selectedClip.original_name}</p>
                  <p className="caption text-light-100">
                    {selectedClip.footage_date ? new Date(selectedClip.footage_date).toLocaleDateString() : "No Date"} ·
                    {selectedClip.duration ? `${Math.floor(selectedClip.duration / 60)}:${(selectedClip.duration % 60).toString().padStart(2, '0')}` : "00:00"} ·
                    {selectedClip.size ? `${(selectedClip.size / (1024 * 1024)).toFixed(2)} MB` : "Unknown Size"}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setSelectedClip(null); setCourtPointsDone(false); setSelectedModel(""); }}
                  className="h-7 w-7 p-0 text-light-200 hover:text-dark-200"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}

            {/* Clip grid */}
            {loading ? (
              <div className="text-light-100 py-10 text-center">Loading your clips...</div>
            ) : files.length === 0 ? (
              <div className="text-light-100 py-10 text-center">No clips found. Upload some footage first.</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {files.map((file: any) => (
                  <ClipCard
                    key={file.id}
                    id={file.id.toString()}
                    title={file.title || file.original_name}
                    date={file.footage_date ? new Date(file.footage_date).toLocaleDateString() : "No Date"}
                    duration={file.duration ? `${Math.floor(file.duration / 60)}:${(file.duration % 60).toString().padStart(2, '0')}` : "00:00"}
                    selected={selectedClip?.id === file.id}
                    onClick={() => handleSelectClip(file)}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── STEP 2: Court points ────────────────────────────────────────── */}
        <Card
          className={cn(
            "shadow-drop-1 border-light-300 transition-opacity duration-300",
            !step1Complete && "opacity-40 pointer-events-none select-none"
          )}
        >
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className={cn("w-4 h-4", step2Complete ? "text-emerald-500" : "text-brand")} />
                <CardTitle className="h4 text-dark-200">Step 2 — Select Court Points</CardTitle>
                {step2Complete && (
                  <Badge className="bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-50">
                    Complete
                  </Badge>
                )}
              </div>
              {step2Complete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setCourtPointsDone(false); setSelectedModel(""); }}
                  className="text-light-100 hover:text-dark-200 gap-1.5 h-8"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </Button>
              )}
            </div>
          </CardHeader>

          <Separator />

          <CardContent className="pt-4">
            {step2Complete ? (
              <div className="flex items-center gap-2 text-emerald-600 body-2">
                <CheckCircle2 className="w-4 h-4" />
                10 court points confirmed — homography matrix ready
              </div>
            ) : (
              <Annotate
                fileId={selectedClip?.id}
                onConfirm={exportCourtPoints}
              />
            )}
          </CardContent>
        </Card>

        {/* ── STEP 3: Model selection ─────────────────────────────────────── */}
        <Card
          className={cn(
            "shadow-drop-1 border-light-300 transition-opacity duration-300",
            !step2Complete && "opacity-40 pointer-events-none select-none"
          )}
        >
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className={cn("w-4 h-4", step3Complete ? "text-emerald-500" : "text-brand")} />
                <CardTitle className="h4 text-dark-200">Step 3 — Select Detection Model</CardTitle>
                {step3Complete && (
                  <Badge className="bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-50">
                    Complete
                  </Badge>
                )}
              </div>
              {step3Complete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedModel("")}
                  className="text-light-100 hover:text-dark-200 gap-1.5 h-8"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </Button>
              )}
            </div>
          </CardHeader>

          <Separator />

          <CardContent className="pt-4">
            <p className="caption text-light-200 mb-3">
              Choose the YOLO model to use for player detection
            </p>
            <Select value={selectedModel} onValueChange={setSelectedModel}>
              <SelectTrigger className="max-w-sm h-[52px] rounded-xl border-light-300 shadow-drop-1 text-dark-200 focus:ring-brand">
                <SelectValue placeholder="Select a model..." />
              </SelectTrigger>
              <SelectContent className="sort-select-content rounded-xl">
                {MODELS.map((m) => (
                  <SelectItem key={m.value} value={m.value} className="shad-select-item py-3">
                    <span className="font-semibold">{m.label}</span>
                    <span className="text-light-200 ml-2">— {m.description}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* ── STEP 4: Summary + Run ───────────────────────────────────────── */}
        <Card
          className={cn(
            "shadow-drop-1 border-light-300 transition-opacity duration-300",
            !step3Complete && "opacity-40 pointer-events-none select-none"
          )}
        >
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Play className="w-4 h-4 text-brand" />
              <CardTitle className="h4 text-dark-200">Step 4 — Review & Run</CardTitle>
            </div>
          </CardHeader>

          <Separator />

          <CardContent className="pt-4">
            {/* Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                {
                  label: "Clip",
                  value: (selectedClip?.title || selectedClip?.original_name) ?? "—",
                  sub: selectedClip ? `${selectedClip.duration ? `${Math.floor(selectedClip.duration / 60)}:${(selectedClip.duration % 60).toString().padStart(2, '0')}` : "00:00"} · ${(selectedClip.size / (1024 * 1024)).toFixed(2)} MB` : "",
                },
                {
                  label: "Court Points",
                  value: step2Complete ? "10 points confirmed" : "—",
                  sub: step2Complete ? "Homography matrix ready" : "",
                },
                {
                  label: "Model",
                  value: selectedModelMeta?.label ?? "—",
                  sub: selectedModelMeta?.description ?? "",
                },
              ].map(({ label, value, sub }) => (
                <div
                  key={label}
                  className="rounded-xl border border-light-300 bg-light-400/30 px-4 py-3"
                >
                  <p className="caption text-light-200 uppercase tracking-wide mb-1">{label}</p>
                  <p className="subtitle-2 text-dark-200 truncate">{value}</p>
                  {sub && <p className="caption text-light-100 mt-0.5">{sub}</p>}
                </div>
              ))}
            </div>

            {/* Run */}
            <div className="flex justify-end">
              <Button
                onClick={handleRun}
                disabled={isRunning || !step3Complete}
                className="shad-submit-btn h-[46px] px-8 gap-2"
              >
                <Play className="w-4 h-4" />
                {isRunning ? "Starting analysis..." : "Run Analysis"}
              </Button>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
};

export default AnalysePage;