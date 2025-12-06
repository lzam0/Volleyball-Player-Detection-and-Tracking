const express = require("express");
const router = express.Router();
const annotateController = require("../controllers/annotateController");

// POST endpoint to save a single point (optional)
router.post("/annotate-point", annotateController.annotatePoint);

// POST endpoint to process a frame (this is what your front-end calls)
router.post("/process-frame", annotateController.processFrame);

module.exports = router;
