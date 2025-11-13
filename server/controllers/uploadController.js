// handles uploads to storage/ folder and saves metadata into a database (postgres db with docker)

const path = require('path');
const fs = require('fs');
const pool = require('./dbController');
const multer = require('multer');

const { imageSize } = require('image-size');
const ffmpeg = require('fluent-ffmpeg');

// Ensure upload directory exists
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
    // where multer should upload the files
    destination: (req, file, cb) => {
    cb(null, uploadDir);
    },

    // what multer should name the files
    filename: (req, file, cb) => {
        // generate a unique filename - by curr timestamp + random number to prevent duplicate names
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);

        // get the file extension (e.g., .jpg, .png)
        const ext = path.extname(file.originalname);

        // set the file name
        cb(null, file.fieldname + '-' + uniqueSuffix + ext);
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

            // Image dimension using size-of-image
            if (mimetype.startsWith('image/')) {
                const buffer = fs.readFileSync(filePath);
                const dimensions = imageSize(buffer);      
                width = dimensions.width;
                height = dimensions.height;
            }

            // Video dimension using ffmpeg
            if (mimetype.startsWith('video/')) {
                ffmpeg.ffprobe(filePath, (err, metadata) => {
                    if (!err) {
                        width = metadata.streams[0].width;
                        height = metadata.streams[0].height;
                    }
                });
            }

            // Insert metadata into database
            // can create a user model later
            const query = `
            INSERT INTO files (filename, original_name, path, mime_type, size, width, height)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, filename, original_name, size, width, height, uploaded_at
            `;
            const values = [filename, originalname, filePath, mimetype, size, width, height];
            const result = await pool.query(query, values);

            // Sucess response
            res.status(200).json({ message: 'File uploaded successfully', file: result.rows[0] });
        } catch (err) { 
            // Error response
            console.error(err);
            res.status(500).json({ message: 'Server error' });
        }
    }
}

module.exports = UploadController;