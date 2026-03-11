import React from "react";
import StepBadge from "@/components/shared/StepBadge";
import StepDivider from "@/components/shared/StepDivider";
import { Step } from "@/constants/steps";

export interface StepWithState extends Step {
    complete: boolean;
}

interface AnalyseStepperProps {
    steps: StepWithState[];
}

// Component to display the stepper with dynamic states (active, complete, locked)
const AnalyseStepper = ({ steps }: AnalyseStepperProps) => {
    // Determine the state of each step based on completion and order
    const getState = (index: number): "active" | "complete" | "locked" => {
        // Current step is complete
        const current = steps[index];
        // Previous step is complete (or it's the first step)
        const prev = steps[index - 1];

        // Determine state based on completion
        if (current.complete) return "complete";

        // First step is active if not complete, otherwise next step is active if previous is complete
        if (index === 0 || prev?.complete) return "active";
        return "locked";
    };

    return (
        <div className="flex items-center mb-8 px-1">
            {steps.map((step, index) => (
                <React.Fragment key={step.id}>
                    <StepBadge
                        // Pass step info and state to badge
                        number={step.id}
                        label={step.label}
                        state={getState(index)}
                    />
                    {index < steps.length - 1 && (
                        <StepDivider active={steps[index].complete} />
                    )}
                </React.Fragment>
            ))}
        </div>
    );
};

export default AnalyseStepper;