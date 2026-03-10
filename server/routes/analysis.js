const express = require("express");
const router = express.Router();
const { runAnalysis } = require("../controllers/analysisController");

// Post Request of Python Video Analysis
router.post("/analysis", runAnalysis);

module.exports = router;