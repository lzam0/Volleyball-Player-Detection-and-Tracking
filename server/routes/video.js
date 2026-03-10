const express = require("express");
const router = express.Router();
const videoController = require("../controllers/videoController");

router.get("/video/:fileId", videoController.getOutputVideo);
router.get("/video/:fileId/metadata", videoController.getVideoMetadata);

module.exports = router;