const express = require("express");
const router = express.Router();
const annotateController = require("../controllers/annotateController");

// Annotate Points on page 
router.post('/annotate-point', (req, res) => annotateController.annotatePoint(req, res));

// Export Points to CSV
router.post('/export-court-points', (req, res) => annotateController.exportCourtPoints(req, res));

module.exports = router;