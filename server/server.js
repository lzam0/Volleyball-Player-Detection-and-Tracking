require('dotenv').config();
const express = require('express');
const cors = require ("cors");
const fs = require('fs');

// Routes
const fileRoutes = require('./routes/fileRoutes');
const uploadDir = process.env.UPLOAD_DIR

const app = express();

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Middleware front end communication
app.use(cors({
  origin: "http://localhost:5173", // frontend URL
  methods: ["GET", "POST"],
  credentials: true
}));

// Static folder to serve uploaded files
app.use("/storage", express.static("storage"));

app.use('/storage', express.static(uploadDir));

app.use("/upload", fileRoutes);

// Start Server
app.listen(5000, () => console.log("🛰️ Server running on port 5000 🛰️"));