const express = require('express');
const path = require('path');
const fs = require('fs');
const FileModel = require('../models/fileModel');
const router = express.Router();

// GET /api/files/:id/frames
router.get('/files/:id/frames', async (req, res) => {
  const { id } = req.params;

  try {
    const file = await FileModel.getFileById(id);
    if (!file) return res.status(404).json({ error: "File not found" });

    // Frame folder path
    const framesDir = path.join(
      __dirname,
      '..',
      'storage',
      path.basename(file.path, path.extname(file.path)),
      'frames'
    );

    // Check if frames directory exists
    if (!fs.existsSync(framesDir)) return res.status(404).json({ error: "Frames not found" });

    // List all PNG frames
    const files = fs.readdirSync(framesDir)
      .filter(f => f.endsWith('.png'))
      .sort();

    // Return URLs relative to server
    const frameUrls = files.map(f => `/storage/${path.basename(file.path, path.extname(file.path))}/frames/${f}`);

    res.json({ frames: frameUrls });
  } catch (err) {
    console.error("Error fetching frames:", err);
    res.status(500).json({ error: "Server error fetching frames" });
  }
});

module.exports = router;
