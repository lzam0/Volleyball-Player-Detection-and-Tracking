import React, { useState } from "react";
import { Cpu, Edit2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { MODEL_FAMILIES } from "@/constants/models";

const RESOLUTION_OPTIONS = [
    { value: 480, label: "480", description: "Fastest — lower accuracy" },
    { value: 640, label: "640", description: "Balanced — recommended" },
    { value: 1280, label: "1280", description: "Most accurate — slower" },
];

interface StepModelSelectionProps {
    selectedModel: string;
    setSelectedModel: (model: string) => void;
    inputResolution: number;
    setInputResolution: (resolution: number) => void;
    poseEnabled: boolean;
    setPoseEnabled: (enabled: boolean) => void;
    step2Complete: boolean;
    step3Complete: boolean;
}

const StepModelSelection = ({
    selectedModel,
    setSelectedModel,
    inputResolution,
    setInputResolution,
    poseEnabled,
    setPoseEnabled,
    step2Complete,
    step3Complete,
}: StepModelSelectionProps) => {
    const [selectedFamily, setSelectedFamily] = useState("");

    const availableSizes =
        MODEL_FAMILIES.find((f) => f.value === selectedFamily)?.sizes ?? [];

    const handleFamilyChange = (family: string) => {
        setSelectedFamily(family);
        setSelectedModel("");
    };

    const handleEdit = () => {
        setSelectedFamily("");
        setSelectedModel("");
        setPoseEnabled(false);
    };

    return (
        <Card
            className={cn(
                "shadow-drop-1 border-light-300 transition-opacity duration-300",
                !step2Complete && "opacity-40 pointer-events-none select-none"
            )}
        >
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Cpu
                            className={cn(
                                "w-4 h-4",
                                step3Complete ? "text-emerald-500" : "text-brand"
                            )}
                        />
                        <CardTitle className="h4 text-dark-200">
                            Step 3 — Select Detection Model / Input Resolution Size
                        </CardTitle>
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
                            onClick={handleEdit}
                            className="text-light-100 hover:text-dark-200 gap-1.5 h-8"
                        >
                            <Edit2 className="w-3 h-3" /> Edit
                        </Button>
                    )}
                </div>
            </CardHeader>

            <Separator />

            <CardContent className="pt-4">
                <div className="flex flex-col sm:flex-row gap-6">
                    {/* YOLO family selector */}
                    <div className="flex-1">
                        <p className="caption text-light-200 mb-3">
                            Select YOLO Model
                        </p>
                        <Select value={selectedFamily} onValueChange={handleFamilyChange}>
                            <SelectTrigger className="max-w-sm h-[52px] rounded-xl border-light-300 shadow-drop-1 text-dark-200 focus:ring-brand">
                                <SelectValue placeholder="Select model..." />
                            </SelectTrigger>
                            <SelectContent className="sort-select-content rounded-xl">
                                {MODEL_FAMILIES.map((f) => (
                                    <SelectItem
                                        key={f.value}
                                        value={f.value}
                                        className="shad-select-item py-3"
                                    >
                                        <span className="font-semibold">{f.label}</span>
                                        <span className="text-light-200 ml-2">— {f.description}</span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Model size selector */}
                    <div className="flex-1">
                        <p className="caption text-light-200 mb-3">
                            Size of Model
                        </p>
                        <Select
                            value={selectedModel}
                            onValueChange={setSelectedModel}
                            disabled={!selectedFamily}
                        >
                            <SelectTrigger className="max-w-sm h-[52px] rounded-xl border-light-300 shadow-drop-1 text-dark-200 focus:ring-brand disabled:opacity-50">
                                <SelectValue placeholder={selectedFamily ? "Select size..." : "Select model first"} />
                            </SelectTrigger>
                            <SelectContent className="sort-select-content rounded-xl">
                                {availableSizes.map((s) => (
                                    <SelectItem
                                        key={s.value}
                                        value={s.value}
                                        className="shad-select-item py-3"
                                    >
                                        <span className="font-semibold">{s.label}</span>
                                        <span className="text-light-200 ml-2">— {s.description}</span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Resolution selector */}
                    <div className="flex-1">
                        <p className="caption text-light-200 mb-3">
                            Input Resolution — higher values improve accuracy at the cost of speed
                        </p>
                        <Select
                            value={String(inputResolution)}
                            onValueChange={(val) => setInputResolution(Number(val))}
                        >
                            <SelectTrigger className="max-w-sm h-[52px] rounded-xl border-light-300 shadow-drop-1 text-dark-200 focus:ring-brand">
                                <SelectValue placeholder="Select resolution..." />
                            </SelectTrigger>
                            <SelectContent className="sort-select-content rounded-xl">
                                {RESOLUTION_OPTIONS.map((r) => (
                                    <SelectItem
                                        key={r.value}
                                        value={String(r.value)}
                                        className="shad-select-item py-3"
                                    >
                                        <span className="font-semibold">{r.label}px</span>
                                        <span className="text-light-200 ml-2">— {r.description}</span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Pose estimation section */}
                <div className="mt-6 pt-5 border-t border-light-300">
                    <div className="flex items-center gap-3">
                        <Switch
                            id="pose-toggle"
                            checked={poseEnabled}
                            onCheckedChange={setPoseEnabled}
                        />
                        <Label htmlFor="pose-toggle" className="caption text-light-200 cursor-pointer">
                            Enable Pose Estimation
                            {poseEnabled && selectedModel && (
                                <span className="ml-2 text-brand font-medium">
                                    — using {selectedFamily}-pose
                                </span>
                            )}
                        </Label>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default StepModelSelection;
