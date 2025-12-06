// Run image segmenation on a given image (what ever image is currently active inside of the annotate page)

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class AnnotateController {
  // Save point annotation
  async annotatePoint(req, res) {
    try {
      const { x, y, framePath, userId } = req.body;

      console.log("Annotate point:", x, y, framePath, userId);

      if (!framePath) return res.status(400).json({ error: "No framePath provided." });

      const fullFramePath = path.join(__dirname, '..', framePath);

      const annotationsFile = path.join(
        path.dirname(fullFramePath),
        path.basename(fullFramePath, path.extname(fullFramePath)) + '_annotations.json'
      );

      let annotations = [];
      if (fs.existsSync(annotationsFile)) {
        const data = fs.readFileSync(annotationsFile, 'utf-8');
        annotations = JSON.parse(data);
      }

      annotations.push({ x, y, userId, timestamp: new Date().toISOString() });
      fs.writeFileSync(annotationsFile, JSON.stringify(annotations, null, 2));

      res.json({ success: true, message: "Point annotation saved.", totalPoints: annotations.length });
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

      // Path to the Python script in the same folder
      const pythonScript = path.join(__dirname, '..', 'python', 'annotate.py');

      const pythonProcess = spawn("python", [
        pythonScript,
        "--input", frameAbsolutePath,
        "--output", outputPath
      ]);

      pythonProcess.stdout.on("data", (data) => {
        console.log(`Python stdout: ${data}`);
      });

      pythonProcess.stderr.on("data", (data) => {
        console.error(`Python stderr: ${data}`);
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