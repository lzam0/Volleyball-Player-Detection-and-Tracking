export interface Step {
    id: number;
    label: string;
}

export const STEPS: Step[] = [
    { id: 1, label: "Select Clip" },
    { id: 2, label: "Court Points" },
    { id: 3, label: "Select Model" },
    { id: 4, label: "Run Analysis" },
];