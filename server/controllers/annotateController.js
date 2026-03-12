const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const FileModel = require("../models/fileModel");

class AnnotateController {
  // Fetch a random frame from the video
  async getRandomFrame(req, res) {
    try {
      // Get request body
      const { fileId } = req.params;

      // Get video directory
      const videoDir = path.join(__dirname, '..', 'storage', fileId);

      // Get video files
      const videoFiles = fs.readdirSync(videoDir).filter(f => f.endsWith('.mp4'));

      // If no video files found, return error
      if (videoFiles.length === 0) return res.status(404).json({ error: "No video found" });

      // Get video path
      const videoPath = path.join(videoDir, videoFiles[0]);

      // Pick a random frame number
      const tempFramePath = path.join(videoDir, 'temp_frame.jpg');
      const { spawnSync } = require('child_process');

      // Use ffmpeg to extract a random frame
      // First get video duration/frames (optional) or just pick 1 frame randomly
      spawnSync('ffmpeg', ['-i', videoPath, '-vf', 'select=eq(n\,0)', '-vframes', '1', tempFramePath]);

      // Respond with the relative path for the frontend
      const relativePath = path.relative(path.join(__dirname, '..'), tempFramePath).replace(/\\/g, '/');
      res.json({ framePath: `/${relativePath}` });

    } catch (err) {
      // Error Message
      console.error(err);
      res.status(500).json({ error: "Failed to fetch random frame" });
    }
  }

  // Save point annotation
  async annotatePoint(req, res) {
    try {
      // Get request body
      const { x, y, framePath, type, objectClass } = req.body;

      // Validate request body
      if (!framePath) return res.status(400).json({ error: "No framePath provided." });

      // Get full frame path
      const fullFramePath = path.join(__dirname, '..', framePath);

      // Get annotations file path
      const annotationsFile = path.join(
        path.dirname(fullFramePath),
        path.basename(fullFramePath, path.extname(fullFramePath)) + '_annotations.json'
      );

      // Get annotations file
      let annotations = [];

      // If annotations file exists, read it
      if (fs.existsSync(annotationsFile)) {
        const data = fs.readFileSync(annotationsFile, 'utf-8');
        annotations = JSON.parse(data);
      }

      // Add new annotation
      annotations.push({ x, y, type, objectClass, framePath, timestamp: new Date().toISOString() });

      // Write annotations file
      fs.writeFileSync(annotationsFile, JSON.stringify(annotations, null, 2));

      // Success Message
      res.json({ success: true, message: "Point annotation saved.", totalPoints: annotations.length });
    } catch (err) {
      // Error Message
      console.error(err);
      res.status(500).json({ error: "Failed to save annotation point." });
    }
  }

  // Get saved court points for a file
  async getCourtPoints(req, res) {
    try {
      const { fileId } = req.params;

      // Validate request
      if (!fileId) return res.status(400).json({ error: "Missing fileId" });

      // Fetch points from the database
      const points = await FileModel.getCourtPoints(fileId);

      // 404 if no points saved yet — frontend uses this to decide whether to skip annotation
      if (!points || points.length === 0) {
        return res.status(404).json({ error: "No court points found for this file" });
      }

      return res.status(200).json({ points });

    } catch (err) {
      console.error("Error fetching court points:", err.message, err.stack);
      return res.status(500).json({ error: "Failed to fetch court points", details: err.message });
    }
  }

  // Transform the points from the clicked image to the database
  async exportCourtPoints(req, res) {
    try {
      // Get request body
      let { fileId, userId, points } = req.body;

      // Validate request body
      if (!fileId || !userId || !points) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Validate points
      if (!Array.isArray(points) || points.length !== 10) {
        return res.status(400).json({ error: "Exactly 10 points are required" });
      }

      // Get file
      const file = await FileModel.getFileById(fileId);
      if (!file) return res.status(404).json({ error: "File not found" });

      // Delete existing points for this file first (so re-annotating replaces them)
      await FileModel.deleteCourtPoints(fileId);

      // Insert all 10 points into the database
      for (let i = 0; i < points.length; i++) {
        // Get point data
        const { x, y, description } = points[i];
        // Insert point into the database
        await FileModel.insertCourtPoints(fileId, userId, i + 1, x, y, description);
      }

      try {
        // Save the file asset as court_points and output path
        const asset = await FileModel.insertFileAsset(fileId, "court_points", path.join(file.path, "court_points.csv"));
        console.log("Saved asset in DB:", asset);
      } catch (dbErr) {
        console.error("DB Error saving court points:", dbErr);
        return res.status(500).json({
          error: "Failed to save court points in DB"
        });
      }
      // Success Message
      return res.status(200).json({
        message: "Court points saved successfully"
      });

    } catch (err) {
      // Error Message
      console.error("Error saving court points:", err.message, err.stack);
      return res.status(500).json({ error: "Failed to save court points", details: err.message });
    }
  }
};

module.exports = new AnnotateController();