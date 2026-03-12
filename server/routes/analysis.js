const express = require("express");
const router = express.Router();
const { runAnalysis, streamProgress, cancelAnalysis } = require("../controllers/analysisController");

// Post Request of Python Video Analysis
router.post("/", runAnalysis);

// SSE Progress Stream
router.get("/progress", streamProgress);

// Cancel Analysis
router.post("/cancel", cancelAnalysis);

module.exports = router;