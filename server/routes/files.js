const express = require('express');
const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');

const UploadController = require('../controllers/uploadController');
const FilesController = require('../controllers/filesController');

// Post request to upload a file
router.post(
  '/',
  authenticateToken,
  UploadController.uploadFile(),
  UploadController.saveFileMetadata
);

// ------------------------------------------

// Fetch all files
router.get('/all', FilesController.getAllFiles);

// Fetch files by user
router.get('/user/:userId', FilesController.getFilesByUserId);

// Fetch media
router.get('/media', FilesController.getMedia);

// ------------------------------------------

// New route for YOLO analysis
router.get('/analyse/:id', FilesController.analyseFileById);

// Fetch a single file by ID
router.get('/:id', FilesController.getFileById);

// Delete a generated asset only (output_video etc.) — does NOT delete the original upload
router.delete('/asset/:assetId', authenticateToken, FilesController.deleteAsset);

// Delete file
router.delete('/:id', authenticateToken, FilesController.deleteFile);

module.exports = router;