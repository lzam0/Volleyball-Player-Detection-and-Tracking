const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class AnnotateController {
  // Save point annotation
  async annotatePoint(req, res) {
    try {
      const { x, y, framePath, userId } = req.body;

      if (!framePath) return res.status(400).json({ error: "No framePath provided." });

      const fullFramePath = path.join(__dirname, '..', framePath);
      const annotationsFile = path.join(
        path.dirname(fullFramePath),
        path.basename(fullFramePath, path.extname(fullFramePath)) + '_annotations.json'
      );

      let annotations = [];
      if (fs.existsSync(annotationsFile)) {
        annotations = JSON.parse(fs.readFileSync(annotationsFile, 'utf-8'));
      }

      annotations.push({ x, y, userId, timestamp: new Date().toISOString() });
      fs.writeFileSync(annotationsFile, JSON.stringify(annotations, null, 2));

      res.json({ success: true, totalPoints: annotations.length });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to save annotation point." });
    }
  }

  // Process frame via Python script
  async postFrame(req, res) {
    try {
      const { framePath } = req.body;
      if (!framePath) return res.status(400).json({ error: "No framePath provided" });

      const frameAbsolutePath = path.join(__dirname, "..", framePath);
      const processedDir = path.join(path.dirname(frameAbsolutePath), "../processed");
      const outputPath = path.join(processedDir, path.basename(frameAbsolutePath));

      // Ensure processed folder exists
      if (!fs.existsSync(processedDir)) fs.mkdirSync(processedDir, { recursive: true });

      const pythonScript = path.join(__dirname, '..', 'python', 'annotate.py');

      const pythonProcess = spawn("python", [
        pythonScript,
        "--input", frameAbsolutePath,
        "--output", outputPath
      ]);

      let stdoutData = "";
      pythonProcess.stdout.on("data", (data) => {
        stdoutData += data.toString();
        console.log(data.toString());
      });

      pythonProcess.stderr.on("data", (data) => {
        console.error(data.toString());
      });

      pythonProcess.on("close", (code) => {
        if (code === 0) {
          const relativePath = path.relative(path.join(__dirname, ".."), outputPath).replace(/\\/g, "/");
          res.json({ processedImagePath: relativePath });
        } else {
          res.status(500).json({ error: "Python script failed" });
        }
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to process frame." });
    }
  }
}

module.exports = new AnnotateController();
