const fs = require("fs");
const FileModel = require("../models/fileModel");

// Shared range-request streaming helper
function streamFile(res, filePath) {
    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = res.req.headers.range;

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

        res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
        res.setHeader("Content-Length", end - start + 1);
        res.status(206);
        fs.createReadStream(filePath, { start, end }).pipe(res);
    } else {
        res.setHeader("Content-Length", fileSize);
        res.status(200);
        fs.createReadStream(filePath).pipe(res);
    }
}

// Serve a specific output video by asset_id
async function getAssetVideo(req, res) {
    try {
        const { assetId } = req.params;

        const asset = await FileModel.getFileAssetById(assetId);
        if (!asset) return res.status(404).json({ error: "Asset not found" });

        const outputVideoPath = asset.path;
        if (!outputVideoPath || !fs.existsSync(outputVideoPath)) {
            return res.status(404).json({ error: "Output video file not found on disk" });
        }

        streamFile(res, outputVideoPath);
    } catch (err) {
        console.error("Error serving asset video:", err);
        res.status(500).json({ error: "Server error serving asset video" });
    }
}

// Serve asset metadata by asset_id
async function getAssetVideoMetadata(req, res) {
    try {
        const { assetId } = req.params;

        const asset = await FileModel.getFileAssetById(assetId);
        if (!asset) return res.status(404).json({ error: "Asset not found" });

        const outputVideoPath = asset.path;
        if (!outputVideoPath || !fs.existsSync(outputVideoPath)) {
            return res.status(404).json({ error: "Output video file not found on disk" });
        }

        const stats = fs.statSync(outputVideoPath);
        return res.status(200).json({
            assetId,
            outputVideoPath,
            fileSize: stats.size,
            exists: true,
            lastModified: stats.mtime
        });
    } catch (err) {
        console.error("Error fetching asset video metadata:", err);
        res.status(500).json({ error: "Server error fetching asset video metadata" });
    }
}

// Serve the most recent output video for a given file_id (legacy / fallback)
async function getOutputVideo(req, res) {
    try {
        const { fileId } = req.params;

        const assets = await FileModel.getFileAssetByType(fileId, "output_video");
        const asset = assets?.[assets.length - 1]; // most recent
        const outputVideoPath = asset?.path;

        if (!outputVideoPath || !fs.existsSync(outputVideoPath)) {
            return res.status(404).json({
                error: "Output video not found. Please run analysis first."
            });
        }

        streamFile(res, outputVideoPath);
    } catch (err) {
        console.error("Error serving output video:", err);
        res.status(500).json({ error: "Server error serving output video" });
    }
}

// Serve the original uploaded video for a given file_id
async function getInputVideo(req, res) {
    try {
        const { fileId } = req.params;

        const file = await FileModel.getFileById(fileId);
        if (!file) return res.status(404).json({ error: "File not found" });

        const inputVideoPath = file.path;
        if (!inputVideoPath || !fs.existsSync(inputVideoPath)) {
            return res.status(404).json({ error: "Input video not found" });
        }

        streamFile(res, inputVideoPath);
    } catch (err) {
        console.error("Error serving input video:", err);
        res.status(500).json({ error: "Server error serving input video" });
    }
}

// Serve metadata for the most recent output video for a given file_id (legacy / fallback)
async function getVideoMetadata(req, res) {
    try {
        const { fileId } = req.params;

        const assets = await FileModel.getFileAssetByType(fileId, "output_video");
        const asset = assets?.[assets.length - 1];
        const outputVideoPath = asset?.path;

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

module.exports = { getAssetVideo, getAssetVideoMetadata, getOutputVideo, getInputVideo, getVideoMetadata };
