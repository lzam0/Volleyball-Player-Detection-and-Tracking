const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

const FileModel = require('../models/fileModel');

class FilesController {

  // GET /files/media — fetch all media
  static async getMedia(req, res) {
    const type = req.query.type || "all";
    const media = await FileModel.getMediaByType(type);
    res.json(media);
  }

  // DELETE /files/asset/:assetId — delete a generated asset only, never the original upload
  static async deleteAsset(req, res) {
    const { assetId } = req.params;
    try {
      const asset = await FileModel.getFileAssetById(assetId);
      if (!asset)
        return res.status(404).json({ error: "Asset not found" });

      // Remove only the generated asset file from disk
      const absoluteAssetPath = path.resolve(__dirname, '..', asset.path);
      try {
        if (fs.existsSync(absoluteAssetPath)) {
          fs.unlinkSync(absoluteAssetPath);
          console.log(`Asset file deleted from storage: ${absoluteAssetPath}`);
        }
      } catch (err) {
        console.error("Error deleting asset file:", err);
      }

      // Remove only the file_assets row — original files row is untouched
      await FileModel.deleteFileAssetById(assetId);

      res.json({ message: "Asset deleted successfully" });
    } catch (err) {
      console.error("Error deleting asset:", err);
      res.status(500).json({ error: "Server error deleting asset" });
    }
  }

  // DELETE /files/:id — delete file
  static async deleteFile(req, res) {
    // Get file id from request
    const { id } = req.params;
    try {
      // Get file from database
      const file = await FileModel.getFileById(id);

      // Check file in DB
      if (!file)
        return res.status(404).json({ error: "File not found" });

      // Absolute path to file in storage
      // file.path stores the path relative to the server root
      const absoluteFilePath = path.resolve(__dirname, '..', file.path);
      const absoluteFolderPath = path.dirname(absoluteFilePath);

      // Delete from database
      const result = await FileModel.deleteFile(id);

      // Delete the file and its parent folder from storage
      try {
        if (fs.existsSync(absoluteFolderPath)) {
          fs.rmSync(absoluteFolderPath, { recursive: true, force: true });
          console.log(`Folder and file deleted from storage: ${absoluteFolderPath}`);
        }
      } catch (err) {
        console.error("Error deleting physical files:", err);
      }

      res.json({ message: "File deleted successfully", result });
    } catch (err) {
      // Error Message
      console.error("Error deleting file:", err);
      res.status(500).json({ error: "Server error deleting file" });
    }
  }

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
