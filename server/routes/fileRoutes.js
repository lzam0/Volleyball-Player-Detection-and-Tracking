const express = require('express');
const router = express.Router();

const UploadController = require('../controllers/uploadController');
const FilesController = require('../controllers/filesController');

// Post request to upload a file
router.post(
  '/',
  UploadController.uploadFile(), // Multer middleware handles file upload
  UploadController.saveFileMetadata // Save metadata to database
);


// Fetch all files
router.get('/', FilesController.getAllFiles);

// Fetch files by user
router.get('/user/:userId', FilesController.getFilesByUserId);

// New route for YOLO analysis
router.get('/analyse/:id', FilesController.analyseFileById);

// Fetch a single file by ID
router.get('/:id', FilesController.getFileById);

module.exports = router;
