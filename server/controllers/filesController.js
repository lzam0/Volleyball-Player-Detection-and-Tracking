const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

const FileModel = require('../models/fileModel');

class FilesController {

  // GET /files — fetch all
  static async getAllFiles(req, res) {
    try {
      const files = await FileModel.getAllFiles();
      res.json(files);
    } catch (err) {
      console.error('Error fetching files:', err);
      res.status(500).json({ message: 'Server error fetching files' });
    }
  }

  // GET /files/:id — fetch one file
  static async getFileById(req, res) {
    const { id } = req.params;
    try {
      const file = await FileModel.getFileById(id);

      if (!file)
        return res.status(404).json({ error: "File not found" });

      res.json(file);
    } catch (err) {
      console.error("Error fetching file:", err);
      res.status(500).json({ error: "Server error fetching file" });
    }
  }

  // GET /files/user/:userId — fetch all files for user
  static async getFilesByUserId(req, res) {
    try {
      const files = await FileModel.getFilesByUserId(req.params.userId);
      res.json(files);
    } catch (err) {
      console.error("Error fetching user files:", err);
      res.status(500).json({ error: "Server error fetching user files" });
    }
  }

  // YOLO ANALYSIS
  static async analyseFileById(req, res) {
  const { id } = req.params;

  try {
    const file = await FileModel.getFileById(id);
    if (!file)
      return res.status(404).json({ error: "File not found" });

    // Absolute path to file in storage
    const filePath = path.join(__dirname, '..', 'storage', path.basename(file.path));

    // Path to Python YOLO script
    const pythonScript = path.join(__dirname, '..', 'python', 'detect_image.py');

    const python = spawn('python', [pythonScript, filePath]);

    let stdoutData = '';
    let stderrData = '';

    python.stdout.on('data', (data) => stdoutData += data.toString());
    python.stderr.on('data', (data) => stderrData += data.toString());

    python.on('close', (code) => {
      if (code !== 0) {
        console.log("Python exited with code", code);
        console.log("stdout:", stdoutData);
        console.log("stderr:", stderrData);
        return res.status(500).json({ error: "YOLO analysis failed", details: stderrData });
      }

      // Determine YOLO results folder
      const outputFolder = path.join(
        __dirname, '..', 'results', path.parse(file.filename).name
      );

      const fs = require('fs');
      if (!fs.existsSync(outputFolder))
        return res.status(500).json({ error: "YOLO output folder not found" });

      // Find the first image file in the folder
      const images = fs.readdirSync(outputFolder).filter(f => /\.(png|jpe?g)$/i.test(f));
      if (!images.length)
        return res.status(500).json({ error: "No annotated images found in YOLO output" });

      // Full path to annotated file
      const annotatedFile = path.join(outputFolder, images[0]);

      // Relative web path for client access
      const relativeWebPath = path.relative(path.join(__dirname, '..'), annotatedFile).replace(/\\/g, '/');

      // Send back file info and annotated image path
      return res.json({
        file: file,
        annotatedPath: relativeWebPath
      });
    });

  } catch (err) {
    console.error("Error analysing file:", err);
    res.status(500).json({ error: "Server error analysing file" });
  }
}

}

module.exports = FilesController;
