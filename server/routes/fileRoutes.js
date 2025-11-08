const express = require('express');
const router = express.Router();
const UploadController = require('../controllers/UploadController');
const userModel = require('../models/userModel');

// Post request to upload a file
router.post(
  '/',
  UploadController.uploadFile(), // Multer middleware handles file upload
  UploadController.saveFileMetadata // Save metadata to database
);

module.exports = router;
