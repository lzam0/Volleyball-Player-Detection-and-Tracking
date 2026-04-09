const fs = require("fs");
const FileModel = require("../models/fileModel");

// Retrieves the video path from the database and streams it to the client
async function getOutputVideo(req, res) {
    try {
        const { fileId } = req.params;

        const file = await FileModel.getFileById(fileId);
        if (!file) return res.status(404).json({ error: "File not found" });

        const asset = await FileModel.getFileAsset(fileId);
        const outputVideoPath = asset?.output_video;

        if (!outputVideoPath || !fs.existsSync(outputVideoPath)) {
            return res.status(404).json({
                error: "Output video not found. Please run analysis first."
            });
        }

        const stat = fs.statSync(outputVideoPath);
        const fileSize = stat.size;
        const range = req.headers.range;

        res.setHeader("Content-Type", "video/mp4");
        res.setHeader("Accept-Ranges", "bytes");
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Expose-Headers", "Content-Range, Accept-Ranges, Content-Length, Content-Type");

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? Math.min(parseInt(parts[1], 10), fileSize - 1) : fileSize - 1;

            if (start >= fileSize || start < 0) {
                res.setHeader("Content-Range", `bytes */${fileSize}`);
                return res.status(416).end();
            }

            const chunkSize = end - start + 1;
            res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
            res.setHeader("Content-Length", chunkSize);
            res.status(206);
            fs.createReadStream(outputVideoPath, { start, end }).pipe(res);
        } else {
            res.setHeader("Content-Length", fileSize);
            res.status(200);
            fs.createReadStream(outputVideoPath).pipe(res);
        }

    } catch (err) {
        console.error("Error serving output video:", err);
        res.status(500).json({ error: "Server error serving output video" });
    }
}

// Retrieves the input video from the database and streams it to the client
async function getInputVideo(req, res) {
    try {
        const { fileId } = req.params;

        const file = await FileModel.getFileById(fileId);
        if (!file) return res.status(404).json({ error: "File not found" });

        const inputVideoPath = file.path;

        if (!inputVideoPath || !fs.existsSync(inputVideoPath)) {
            return res.status(404).json({ error: "Input video not found" });
        }

        const stat = fs.statSync(inputVideoPath);
        const fileSize = stat.size;
        const range = req.headers.range;

        res.setHeader("Content-Type", "video/mp4");
        res.setHeader("Accept-Ranges", "bytes");
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Expose-Headers", "Content-Range, Accept-Ranges, Content-Length, Content-Type");

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? Math.min(parseInt(parts[1], 10), fileSize - 1) : fileSize - 1;

            if (start >= fileSize || start < 0) {
                res.setHeader("Content-Range", `bytes */${fileSize}`);
                return res.status(416).end();
            }

            const chunkSize = end - start + 1;
            res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
            res.setHeader("Content-Length", chunkSize);
            res.status(206);
            fs.createReadStream(inputVideoPath, { start, end }).pipe(res);
        } else {
            res.setHeader("Content-Length", fileSize);
            res.status(200);
            fs.createReadStream(inputVideoPath).pipe(res);
        }

    } catch (err) {
        console.error("Error serving input video:", err);
        res.status(500).json({ error: "Server error serving input video" });
    }
}

// Retrieves the video metadata from the database and streams it to the client
async function getVideoMetadata(req, res) {
    try {
        const { fileId } = req.params;

        const file = await FileModel.getFileById(fileId);
        if (!file) return res.status(404).json({ error: "File not found" });

        const asset = await FileModel.getFileAsset(fileId);
        const outputVideoPath = asset?.output_video;

        if (!outputVideoPath || !fs.existsSync(outputVideoPath)) {
            return res.status(404).json({ error: "Output video not found" });
        }

        const stats = fs.statSync(outputVideoPath);

        return res.status(200).json({
            fileId,
            outputVideoPath,
            fileSize: stats.size,
            exists: true,
            lastModified: stats.mtime
        });

    } catch (err) {
        console.error("Error fetching video metadata:", err);
        res.status(500).json({ error: "Server error fetching video metadata" });
    }
}

module.exports = { getOutputVideo, getInputVideo, getVideoMetadata };