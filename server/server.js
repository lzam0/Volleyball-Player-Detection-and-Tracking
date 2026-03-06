const express = require('express');
const cookieParser = require("cookie-parser");
const cors = require("cors");
const path = require('path');
const dotenv = require("dotenv");

dotenv.config();

// Routes
const authRoutes = require("./routes/auth");
const fileRoutes = require('./routes/fileRoutes');
const videoRoutes = require("./routes/videoRoutes");
const frameRoutes = require('./routes/frameRoutes');
const annotationRoutes = require("./routes/annotateRoutes");

// Initialize express app
const app = express();

// Middleware front end communication
app.use(cors({
  origin: "http://localhost:3000",
  methods: ["GET", "POST"],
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

// Routes
app.use("/upload", fileRoutes);
app.use("/video", videoRoutes);
app.use("/api/files", frameRoutes);
app.use("/api", annotationRoutes);

// Start Server
app.listen(5000, () => console.log(`🛰️ Server running on port ${process.env.PORT || 5000} 🛰️`));
