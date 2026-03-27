const express = require('express');
const cookieParser = require("cookie-parser");
const cors = require("cors");
const path = require('path');
const dotenv = require("dotenv");

dotenv.config();

const PORT = process.env.PORT;
const FRONTEND_URL = process.env.FRONTEND_URL;

// Routes
const authRoutes = require("./routes/auth");
const fileRoutes = require('./routes/files');
const videoRoutes = require("./routes/video");
const frameRoutes = require('./routes/frame');
const annotationRoutes = require("./routes/annotate");
const analysisRoutes = require("./routes/analysis");
const homographyRoutes = require("./routes/homography");
const dashboardRoutes = require("./routes/dashboard");

// Initialize express app
const app = express();

// Middleware front end communication
app.use(cors({
  origin: `${FRONTEND_URL}`,
  methods: ["GET", "POST", "DELETE"],
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Login Page Route
app.use("/api", authRoutes);

// Static folders
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "storage");
app.use("/storage", express.static(uploadDir));   // serve uploaded files
app.use("/results", express.static(path.join(__dirname, 'results'))); // results like processed frames

// File routes
app.use("/upload", fileRoutes);
app.use("/files", fileRoutes);
app.use("/video", videoRoutes);
app.use("/api/files", frameRoutes);

// Annotation & homography (more specific first)
app.use("/api/homography", homographyRoutes);
app.use("/api", annotationRoutes);

// Analysis
app.use("/analyse", analysisRoutes);

// Dashboard
app.use("/dashboard", dashboardRoutes);

// Start Server
app.listen(PORT, () => console.log(`🛰️ Server running on port ${PORT} 🛰️`));
