export type ModelSize = {
    value: string;
    label: string;
    description: string;
};

export type ModelFamily = {
    value: string;
    label: string;
    description: string;
    sizes: ModelSize[];
};

export const MODEL_FAMILIES: ModelFamily[] = [
    {
        value: "yolov8",
        label: "YOLOv8",
        description: "Reliable baseline model",
        sizes: [
            { value: "yolov8n", label: "Nano",       description: "Fastest — basic accuracy" },
            { value: "yolov8s", label: "Small",      description: "Balanced performance" },
            { value: "yolov8m", label: "Medium",     description: "Higher accuracy, moderate speed" },
            { value: "yolov8l", label: "Large",      description: "High accuracy, slower" },
            { value: "yolov8x", label: "Extra Large", description: "Best accuracy, slowest" },
        ],
    },
    {
        value: "yolov11",
        label: "YOLO11",
        description: "Improved accuracy over YOLOv8",
        sizes: [
            { value: "yolov11n", label: "Nano",       description: "Fast, improved accuracy" },
            { value: "yolov11s", label: "Small",      description: "Balanced performance" },
            { value: "yolov11m", label: "Medium",     description: "Higher accuracy, moderate speed" },
            { value: "yolov11l", label: "Large",      description: "High accuracy, slower" },
            { value: "yolov11x", label: "Extra Large", description: "Best accuracy, slowest" },
        ],
    },
    {
        value: "yolo26",
        label: "YOLO26",
        description: "Newest generation",
        sizes: [
            { value: "yolo26n", label: "Nano",       description: "Fastest, newest version" },
            { value: "yolo26s", label: "Small",      description: "Balanced, newest version" },
            { value: "yolo26m", label: "Medium",     description: "Higher accuracy, newest version" },
            { value: "yolo26l", label: "Large",      description: "High accuracy, newest version" },
            { value: "yolo26x", label: "Extra Large", description: "Best accuracy, newest version" },
        ],
    },
];

export type PoseModel = {
    value: string;
    label: string;
    description: string;
};

export const POSE_MODELS: PoseModel[] = [
    { value: "yolov8-pose",  label: "YOLOv8-Pose",  description: "Reliable baseline — fast skeleton detection" },
    { value: "yolov11-pose", label: "YOLOv11-Pose", description: "Improved keypoint accuracy over YOLOv8" },
    { value: "yolo26-pose",  label: "YOLO26-Pose",  description: "Newest generation pose model" },
];

// TODO: Add more models - ONNX Model
