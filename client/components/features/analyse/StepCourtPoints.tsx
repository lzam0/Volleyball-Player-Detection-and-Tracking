import React from "react";
import { MapPin, CheckCircle2, Edit2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Annotate from "../Annotate";

interface StepCourtPointsProps {
    selectedClip: any;
    step1Complete: boolean;
    step2Complete: boolean;
    courtPointsLoading: boolean;
    setCourtPointsDone: (done: boolean) => void;
    setSelectedModel: (model: string) => void;
    exportCourtPoints: (points: any[]) => void;
}

const StepCourtPoints = ({
    selectedClip,
    step1Complete,
    step2Complete,
    courtPointsLoading,
    setCourtPointsDone,
    setSelectedModel,
    exportCourtPoints,
}: StepCourtPointsProps) => {
    return (
        <Card
            className={cn(
                "shadow-drop-1 border-light-300 transition-opacity duration-300",
                !step1Complete && "opacity-40 pointer-events-none select-none"
            )}
        >
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <MapPin
                            className={cn(
                                "w-4 h-4",
                                step2Complete ? "text-emerald-500" : "text-brand"
                            )}
                        />
                        <CardTitle className="h4 text-dark-200">
                            Step 2 — Select Court Points
                        </CardTitle>
                        {step2Complete && (
                            <Badge className="bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-50">
                                Complete
                            </Badge>
                        )}
                    </div>
                    {step2Complete && !courtPointsLoading && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setCourtPointsDone(false);
                                setSelectedModel("");
                            }}
                            className="text-light-100 hover:text-dark-200 gap-1.5 h-8"
                        >
                            <Edit2 className="w-3 h-3" /> Edit
                        </Button>
                    )}
                </div>
            </CardHeader>

            <Separator />

            <CardContent className="pt-4">
                {/* Checking for existing points */}
                {courtPointsLoading ? (
                    <div className="flex items-center gap-2 text-light-100 body-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Checking for saved court points...
                    </div>
                ) : step2Complete ? (
                    <div className="flex items-center gap-2 text-emerald-600 body-2">
                        <CheckCircle2 className="w-4 h-4" />
                        10 court points confirmed — homography matrix ready
                    </div>
                ) : (
                    <Annotate fileId={selectedClip?.file_id} onConfirm={exportCourtPoints} />
                )}
            </CardContent>
        </Card>
    );
};

export default StepCourtPoints;