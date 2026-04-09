const express = require("express");
const router = express.Router();
const videoController = require("../controllers/videoController");

router.get("/:fileId", videoController.getOutputVideo);
router.get("/:fileId/input", videoController.getInputVideo);
router.get("/:fileId/metadata", videoController.getVideoMetadata);

module.exports = router;