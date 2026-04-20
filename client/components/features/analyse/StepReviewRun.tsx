import React from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MODEL_FAMILIES } from "@/constants/models";

interface StepReviewRunProps {
    selectedClip: any;
    selectedModel: string;
    inputResolution: number;
    step2Complete: boolean;
    step3Complete: boolean;
    isRunning: boolean;
    onRun: () => void;
}

const StepReviewRun = ({
    selectedClip,
    selectedModel,
    inputResolution,
    step2Complete,
    step3Complete,
    isRunning,
    onRun,
}: StepReviewRunProps) => {
    const selectedModelMeta = MODEL_FAMILIES
        .flatMap((f) => f.sizes)
        .find((s) => s.value === selectedModel);

    return (
        <Card
            className={cn(
                "shadow-drop-1 border-light-300 transition-opacity duration-300",
                !step3Complete && "opacity-40 pointer-events-none select-none"
            )}
        >
            <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                    <Play className="w-4 h-4 text-brand" />
                    <CardTitle className="h4 text-dark-200">
                        Step 4 — Review & Run
                    </CardTitle>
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
                            sub: selectedClip
                                ? `${selectedClip.duration
                                    ? `${Math.floor(selectedClip.duration / 60)}:${(
                                        selectedClip.duration % 60
                                    )
                                        .toString()
                                        .padStart(2, "0")}`
                                    : "00:00"
                                } · ${(selectedClip.size / (1024 * 1024)).toFixed(2)} MB`
                                : "",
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
                        {
                            label: "Input Resolution",
                            value: `${inputResolution}px`,
                            sub: inputResolution === 480 ? "Fastest" : inputResolution === 1280 ? "Most accurate" : "Balanced",
                        },
                    ].map(({ label, value, sub }) => (
                        <div
                            key={label}
                            className="rounded-xl border border-light-300 bg-light-400/30 px-4 py-3"
                        >
                            <p className="caption text-light-200 uppercase tracking-wide mb-1">
                                {label}
                            </p>
                            <p className="subtitle-2 text-dark-200 truncate">{value}</p>
                            {sub && <p className="caption text-light-100 mt-0.5">{sub}</p>}
                        </div>
                    ))}
                </div>

                {/* Run */}
                <div className="flex justify-end">
                    <Button
                        onClick={onRun}
                        disabled={isRunning || !step3Complete}
                        className="shad-submit-btn h-[46px] px-8 gap-2"
                    >
                        <Play className="w-4 h-4" />
                        {isRunning ? "Starting analysis..." : "Run Analysis"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

export default StepReviewRun;
