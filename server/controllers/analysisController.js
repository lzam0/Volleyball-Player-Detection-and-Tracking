const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const FileModel = require("../models/fileModel");
const EventEmitter = require("events");

// Create a global event emitter for progress updates
const analysisEvents = new EventEmitter();

const VALID_MODELS = ["yolov8n", "yolov8s", "yolov11n", "yolov11s"];

// Active child processes to allow cancellation
const activeProcesses = new Map();

async function runAnalysis(req, res) {
    try {
        const { fileId, model } = req.body;

        // Validate model selection
        if (!VALID_MODELS.includes(model)) {
            return res.status(400).json({ error: `Invalid model. Must be one of: ${VALID_MODELS.join(", ")}` });
        }

        const file = await FileModel.getFileById(fileId);
        if (!file) return res.status(404).json({ error: "File not found" });

        const videoPath = path.resolve(__dirname, "..", file.path);
        const outputDir = path.dirname(videoPath);
        const outputVideoPath = path.join(outputDir, "output.mp4");

        // Check prerequisites
        const courtPointsPath = path.join(outputDir, "court_points.csv");
        const homographyPath = path.join(outputDir, "homography.npy");

        if (!fs.existsSync(courtPointsPath)) {
            return res.status(400).json({ error: "Court points not found" });
        }
        if (!fs.existsSync(homographyPath)) {
            return res.status(400).json({ error: "Homography matrix not found" });
        }

        // Run python script
        const pythonScript = path.resolve(__dirname, "../python/main.py");
        const py = spawn("python", [
            pythonScript,
            "--video_path", videoPath,
            "--model", model
        ]);

        activeProcesses.set(String(fileId), py);

        let stdout = "";
        let stderr = "";

        py.stdout.on("data", (data) => {
            data.toString().trim().split("\n").forEach(line => {
                if (!line) return;
                try {
                    const payload = JSON.parse(line);
                    console.log("Python:", payload);
                    analysisEvents.emit(`progress-${fileId}`, payload);
                } catch {
                    // non-JSON print, send as raw message
                    analysisEvents.emit(`progress-${fileId}`, { stage: "log", message: line });
                }
            });
        });

        py.stderr.on("data", (data) => {
            stderr += data.toString();
            console.error("Python stderr:", data.toString());
        });

        py.on("close", async (code) => {
            activeProcesses.delete(String(fileId));
            if (code !== 0) {
                analysisEvents.emit(`progress-${fileId}`, { stage: "error", message: "Analysis failed", details: stderr });
                return res.status(500).json({
                    error: "Analysis failed",
                    details: stderr
                });
            }

            console.log("Output video path being saved:", outputVideoPath);  // DEBUG
            console.log("Does file exist?", fs.existsSync(outputVideoPath)); // DEBUG


            try {
                // Save the output video path using upsert func
                const asset = await FileModel.upsertFileAsset(fileId, { outputVideo: outputVideoPath });
                console.log("Saved asset in DB:", asset);

                const finalPayload = {
                    stage: "complete",
                    output_video: path.join(outputDir, "output.mp4")
                };
                analysisEvents.emit(`progress-${fileId}`, finalPayload);
                analysisEvents.emit(`complete-${fileId}`); // to close SSE

                return res.status(200).json({
                    message: "Analysis completed successfully",
                    output_video: finalPayload.output_video
                });
            } catch (dbErr) {
                console.error("DB Error saving output video:", dbErr);
                analysisEvents.emit(`progress-${fileId}`, { stage: "error", message: "DB Error saving output video." });
                return res.status(500).json({
                    error: "Analysis finished but failed to save output video in DB"
                });
            }
        });

    } catch (err) {
        console.error("Error in runAnalysis:", err);
        res.status(500).json({ error: "Server error during analysis" });
    }
}

function streamProgress(req, res) {
    const fileId = req.query.fileId;
    if (!fileId) {
        return res.status(400).json({ error: "Missing fileId" });
    }

    // Set headers for Server-Sent Events
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    // Send an initial handshake comment
    res.write(`data: ${JSON.stringify({ stage: "init", message: "Connected to progress stream" })}\n\n`);

    const progressListener = (data) => {
        res.write(`event: progress\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const completeListener = () => {
        // Just ending the stream is generally fine
        res.end();
    };

    analysisEvents.on(`progress-${fileId}`, progressListener);
    analysisEvents.on(`complete-${fileId}`, completeListener);

    req.on("close", () => {
        analysisEvents.off(`progress-${fileId}`, progressListener);
        analysisEvents.off(`complete-${fileId}`, completeListener);
    });
}

function cancelAnalysis(req, res) {
    const fileId = req.body.fileId;
    if (!fileId) {
        return res.status(400).json({ error: "Missing fileId" });
    }

    const py = activeProcesses.get(String(fileId));
    if (py) {
        py.kill("SIGKILL");
        activeProcesses.delete(String(fileId));
        return res.status(200).json({ message: "Analysis cancelled" });
    }

    return res.status(404).json({ error: "Analysis process not found" });
}

module.exports = { runAnalysis, streamProgress, cancelAnalysis };