const dotenv = require("dotenv");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");

dotenv.config();

class AuthController {
  static async login(req, res) {
    const { email, password } = req.body;

    try {
      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ message: 'Email or password is incorrect' });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ message: 'Password is incorrect' });
      }

      // Payload token making unique with login timestamp
      const tokenPayload = {
        user_id: user.user_id,
        email: user.email,
        loginAt: Date.now()
      };

      const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
        expiresIn: "1h"
      });

      // Set secure cookie
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 1000, // 1 hour
        path: "/"
      });

      console.log("User logged in:", token);

      return res.status(200).json({
        message: 'Login successful',
        token,
        user: {
          user_id: user.user_id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name
        }
      });

    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: 'Server error, please try again later' });
    }
  }

  static async signup(req, res) {
    const { email, password, firstName, lastName } = req.body;

    try {
      // Check if user already exists
      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists' });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user
      const newUser = await UserModel.insertUser(email, passwordHash);

      // Create profile
      await UserModel.insertProfile(newUser.user_id, firstName, lastName);

      // Payload for token
      const tokenPayload = {
        user_id: newUser.user_id,
        email: newUser.email,
        loginAt: Date.now()
      };

      const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
        expiresIn: "1h"
      });

      // Set cookie
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 1000,
        path: "/"
      });

      return res.status(201).json({
        message: 'Signup successful',
        token,
        user: {
          user_id: newUser.user_id,
          email: newUser.email,
          first_name: firstName,
          last_name: lastName
        }
      });

    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: 'Server error during signup' });
    }
  }

  // Logout method to clear the authentication cookie
  static logout(req, res) {
    console.log("User logged out");
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
    return res.status(200).json({
      message: "Logged out successfully"
    });
  }
}

module.exports = AuthController;
