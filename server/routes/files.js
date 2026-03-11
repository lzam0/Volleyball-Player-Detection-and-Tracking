const express = require('express');
const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');

const UploadController = require('../controllers/uploadController');
const FilesController = require('../controllers/filesController');

// Post request to upload a file
router.post(
  '/',
  authenticateToken, // Ensure user is authenticated
  UploadController.uploadFile(), // Multer middleware handles file upload
  UploadController.saveFileMetadata // Save metadata to database
);

// Delete file
router.delete('/:id', authenticateToken, FilesController.deleteFile);

// Fetch all files
router.get('/', FilesController.getAllFiles);

// Fetch all analysed files
router.get('/analysed', FilesController.getAnalysedFiles);

// Fetch files by user
router.get('/user/:userId', FilesController.getFilesByUserId);

// Fetch a single file by ID
router.get('/:id', FilesController.getFileById);

// New route for YOLO analysis
router.get('/analyse/:id', FilesController.analyseFileById);

module.exports = router;
