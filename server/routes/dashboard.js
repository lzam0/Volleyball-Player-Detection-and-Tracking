const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/authMiddleware');
const { dashboardStats } = require('../controllers/dashboardController');

router.get('/stats', authenticateToken, dashboardStats);

module.exports = router;
