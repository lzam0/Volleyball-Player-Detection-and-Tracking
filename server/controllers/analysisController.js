const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const FileModel = require("../models/fileModel");

const VALID_MODELS = ["yolov8n", "yolov8s", "yolov11n", "yolov11s"];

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

        let stdout = "";
        let stderr = "";

        py.stdout.on("data", (data) => {
            stdout += data.toString();
            console.log("Python:", data.toString());
        });

        py.stderr.on("data", (data) => {
            stderr += data.toString();
            console.error("Python stderr:", data.toString());
        });

        py.on("close", async (code) => {
            if (code !== 0) {
                return res.status(500).json({
                    error: "Analysis failed",
                    details: stderr
                });
            }

            console.log("Output video path being saved:", outputVideoPath);  // ADD THIS
            console.log("Does file exist?", fs.existsSync(outputVideoPath)); // ADD THIS


            try {
                // Save the output video path using upsert func
                const asset = await FileModel.upsertFileAsset(fileId, { outputVideo: outputVideoPath });
                console.log("Saved asset in DB:", asset);

                return res.status(200).json({
                    message: "Analysis completed successfully",
                    output_video: path.join(outputDir, "output.mp4")
                });
            } catch (dbErr) {
                console.error("DB Error saving output video:", dbErr);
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

module.exports = { runAnalysis };