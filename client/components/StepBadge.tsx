"use client"

import {
    CheckCircle2
} from "lucide-react";
import { cn } from "@/lib/utils";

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

        {/* Step Indicator Circle */}
        <div
            className={cn(
                "flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-all duration-300",

                // Complete: Green background
                state === "complete" && "bg-emerald-500 text-white",
                // Active: Brand color with a subtle outer ring/glow
                state === "active" && "bg-brand text-white ring-4 ring-brand/20",
                // Locked: Muted gray/low-contrast appearance
                state === "locked" && "bg-light-300 text-light-200"
            )}
        >
            {/* Show checkmark if finished, otherwise show the step number */}
            {state === "complete" ? <CheckCircle2 className="w-4 h-4" /> : number}
        </div>

        {/* Step Label */}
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


export default StepBadge