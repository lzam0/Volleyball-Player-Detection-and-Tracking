"use client";

import React, { useState } from "react";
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

// ── Placeholder data — replace with real API data ────────────────────────────
const MOCK_CLIPS = [
  { id: "1", title: "Match Day — First Half", date: "01/03/2026", duration: "45:00", size: "1.2 GB" },
  { id: "2", title: "Training Session A", date: "28/02/2026", duration: "22:14", size: "640 MB" },
  { id: "3", title: "Cup Quarter Final", date: "25/02/2026", duration: "90:00", size: "2.1 GB" },
  { id: "4", title: "Friendly — Away", date: "20/02/2026", duration: "88:32", size: "1.9 GB" },
  { id: "5", title: "Training Session B", date: "18/02/2026", duration: "31:05", size: "800 MB" },
  { id: "6", title: "League Match Day 12", date: "15/02/2026", duration: "90:00", size: "2.0 GB" },
];

const MODELS = [
  { value: "yolov8n", label: "YOLOv8 Nano", description: "Fast, lower accuracy" },
  { value: "yolov8s", label: "YOLOv8 Small", description: "Balanced" },
  { value: "yolov8m", label: "YOLOv8 Medium", description: "Higher accuracy" },
  { value: "yolov8l", label: "YOLOv8 Large", description: "Best accuracy, slower" },
];

// ── Step progress indicator ──────────────────────────────────────────────────
const StepBadge = ({
  number,
  label,
  state,
}: {
  number: number;
  label: string;
  state: "complete" | "active" | "locked";
}) => (
  <div className="flex items-center gap-2">
    <div
      className={cn(
        "flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-all duration-300",
        state === "complete" && "bg-emerald-500 text-white",
        state === "active" && "bg-brand text-white ring-4 ring-brand/20",
        state === "locked" && "bg-light-300 text-light-200"
      )}
    >
      {state === "complete" ? <CheckCircle2 className="w-4 h-4" /> : number}
    </div>
    <span
      className={cn(
        "text-sm font-medium hidden sm:block",
        state === "complete" && "text-emerald-600",
        state === "active" && "text-dark-200",
        state === "locked" && "text-light-200"
      )}
    >
      {label}
    </span>
  </div>
);

const StepDivider = ({ active }: { active: boolean }) => (
  <div
    className={cn(
      "flex-1 h-px mx-2 transition-all duration-500",
      active ? "bg-emerald-400" : "bg-light-300"
    )}
  />
);

// ── Clip thumbnail card ──────────────────────────────────────────────────────
const ClipCard = ({
  clip,
  selected,
  onClick,
}: {
  clip: (typeof MOCK_CLIPS)[0];
  selected: boolean;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={cn(
      "group text-left rounded-xl border bg-white overflow-hidden transition-all duration-200 hover:shadow-drop-2 w-full",
      selected
        ? "border-brand ring-2 ring-brand/30 shadow-drop-2"
        : "border-light-300 hover:border-brand/50"
    )}
  >
    <div className="w-full h-24 bg-zinc-950 flex items-center justify-center relative">
      <Film
        className={cn(
          "w-7 h-7 transition-colors",
          selected ? "text-brand" : "text-zinc-600 group-hover:text-brand/70"
        )}
      />
      <div className="absolute bottom-2 right-2 text-[10px] font-mono text-zinc-400 bg-zinc-900/80 px-1.5 py-0.5 rounded">
        {clip.duration}
      </div>
      {selected && (
        <div className="absolute top-2 right-2">
          <CheckCircle2 className="w-5 h-5 text-brand drop-shadow" />
        </div>
      )}
    </div>
    <div className="p-2.5">
      <p className="text-dark-200 text-xs font-semibold line-clamp-1 mb-0.5">
        {clip.title}
      </p>
      <p className="text-light-200 text-[11px]">{clip.date}</p>
    </div>
  </button>
);

// ── Main page ────────────────────────────────────────────────────────────────
const AnalysePage = () => {
  const [selectedClip, setSelectedClip] = useState<(typeof MOCK_CLIPS)[0] | null>(null);
  const [courtPointsDone, setCourtPointsDone] = useState(false);
  const [selectedModel, setSelectedModel] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  const step1Complete = !!selectedClip;
  const step2Complete = courtPointsDone;
  const step3Complete = !!selectedModel;

  const handleSelectClip = (clip: (typeof MOCK_CLIPS)[0]) => {
    setSelectedClip(clip);
    setCourtPointsDone(false);
    setSelectedModel("");
  };

  const handleRun = async () => {
    setIsRunning(true);
    // TODO: wire up to your backend
    await new Promise((r) => setTimeout(r, 2000));
    setIsRunning(false);
    alert("Analysis started!");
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

      <div className="flex flex-col gap-5 max-w-5xl">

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
                  <p className="subtitle-2 text-dark-200 truncate">{selectedClip.title}</p>
                  <p className="caption text-light-100">
                    {selectedClip.date} · {selectedClip.duration} · {selectedClip.size}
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {MOCK_CLIPS.map((clip) => (
                <ClipCard
                  key={clip.id}
                  clip={clip}
                  selected={selectedClip?.id === clip.id}
                  onClick={() => handleSelectClip(clip)}
                />
              ))}
            </div>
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
              <div className="flex flex-col gap-4">
                {/* ↓ Replace placeholder with: <CourtPointPicker onComplete={() => setCourtPointsDone(true)} /> */}
                <div className="w-full h-64 rounded-xl border-2 border-dashed border-light-300 bg-light-400/30 flex items-center justify-center text-light-200 body-2">
                  [ CourtPointPicker component goes here ]
                </div>
                <div className="flex justify-end">
                  <Button
                    onClick={() => setCourtPointsDone(true)}
                    className="shad-submit-btn px-6 h-[46px]"
                  >
                    Confirm 10 Points
                  </Button>
                </div>
              </div>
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
                  value: selectedClip?.title ?? "—",
                  sub: selectedClip ? `${selectedClip.duration} · ${selectedClip.size}` : "",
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