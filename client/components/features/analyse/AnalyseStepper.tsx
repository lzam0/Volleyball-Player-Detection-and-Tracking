import React from "react";
import StepBadge from "@/components/shared/StepBadge";
import StepDivider from "@/components/shared/StepDivider";

interface AnalyseStepperProps {
    step1Complete: boolean;
    step2Complete: boolean;
    step3Complete: boolean;
}

const AnalyseStepper = ({
    step1Complete,
    step2Complete,
    step3Complete,
}: AnalyseStepperProps) => {
    return (
        <div className="flex items-center mb-8 px-1">
            <StepBadge
                number={1}
                label="Select Clip"
                state={step1Complete ? "complete" : "active"}
            />
            <StepDivider active={step1Complete} />
            <StepBadge
                number={2}
                label="Court Points"
                state={!step1Complete ? "locked" : step2Complete ? "complete" : "active"}
            />
            <StepDivider active={step2Complete} />
            <StepBadge
                number={3}
                label="Select Model"
                state={!step2Complete ? "locked" : step3Complete ? "complete" : "active"}
            />
            <StepDivider active={step3Complete} />
            <StepBadge
                number={4}
                label="Run"
                state={!step3Complete ? "locked" : "active"}
            />
        </div>
    );
};

export default AnalyseStepper;
