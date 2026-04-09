const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const ffmpegPath = require("ffmpeg-static");
const ffprobePath = require("@ffprobe-installer/ffprobe").path;
const FileModel = require("../models/fileModel");

// Helper: get video duration in seconds using ffprobe
function getVideoDuration(videoPath) {
    // Return a promise that resolves with the video duration
    return new Promise((resolve, reject) => {

        // Use ffprobe to get the video duration
        const ffprobe = spawn(ffprobePath, [
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            videoPath
        ]);

        // Collect video duration
        let data = "";
        ffprobe.stdout.on("data", chunk => data += chunk);

        // Resolve the promise with the video duration
        ffprobe.on("close", () => {
            const duration = parseFloat(data);
            if (isNaN(duration)) reject(new Error("Failed to get video duration"));
            else resolve(duration);
        });

        // Reject the promise if ffprobe fails
        // Error Message
        ffprobe.on("error", reject);
    });
}

// Controller function to extract a random frame (in-memory, no file saving)
async function getRandomFrame(req, res) {
    try {
        // Get request body
        const fileId = req.params.fileId;
        console.log("Processing fileId:", fileId);

        // Use FileModel to get the file from database
        const file = await FileModel.getFileById(fileId);
        console.log("Fetched file:", file);

        // DB validation check on file
        if (!file) {
            console.error("File not found in database with ID:", fileId);
            return res.status(404).json({ error: "File not found in database." });
        }

        // Get full file path from DB
        const videoPath = path.resolve(__dirname, "..", file.path);
        console.log("Video Path:", videoPath);
        console.log("Video exists?", fs.existsSync(videoPath));

        // File system validation check on video
        if (!fs.existsSync(videoPath)) {
            console.error("VIDEO NOT FOUND at:", videoPath);
            return res.status(404).json({ error: "Video file not found on disk." });
        }

        // Get video duration
        console.log("Getting video duration...");
        const duration = await getVideoDuration(videoPath);
        console.log("Video duration:", duration, "seconds");

        // Pick a random timestamp (avoid first and last bit if possible, but stay within bounds)
        let randomTime = Math.random() * duration;
        if (duration > 4) {
            randomTime = 2 + (Math.random() * (duration - 4));
        }

        console.log("Starting ffmpeg (extracting to stdout)...");

        // Extract frame to stdout (pipe) instead of file
        const ffmpeg = spawn(ffmpegPath, [
            "-ss", `${randomTime}`,
            "-i", videoPath,
            "-frames:v", "1",
            "-f", "image2pipe",      // Output to pipe
            "-vcodec", "mjpeg",      // JPEG codec
            "-q:v", "2",             // Quality
            "pipe:1"                 // Output to stdout
        ]);

        let imageBuffer = Buffer.alloc(0);
        let ffmpegError = "";

        // Collect image data from stdout
        ffmpeg.stdout.on("data", chunk => {
            imageBuffer = Buffer.concat([imageBuffer, chunk]);
        });

        ffmpeg.stderr.on("data", chunk => {
            ffmpegError += chunk;
        });

        ffmpeg.on("close", (code) => {

            if (code === 0 && imageBuffer.length > 0) {
                // Convert to base64 and send as JSON
                const base64Image = imageBuffer.toString('base64');
                const dataUrl = `data:image/jpeg;base64,${base64Image}`;

                // Also send the timestamp so frontend can reference it if needed
                res.json({
                    frameData: dataUrl,
                    timestamp: randomTime.toFixed(2)
                });
            } else {
                console.error("ffmpeg failed with code", code);
                console.error("ffmpeg stderr:", ffmpegError);
                res.status(500).json({ error: "Failed to extract frame" });
            }
        });

        ffmpeg.on("error", (err) => {
            console.error("ffmpeg spawn error:", err);
            res.status(500).json({ error: "Failed to run ffmpeg" });
        });

    } catch (err) {
        console.error("EXCEPTION in getRandomFrame:", err);
        res.status(500).json({ error: "Server error extracting random frame." });
    }
}

module.exports = { getRandomFrame };