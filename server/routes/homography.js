const express = require("express");
const router = express.Router();
const { computeHomography } = require("../controllers/homographyController");

router.post("/compute-homography", computeHomography);

module.exports = router;