const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const AuthController = require("../controllers/authController");
const authenticateToken = require("../middleware/authMiddleware");

// catch login post request
router.post("/login", AuthController.login);


// catch logout post request
router.post("/logout", AuthController.logout);

// Get current logged-in user (checks cookie)
router.get("/me", authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;




