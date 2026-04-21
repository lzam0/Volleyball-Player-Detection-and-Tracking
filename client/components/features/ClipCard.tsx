"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import Thumbnail from "@/components/shared/Thumbnail";

export interface ClipCardProps {
    id: string;
    title: string;
    timestamp: string;
    duration: string;
    size?: string;
    model?: string;
    selected?: boolean;
    onClick?: () => void;
}

const ClipCard: React.FC<ClipCardProps> = ({
    title,
    timestamp,
    duration,
    model,
    selected = false,
    onClick,
}) => {
    return (
        <button
            onClick={onClick}
            className={cn(
                "group text-left rounded-xl border bg-white overflow-hidden transition-all duration-200 hover:shadow-drop-2 w-full",
                selected
                    ? "border-brand ring-2 ring-brand/30 shadow-drop-2"
                    : "border-light-300 hover:border-brand/50"
            )}
        >
            {/* Thumbnail */}
            <div className="relative w-full h-36 bg-zinc-950">
                <Thumbnail />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                {/* Duration badge */}
                <div className="absolute bottom-2 right-2 text-[10px] font-mono text-zinc-400 bg-zinc-900/80 px-1.5 py-0.5 rounded">
                    {duration}
                </div>

                {/* Model badge — shown on result cards */}
                {model && (
                    <div className="absolute top-2 left-2 text-[10px] font-mono font-semibold text-brand bg-white/90 px-1.5 py-0.5 rounded">
                        {model}
                    </div>
                )}

                {/* Selected checkmark — only visible when selected */}
                {selected && (
                    <div className="absolute top-2 right-2">
                        <CheckCircle2 className="w-5 h-5 text-brand drop-shadow" />
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="p-2.5">
                <p className="text-dark-200 text-xs font-semibold line-clamp-1 mb-0.5">
                    {title}
                </p>
                <p className="text-light-200 text-[11px]">{timestamp}</p>
            </div>
        </button>
    );
};

export default ClipCard;