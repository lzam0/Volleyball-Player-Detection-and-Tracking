const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const FileModel = require("../models/fileModel");
const pool = require('../controllers/dbController');

async function computeHomography(req, res) {
    try {
        const { fileId } = req.body;

        // Check if the file id of video
        if (!fileId) return res.status(400).json({ error: "Missing fileId" });

        // Get video path from DB
        const file = await FileModel.getFileById(fileId);
        if (!file) return res.status(404).json({ error: "File not found" });

        const videoPath = path.resolve(__dirname, "..", file.path);
        const outputDir = path.dirname(videoPath);

        // Fetch court points from database instead of CSV
        const result = await pool.query(
            'SELECT point_index, x, y FROM court_points WHERE file_id = $1 ORDER BY point_index ASC',
            [fileId]
        );

        //  Check if all 10 court points were genereted
        if (result.rows.length !== 10) {
            return res.status(400).json({
                error: `Court points not found. Please annotate court points first. (found ${result.rows.length}/10)`
            });
        }

        // Generate temporary CSV for Python script
        const courtPointsPath = path.join(outputDir, "court_points.csv");
        let csvContent = "fileId,userId,pointIndex,x,y,description\n";
        result.rows.forEach(row => {
            csvContent += `${fileId},,${row.point_index},${row.x},${row.y},""\n`;
        });
        fs.writeFileSync(courtPointsPath, csvContent, "utf8");

        console.log(`Generated court_points.csv with ${result.rows.length} points`);

        // Call the Python script
        const pythonScript = path.resolve(__dirname, "../python/court/homography.py");
        const py = spawn("python", [
            pythonScript,
            "--video_path", videoPath
        ]);

        let stdout = "";
        let stderr = "";

        py.stdout.on("data", (data) => {
            stdout += data.toString();
            console.log("Python stdout:", data.toString());
        });

        py.stderr.on("data", (data) => {
            stderr += data.toString();
            console.error("Python stderr:", data.toString());
        });

        py.on("close", async (code) => {
            if (code !== 0) {
                console.error("Python script failed with code:", code);
                return res.status(500).json({
                    error: "Failed to compute homography",
                    details: stderr || "Python script exited with error"
                });
            }

            try {
                console.log(outputDir)
                const asset = await FileModel.insertFileAsset(fileId, "homography_matrix", path.join(file.path, "homography.npy"));
                console.log("Saved asset in DB:", asset);

                return res.status(200).json({
                    message: "Homography computed successfully",
                    homography_matrix: path.join(outputDir, "homography.npy"),
                    court_points: courtPointsPath,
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
        console.error("Error in computeHomography:", err.message, err.stack);
        res.status(500).json({ error: "Server error computing homography", details: err.message });
    }
}

module.exports = { computeHomography };