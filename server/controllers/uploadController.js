// handles uploads to storage/ folder and saves metadata into a database (postgres db with docker)

const path = require('path');
const fs = require('fs');
const pool = require('./dbController');
const multer = require('multer');

const { imageSize } = require('image-size');
const ffmpeg = require('fluent-ffmpeg');

const FileModel = require('../models/fileModel');

// Ensure upload directory exists
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Allowed MIME types for security
const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/webm',
    'video/ogg',
];

// Multer Setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // generate a unique filename
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        const ext = path.extname(file.originalname);
        const newFileName = file.fieldname + '-' + uniqueSuffix;

        // create a folder for this file inside storage/
        const folderPath = path.join(uploadDir, newFileName);
        if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath, { recursive: true });

        // store the folder path in req so we can use it in filename
        req.newFileFolder = folderPath;
        req.newFileNameOnly = newFileName + ext;
        
        // set destination to the new folder
        cb(null, folderPath);
    },
    filename: (req, file, cb) => {
        // the file will be saved as newFileName + extension inside its own folder
        cb(null, req.newFileNameOnly);
    }
});

// Multer Upload Instance with File Filter
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only image and video files are allowed'));
        }
    },
    limits: {
        fileSize: 10 * 1024 * 1024 * 1024 * 1024 // 10 GB file size limit (video footage can be quite large)
    }
});

class UploadController {
    // Middleware to handle file upload
    static uploadFile() {
        return upload.single('file'); // matches frontend file input name
    }

    // Save metadata into database
    static async saveFileMetadata(req, res) {
        try {
            // Check if file is present
            if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

            // Extract file info
            const { filename, originalname, path: filePath, mimetype, size } = req.file;

            // Get image dimension
            let width = null;
            let height = null;
            let fps = null;
            let duration = null;
            let totalFrames = null;

            // Image dimension using size-of-image
            if (mimetype.startsWith('image/')) {
                const buffer = fs.readFileSync(filePath);
                const dimensions = imageSize(buffer);      
                width = dimensions.width;
                height = dimensions.height;
            }

            // Video dimension using ffmpeg
            if (mimetype.startsWith("video/")) {
                const metadata = await new Promise((resolve, reject) => {
                    ffmpeg.ffprobe(filePath, (err, data) => {
                        if (err) reject(err);
                        else resolve(data);
                    });
                });
            
                const videoStream = metadata.streams.find(s => s.codec_type === "video");

                if (videoStream) {
                    width = videoStream.width;
                    height = videoStream.height;

                    // Frame rate (stored as fraction, e.g. "30/1")
                    if (videoStream.r_frame_rate) {
                        const [num, den] = videoStream.r_frame_rate.split("/").map(Number);
                        fps = den ? (num / den) : null;
                    }

                    duration = parseFloat(videoStream.duration || metadata.format.duration || 0);

                    if (fps && duration) {
                        totalFrames = Math.round(fps * duration);
                    }
                }
            }

            // Get user ID from request
            const userId = req.user?.user_id || null;

            // Insert metadata into database
            const savedFile = await FileModel.insertFile({
                user_id: userId || null,
                filename,
                original_name: originalname,
                file_path: filePath,
                mime_type: mimetype,
                size,
                width,
                height,
                fps,
                duration,
                total_frames: totalFrames
            });
            
            console.log("USER FROM TOKEN:", req.user);

            // Success response
            return res.status(200).json({
                message: "File uploaded successfully",
                file: savedFile
            });
        
        } catch (err) { // Error Response
            console.error("Upload error:", err);
            return res.status(500).json({ message: "Server error uploading file" });
        }
    }
}

module.exports = UploadController;