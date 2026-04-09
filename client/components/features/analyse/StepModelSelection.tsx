import React from "react";
import { Cpu, Edit2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { MODELS } from "@/constants/models";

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
    step2Complete: boolean;
    step3Complete: boolean;
}

const StepModelSelection = ({
    selectedModel,
    setSelectedModel,
    inputResolution,
    setInputResolution,
    step2Complete,
    step3Complete,
}: StepModelSelectionProps) => {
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
                <div className="flex flex-col sm:flex-row gap-6">
                    {/* Model selector */}
                    <div className="flex-1">
                        <p className="caption text-light-200 mb-3">
                            Choose the YOLO model to use for player detection
                        </p>
                        <Select value={selectedModel} onValueChange={setSelectedModel}>
                            <SelectTrigger className="max-w-sm h-[52px] rounded-xl border-light-300 shadow-drop-1 text-dark-200 focus:ring-brand">
                                <SelectValue placeholder="Select a model..." />
                            </SelectTrigger>
                            <SelectContent className="sort-select-content rounded-xl">
                                {MODELS.map((m) => (
                                    <SelectItem
                                        key={m.value}
                                        value={m.value}
                                        className="shad-select-item py-3"
                                    >
                                        <span className="font-semibold">{m.label}</span>
                                        <span className="text-light-200 ml-2">— {m.description}</span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Resolution selector */}
                    <div className="flex-1">
                        <p className="caption text-light-200 mb-3">
                            Object detection input resolution — higher values improve accuracy at the cost of speed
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
            </CardContent>
        </Card>
    );
};

export default StepModelSelection;
