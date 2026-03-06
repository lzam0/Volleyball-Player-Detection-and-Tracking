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

import StepBadge from "@/components/shared/StepBadge";
import StepDivider from "@/components/shared/StepDivider";

const MOCK_CLIPS = [
  { id: "1", title: "Match Day — First Half", date: "01/03/2026", duration: "45:00", size: "1.2 GB" },
  { id: "2", title: "Training Session A", date: "28/02/2026", duration: "22:14", size: "640 MB" },
  { id: "3", title: "Cup Quarter Final", date: "25/02/2026", duration: "90:00", size: "2.1 GB" },
  { id: "4", title: "Friendly — Away", date: "20/02/2026", duration: "88:32", size: "1.9 GB" },
  { id: "5", title: "Training Session B", date: "18/02/2026", duration: "31:05", size: "800 MB" },
  { id: "6", title: "League Match Day 12", date: "15/02/2026", duration: "90:00", size: "2.0 GB" },
];

// Main Content
const DevelopmentAnalyse = () => {
  const [selectedClip, setSelectedClip] = useState<(typeof MOCK_CLIPS)[0] | null>(null);
  const [courtPointsDone, setCourtPointsDone] = useState(false);
  const [selectedModel, setSelectedModel] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  const step1Complete = !!selectedClip;
  const step2Complete = courtPointsDone;
  const step3Complete = !!selectedModel;

  return (
    <div className="main-content">
      {/* Page heading */}
      <div className="mb-8">
        <h1 className="h2 text-dark-200">Analyse</h1>
        <p className="body-2 text-light-100 mt-1">
          Select a clip and configure analysis settings to begin player tracking
        </p>
      </div>

      {/* Step Progress */}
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

        {/* Step 1 - Select Clip  */}
        <Card className="shadow-drop-1 border-light-300">
          <CardHeader>
            <CardTitle>Select Clip</CardTitle>
          </CardHeader>
        </Card>
      </div>
    </div>

  )
}

export default DevelopmentAnalyse
