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

import StepBadge from "./StepBadge";
import StepDivider from "./StepDivider";

// Main Content
const Analyse = () => {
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
    </div>

    )
}

export default Analyse
