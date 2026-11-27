import User from "../models/userModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

console.log("JWT SECRET LOADED:", !!process.env.JWT_SECRET);

// Temporary in-memory cache for OTP tracking
const otpCache = new Map();

// Helper: Generate JWT Token
const generateToken = (id) => {
  // console.log("🔥 generateToken() called");
  // console.log("JWT_SECRET inside generateToken:", !!process.env.JWT_SECRET);
  // console.log("JWT_SECRET length:", process.env.JWT_SECRET?.length);

  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
};

// @desc    Register a new user
// @route   POST /api/users/register
export const registerUser = async (req, res) => {
  console.log("🔥 REGISTER ROUTE REACHED");
  console.log("Request body:", req.body);

  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    // Check if user already exists
    const userExists = await User.findByEmail(email);

    if (userExists) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    // Password encryption
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || "Staff",
    });

    // Registration does NOT generate JWT
    return res.status(201).json({
      message: "User registered successfully",
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

  } catch (error) {
    console.error("❌ Register error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// @desc    Secure Login & Session Generation
// @route   POST /api/users/login
export const loginUser = async (req, res) => {
  console.log("🔥 LOGIN ROUTE REACHED");
  console.log("Request body:", req.body);

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    console.log("📧 Login email:", email);

    const user = await User.findByEmail(email);

    console.log("👤 User found:", !!user);

    if (!user) {
      console.log("❌ User does not exist");

      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: "User account is inactive",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      console.log("❌ Password does not match");

      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    console.log("✅ Password matched");

    res.status(200).json({
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user.id),
    });
  } catch (error) {
    console.error("❌ Login error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// @desc    Password Reset - Request Email OTP
// @route   POST /api/users/forgot-password
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User with this email does not exist",
      });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    const expiresAt = Date.now() + 10 * 60 * 1000;

    otpCache.set(email.toLowerCase().trim(), {
      otp,
      expiresAt,
    });

    const transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      secure: Number(process.env.MAIL_PORT) === 465,
      auth: {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
      },
    });

    const mailOptions = {
      from: `"${process.env.MAIL_FROM_NAME || "BillSync Suite"}" <${process.env.MAIL_FROM_ADDRESS}>`,
      to: email,
      subject: "🛡️ Your Password Reset OTP - BillSync",
      html: `
        <div style="font-family: sans-serif; padding: 30px; background: #faf9f6; color: #1c1a17; border-radius: 8px; max-width: 500px; margin: 0 auto; border: 1px solid #e3e0d5;">
          <h2>Password Reset Request</h2>

          <p>
            You requested a password reset for your BillSync account.
          </p>

          <p>
            Your verification OTP is:
          </p>

          <div style="background: #ffffff; border: 1px solid #e3e0d5; padding: 18px; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; text-align: center; border-radius: 6px;">
            ${otp}
          </div>

          <p>
            This OTP is valid for 10 minutes.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({
      message: "OTP sent successfully to your email address",
    });
  } catch (error) {
    console.error(
      "❌ Nodemailer Recovery System Error:",
      error.message
    );

    res.status(500).json({
      message: `Email dispatch failed: ${error.message}`,
    });
  }
};

// @desc    Reset password
// @route   POST /api/users/reset-password
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const normalizedEmail = email?.toLowerCase().trim();

    const record = otpCache.get(normalizedEmail);

    if (!record) {
      return res.status(400).json({
        message: "No OTP request found for this email",
      });
    }

    if (Date.now() > record.expiresAt) {
      otpCache.delete(normalizedEmail);

      return res.status(400).json({
        message: "OTP has expired",
      });
    }

    if (record.otp !== otp) {
      return res.status(400).json({
        message: "Invalid OTP code",
      });
    }

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const salt = await bcrypt.genSalt(10);

    const hashedPassword = await bcrypt.hash(
      newPassword,
      salt
    );

    await User.update(user.id, {
      password: hashedPassword,
    });

    otpCache.delete(normalizedEmail);

    res.status(200).json({
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("❌ Reset password error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// @desc    Logout user
// @route   POST /api/users/logout
export const logoutUser = async (req, res) => {
  res.status(200).json({
    message:
      "Logged out successfully. Securely clear your token from client storage.",
  });
};