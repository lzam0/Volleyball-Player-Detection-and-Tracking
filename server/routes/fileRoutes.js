const express = require('express');
const router = express.Router();
const UploadController = require('../controllers/UploadController');
const UserModel = require('../models/userModel');

// Post request to upload a file
router.post(
  '/',
  UploadController.uploadFile(), // Multer middleware handles file upload
  UploadController.saveFileMetadata // Save metadata to database
);


// GET request to fetch all files
router.get('/', async (req, res) => {
  try {
    const files = await UserModel.getAllFiles();
    res.status(200).json(files);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error fetching files' });
  }
});

module.exports = router;
