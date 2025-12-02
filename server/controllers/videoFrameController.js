const path = require('path');
const { spawn } = require('child_process');

const FileModel = require('../models/fileModel');

// This class is used to split a video into frames
class VideoFrameController {
    static async splitVideoToFrames(req, res) {
        const { id } = req.params;
        try {
            const file = await FileModel.getFileById(id);
            console.log("Fetched file:", file);
            if (!file) return res.status(404).json({ error: "File not found" });

            // Full file path from DB
            const filePath = path.resolve(__dirname, '..', file.path);
            console.log("File Path:", filePath);


            const pythonScript = path.join(__dirname, '..', 'python', 'split_video_to_frames.py');

            const numFrames = req.body.numFrames || 15;

            const pythonProcess = spawn('python', [pythonScript, filePath, numFrames]);

            pythonProcess.stdout.on('data', (data) => console.log(`Python stdout: ${data}`));
            pythonProcess.stderr.on('data', (data) => console.error(`Python stderr: ${data}`));

            pythonProcess.on('close', (code) => {
                if (code === 0) {
                    res.json({ message: 'Frames extracted successfully' });
                } else {
                    res.status(500).json({ error: 'Python script failed' });
                }
            });

        } catch (err) {
            console.error("Error splitting video into frames:", err);
            res.status(500).json({ error: "Server error splitting video into frames" });
        }
    }
};


module.exports = VideoFrameController;