"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
    ChevronUp,
    ChevronDown,
    X,
    Activity,
    Clock,
    Zap,
    Film,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AnalysisProgress {
    stage: string;
    message: string;
    current_frame?: number;
    total_frames?: number;
    percent?: number;
    elapsed?: number;
    eta?: number;
    processing_fps?: number;
    players_detected?: number;
    // terminal stages
    output_video?: string;
    status?: string;
}

interface AnalysisProgressWidgetProps {
    /** file ID being analyzed */
    fileId?: string;
    /** SSE endpoint — e.g. /api/analysis/progress */
    eventSourceUrl?: string;
    /** Called when the user confirms cancellation */
    onCancel?: () => void;
    /** Called when analysis completes successfully */
    onComplete?: (result: AnalysisProgress) => void;
    /** Called when the user dismisses the widget after analysis finishes/fails */
    onDismiss?: () => void;
}

// ─── Stage metadata ───────────────────────────────────────────────────────────

const STAGE_LABELS: Record<string, string> = {
    init: "Initialising",
    court: "Court setup",
    tracker: "Loading tracker",
    video_init: "Reading video",
    processing: "Processing frames",
    video_complete: "Finalising",
    complete: "Complete",
    warning: "Warning",
    error: "Error",
};

const ORDERED_STAGES = [
    "init",
    "court",
    "tracker",
    "video_init",
    "processing",
    "video_complete",
    "complete",
];

function stageIndex(stage: string) {
    const idx = ORDERED_STAGES.indexOf(stage);
    return idx === -1 ? 0 : idx;
}

// ─── Utility ──────────────────────────────────────────────────────────────────

function formatTime(seconds?: number) {
    if (seconds == null || isNaN(seconds)) return "—";
    if (seconds < 60) return `${Math.round(seconds)}s`;
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m}m ${s}s`;
}

// ─── Widget ───────────────────────────────────────────────────────────────────

export default function AnalysisProgressWidget({
    fileId,
    eventSourceUrl,
    onCancel,
    onComplete,
    onDismiss,
}: AnalysisProgressWidgetProps) {
    const { user, loading: authStatusLoading } = useAuth();
    const session = user;

    const [isCollapsed, setIsCollapsed] = useState(false);
    const [progress, setProgress] = useState<AnalysisProgress | null>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);
    const esRef = useRef<EventSource | null>(null);

    // ── SSE connection ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!eventSourceUrl || !session || isDismissed) return;

        setIsVisible(true);

        const es = new EventSource(eventSourceUrl);
        esRef.current = es;

        es.addEventListener("progress", (e) => {
            try {
                const data: AnalysisProgress = JSON.parse(e.data);
                setProgress(data);

                if (data.stage === "complete" || data.stage === "video_complete") {
                    onComplete?.(data);
                    es.close();
                }
            } catch {
                // non-JSON line — ignore
            }
        });

        es.addEventListener("error", () => {
            setProgress((prev) =>
                prev ? { ...prev, stage: "error", message: "Connection lost" } : null
            );
            es.close();
        });

        es.addEventListener("complete", (e) => {
            try {
                const data = JSON.parse(e.data);
                setProgress((prev) => ({ ...prev, ...data, stage: "complete" }));
                onComplete?.(data);
            } catch { }
            es.close();
        });

        return () => {
            es.close();
        };
    }, [eventSourceUrl, session, isDismissed]);

    // ── Cancel handler ──────────────────────────────────────────────────────────
    const handleCancel = useCallback(async () => {
        esRef.current?.close();
        try {
            await fetch(`${process.env.NEXT_PUBLIC_API_URL}/analyse/cancel`, { 
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fileId })
            });
        } catch { }
        onCancel?.();
        setIsVisible(false);
        setIsDismissed(true);
    }, [onCancel, fileId]);

    // ── Auth / visibility gate ──────────────────────────────────────────────────
    if (authStatusLoading || !session) return null;
    if (!isVisible || !progress) return null;

    // ── Derived state ───────────────────────────────────────────────────────────
    const percent = progress.percent ?? 0;
    const isComplete = progress.stage === "complete";
    const isError = progress.stage === "error";
    const isProcessing = progress.stage === "processing";
    const currentStageIdx = stageIndex(progress.stage);
    const stageLabel = STAGE_LABELS[progress.stage] ?? progress.stage;

    return (
        <div
            className={cn(
                "fixed bottom-5 right-5 z-50 w-[340px] rounded-2xl bg-white shadow-[0_8px_32px_rgba(0,0,0,0.12)] border border-light-300 overflow-hidden transition-all duration-300 ease-in-out",
                isCollapsed ? "h-[56px]" : "h-auto"
            )}
            style={{ fontFamily: "inherit" }}
        >
            {/* ── Header bar ────────────────────────────────────────────────────── */}
            <div
                className="flex items-center justify-between px-4 h-[56px] cursor-pointer select-none bg-white border-b border-light-300"
                onClick={() => setIsCollapsed((c) => !c)}
            >
                <div className="flex items-center gap-2.5">
                    {/* Pulsing status dot */}
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                        {!isComplete && !isError && (
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                        )}
                        <span
                            className={cn(
                                "relative inline-flex rounded-full h-2.5 w-2.5",
                                isComplete
                                    ? "bg-green-500"
                                    : isError
                                        ? "bg-red-500"
                                        : "bg-blue-500"
                            )}
                        />
                    </span>

                    <span className="subtitle-2 text-light-100">
                        {isComplete
                            ? "Analysis complete"
                            : isError
                                ? "Analysis failed"
                                : "Analysing video…"}
                    </span>

                    {!isCollapsed && !isComplete && !isError && (
                        <Badge
                            variant="secondary"
                            className="text-[10px] px-1.5 py-0 h-4 bg-blue-50 text-blue-600 border-0 font-medium"
                        >
                            {Math.round(percent)}%
                        </Badge>
                    )}
                </div>

                <div className="flex items-center gap-1">
                    <button
                        className="flex-center h-7 w-7 rounded-full text-light-200 hover:bg-light-400 transition-colors"
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsCollapsed((c) => !c);
                        }}
                    >
                        {isCollapsed ? (
                            <ChevronUp className="h-4 w-4" />
                        ) : (
                            <ChevronDown className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </div>

            {/* ── Expanded body ─────────────────────────────────────────────────── */}
            {!isCollapsed && (
                <div className="px-4 pt-4 pb-3 flex flex-col gap-4">

                    {/* Progress bar */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <span className="caption text-light-200">{stageLabel}</span>
                            <span className="caption text-light-200 font-medium tabular-nums">
                                {progress.current_frame != null && progress.total_frames != null
                                    ? `${progress.current_frame.toLocaleString()} / ${progress.total_frames.toLocaleString()} frames`
                                    : isComplete
                                        ? "Done"
                                        : "—"}
                            </span>
                        </div>
                        <Progress
                            value={isComplete ? 100 : percent}
                            className="h-2 bg-blue-50"
                            // override indicator colour via CSS variable trick
                            style={
                                {
                                    "--progress-indicator": isComplete
                                        ? "rgb(34 197 94)"
                                        : isError
                                            ? "rgb(239 68 68)"
                                            : "rgb(59 130 246)",
                                } as React.CSSProperties
                            }
                        />
                    </div>

                    {/* Stage pipeline dots */}
                    <div className="flex items-center gap-0 w-full px-0.5">
                        {ORDERED_STAGES.slice(0, -1).map((s, i) => {
                            const done = i < currentStageIdx;
                            const active = i === currentStageIdx;
                            return (
                                <div key={s} className="flex items-center flex-1 min-w-0">
                                    <div
                                        className={cn(
                                            "h-2 w-2 shrink-0 rounded-full transition-all duration-300",
                                            done
                                                ? "bg-blue-500"
                                                : active
                                                    ? "bg-blue-400 ring-2 ring-blue-200"
                                                    : "bg-light-300"
                                        )}
                                    />
                                    {i < ORDERED_STAGES.length - 2 && (
                                        <div
                                            className={cn(
                                                "flex-1 h-px transition-all duration-500",
                                                done ? "bg-blue-400" : "bg-light-300"
                                            )}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Stats grid */}
                    {isProcessing && (
                        <div className="grid grid-cols-3 gap-2">
                            <StatTile
                                icon={<Clock className="h-3 w-3" />}
                                label="Elapsed"
                                value={formatTime(progress.elapsed)}
                            />
                            <StatTile
                                icon={<Zap className="h-3 w-3" />}
                                label="ETA"
                                value={formatTime(progress.eta)}
                            />
                            <StatTile
                                icon={<Activity className="h-3 w-3" />}
                                label="fps"
                                value={
                                    progress.processing_fps != null
                                        ? `${progress.processing_fps}`
                                        : "—"
                                }
                            />
                        </div>
                    )}

                    {/* Latest message */}
                    <p className="body-2 text-light-200 leading-snug line-clamp-2 min-h-[18px]">
                        {progress.message}
                    </p>

                    {/* Complete state */}
                    {isComplete && (
                        <div className="flex items-center gap-2 rounded-xl bg-green-50 border border-green-200 px-3 py-2.5">
                            <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                            <span className="caption text-green-700 font-medium">
                                Output video ready
                            </span>
                        </div>
                    )}

                    {/* Error state */}
                    {isError && (
                        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5">
                            <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                            <span className="caption text-red-700">{progress.message}</span>
                        </div>
                    )}

                    {/* Footer actions */}
                    <div className="flex items-center justify-between pt-0.5 border-t border-light-300">
                        {isComplete || isError ? (
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 text-light-200 hover:text-light-100 hover:bg-light-400 rounded-full px-3 caption"
                                onClick={() => {
                                    setIsVisible(false);
                                    onDismiss?.();
                                }}
                            >
                                Dismiss
                            </Button>
                        ) : (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-8 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full px-3 caption gap-1.5"
                                    >
                                        <X className="h-3 w-3" />
                                        Cancel analysis
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="shad-alert-dialog">
                                    <AlertDialogHeader>
                                        <AlertDialogTitle className="h3 text-light-100">
                                            Cancel analysis?
                                        </AlertDialogTitle>
                                        <AlertDialogDescription className="body-2 text-light-200">
                                            The video is still being processed. Cancelling now will
                                            stop the pipeline and any partial output will be lost.
                                            This cannot be undone.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="flex gap-3 sm:gap-3">
                                        <AlertDialogCancel className="modal-cancel-button flex-1">
                                            Keep going
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleCancel}
                                            className="modal-submit-button flex-1 bg-red-500 hover:bg-red-600 text-white"
                                        >
                                            Yes, cancel
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}

                        {/* Percent badge on the right when processing */}
                        {!isComplete && !isError && (
                            <span className="caption text-light-200 tabular-nums">
                                {Math.round(percent)}% complete
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* Thin progress stripe when collapsed */}
            {isCollapsed && !isComplete && !isError && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-50">
                    <div
                        className="h-full bg-blue-500 transition-all duration-500"
                        style={{ width: `${percent}%` }}
                    />
                </div>
            )}
        </div>
    );
}

// ─── StatTile ─────────────────────────────────────────────────────────────────

function StatTile({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="flex flex-col gap-1 rounded-xl bg-light-400/60 border border-light-300 px-2.5 py-2">
            <div className="flex items-center gap-1 text-light-200">
                {icon}
                <span className="overline uppercase tracking-wide">{label}</span>
            </div>
            <span className="subtitle-2 text-light-100 tabular-nums">{value}</span>
        </div>
    );
}