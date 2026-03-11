const express = require("express");
const router = express.Router();
const annotateController = require("../controllers/annotateController");

// Annotate Points on page 
router.post('/annotate-point', (req, res) => annotateController.annotatePoint(req, res));

// Get court points from a video
router.get('/court-points/:fileId', annotateController.getCourtPoints);

// Export Points to CSV
router.post('/export-court-points', (req, res) => annotateController.exportCourtPoints(req, res));

module.exports = router;