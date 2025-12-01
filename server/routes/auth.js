const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const AuthController = require("../controllers/authController");


// catch login post request
router.post("/login", AuthController.login);


// catch logout post request
router.post("/logout", AuthController.logout);

module.exports = router;




