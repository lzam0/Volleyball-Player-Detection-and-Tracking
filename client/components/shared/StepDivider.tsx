"use client"

import { cn } from "@/lib/utils";

const StepDivider = ({ active }: { active: boolean }) => (
    <div
        className={cn(
            "flex-1 h-px mx-2 transition-all duration-500",
            active ? "bg-emerald-400" : "bg-light-300"
        )}
    />
);

export default StepDivider
