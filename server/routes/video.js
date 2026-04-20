const express = require("express");
const router = express.Router();
const videoController = require("../controllers/videoController");

// Asset-specific routes — must be registered before /:fileId to avoid ambiguity
router.get("/asset/:assetId", videoController.getAssetVideo);
router.get("/asset/:assetId/metadata", videoController.getAssetVideoMetadata);

// Legacy file-level routes (serve most recent output for a given file_id)
router.get("/:fileId", videoController.getOutputVideo);
router.get("/:fileId/input", videoController.getInputVideo);
router.get("/:fileId/metadata", videoController.getVideoMetadata);

module.exports = router;
