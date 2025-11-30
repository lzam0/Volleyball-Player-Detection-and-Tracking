const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const AuthController = require("../controllers/authController");
const UserModel = require("../models/userModel");


// catch login post request
router.post("/login", AuthController.login);


// catch logout post request
router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
  });
  res.json({ message: "Logged out successfully" });
});

module.exports = router;




