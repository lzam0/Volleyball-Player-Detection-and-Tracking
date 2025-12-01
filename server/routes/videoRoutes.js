const express = require('express');
const router = express.Router();

const authenticateToken = require('../middleware/authMiddleware');
const VideoFrameController = require('../controllers/videoFrameController');

// Split video into frames
router.post('/split/:id', authenticateToken, VideoFrameController.splitVideoToFrames);

module.exports = router;
