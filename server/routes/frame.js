const express = require("express");
const router = express.Router();
const { getRandomFrame } = require("../controllers/frameController");

router.get("/:fileId/random-frame", getRandomFrame);

module.exports = router;