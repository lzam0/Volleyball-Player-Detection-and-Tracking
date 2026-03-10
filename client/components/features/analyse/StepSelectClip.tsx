import React from "react";
import { Film, Edit2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ClipCard from "../ClipCard";

interface StepSelectClipProps {
    selectedClip: any;
    setSelectedClip: (clip: any) => void;
    files: any[];
    loading: boolean;
    step1Complete: boolean;
    onResetSteps: () => void;
}

const StepSelectClip = ({
    selectedClip,
    setSelectedClip,
    files,
    loading,
    step1Complete,
    onResetSteps,
}: StepSelectClipProps) => {
    const handleSelectClip = (clip: any) => {
        setSelectedClip(clip);
        onResetSteps();
    };

    return (
        <Card className="shadow-drop-1 border-light-300">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Film
                            className={cn(
                                "w-4 h-4",
                                step1Complete ? "text-emerald-500" : "text-brand"
                            )}
                        />
                        <CardTitle className="h4 text-dark-200">
                            Step 1 — Select a Clip
                        </CardTitle>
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
                            onClick={() => {
                                setSelectedClip(null);
                                onResetSteps();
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
                {/* Selected clip pill */}
                {selectedClip && (
                    <div className="flex items-center gap-3 bg-brand/5 border border-brand/20 rounded-xl px-4 py-3 mb-4">
                        <Film className="w-4 h-4 text-brand shrink-0" />
                        <div className="flex-1 min-w-0">
                            <p className="subtitle-2 text-dark-200 truncate">
                                {selectedClip.title || selectedClip.original_name}
                            </p>
                            <p className="caption text-light-100">
                                {selectedClip.footage_date
                                    ? new Date(selectedClip.footage_date).toLocaleDateString()
                                    : "No Date"}{" "}
                                ·
                                {selectedClip.duration
                                    ? `${Math.floor(selectedClip.duration / 60)}:${(
                                        selectedClip.duration % 60
                                    )
                                        .toString()
                                        .padStart(2, "0")}`
                                    : "00:00"}{" "}
                                ·
                                {selectedClip.size
                                    ? `${(selectedClip.size / (1024 * 1024)).toFixed(2)} MB`
                                    : "Unknown Size"}
                            </p>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setSelectedClip(null);
                                onResetSteps();
                            }}
                            className="h-7 w-7 p-0 text-light-200 hover:text-dark-200"
                        >
                            <X className="w-4 h-4" />
                        </Button>
                    </div>
                )}

                {/* Clip grid */}
                {loading ? (
                    <div className="text-light-100 py-10 text-center">
                        Loading your clips...
                    </div>
                ) : files.length === 0 ? (
                    <div className="text-light-100 py-10 text-center">
                        No clips found. Upload some footage first.
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                        {files.map((file: any) => (
                            <ClipCard
                                key={file.id}
                                id={file.id.toString()}
                                title={file.title || file.original_name}
                                date={
                                    file.footage_date
                                        ? new Date(file.footage_date).toLocaleDateString()
                                        : "No Date"
                                }
                                duration={
                                    file.duration
                                        ? `${Math.floor(file.duration / 60)}:${(file.duration % 60)
                                            .toString()
                                            .padStart(2, "0")}`
                                        : "00:00"
                                }
                                selected={selectedClip?.id === file.id}
                                onClick={() => handleSelectClip(file)}
                            />
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default StepSelectClip;
