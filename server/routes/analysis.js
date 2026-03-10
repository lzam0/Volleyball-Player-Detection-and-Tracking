const express = require("express");
const router = express.Router();
const { runAnalysis } = require("../controllers/analysisController");

// Post Request of Python Video Analysis
router.post("/", runAnalysis);

module.exports = router;