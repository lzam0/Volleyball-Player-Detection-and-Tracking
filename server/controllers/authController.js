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
