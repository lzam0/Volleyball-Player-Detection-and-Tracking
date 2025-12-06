// Run image segmenation on a given image (what ever image is currently active inside of the annotate page)

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// Annotate point and save per-frame annotations
exports.annotatePoint = (req, res) => {
  const { x, y, framePath, userId } = req.body;

  console.log("Annotate point:", x, y, framePath, userId);

  if (!framePath) return res.status(400).json({ error: "No framePath provided." });

  // Full path to the frame
  const fullFramePath = path.join(__dirname, '..', framePath);

  // JSON file to save annotations for this frame
  const annotationsFile = path.join(
    path.dirname(fullFramePath),
    path.basename(fullFramePath, path.extname(fullFramePath)) + '_annotations.json'
  );

  let annotations = [];
  if (fs.existsSync(annotationsFile)) {
    const data = fs.readFileSync(annotationsFile, 'utf-8');
    annotations = JSON.parse(data);
  }

  // Add new point
  annotations.push({ x, y, userId, timestamp: new Date().toISOString() });

  // Save updated annotations
  fs.writeFileSync(annotationsFile, JSON.stringify(annotations, null, 2));

  res.json({ success: true, message: "Point annotation saved.", totalPoints: annotations.length });
};


/* Save processed frame
Reads framePath, points, clickType, objectClass from request body,
Determines processed/ folder
Creates procssed/ folder if not exists
Copies original frame as placeholder for processed frame
*/
exports.processFrame = async (req, res) => {
  try {
    const { framePath, points, clickType, objectClass, userId } = req.body;

    if (!framePath) return res.status(400).json({ error: "No framePath provided." });

    // Full path to original frame
    const fullFramePath = path.join(__dirname, '..', framePath);

    // Processed folder path
    const processedDir = path.join(path.dirname(path.dirname(fullFramePath)), 'processed');
    if (!fs.existsSync(processedDir)) fs.mkdirSync(processedDir, { recursive: true });

    // Output path for processed frame
    const processedFramePath = path.join(processedDir, path.basename(fullFramePath));

    // Convert points array to JSON string to pass to Python
    const pointsArg = JSON.stringify(points);

    // Path to your Python script
    const pythonScript = path.join(__dirname, '..', 'python', 'annotate.py');

    // Spawn Python process
    const pythonProcess = spawn('python', [
      pythonScript,
      '--frame', fullFramePath,
      '--output', processedFramePath,
      '--points', pointsArg,
      '--clickType', clickType,
      '--objectClass', objectClass
    ]);

    pythonProcess.stdout.on('data', (data) => {
      console.log(`Python stdout: ${data}`);
    });

    pythonProcess.stderr.on('data', (data) => {
      console.error(`Python stderr: ${data}`);
    });

    pythonProcess.on('close', (code) => {
      if (code === 0) {
        // Return relative path for frontend
        const relativePath = processedFramePath.split(path.join(__dirname, '..'))[1].replace(/\\/g, '/');
        res.json({ processedImagePath: relativePath });
      } else {
        res.status(500).json({ error: "Python script failed" });
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error processing frame." });
  }
};