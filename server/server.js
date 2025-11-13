require('dotenv').config();
const express = require('express');
const cors = require ("cors");
const path = require('path');

// Routes
const fileRoutes = require('./routes/fileRoutes');
const uploadDir = process.env.UPLOAD_DIR

const app = express();

// Middleware front end communication
app.use(cors({
  origin: "http://localhost:5173", // frontend URL
  methods: ["GET", "POST"],
  credentials: true
}));

// Static folder to serve uploaded files
app.use("/storage", express.static("storage"));

// Ensure upload directory exists
app.use('/storage', express.static(uploadDir));

// Serve files in the storage folder
app.use('/uploads', express.static(path.join(__dirname, 'storage')));
app.use('/results', express.static(path.join(__dirname, 'results')));


// Routes
app.use("/upload", fileRoutes);

// Start Server
app.listen(5000, () => console.log("🛰️ Server running on port 5000 🛰️"));