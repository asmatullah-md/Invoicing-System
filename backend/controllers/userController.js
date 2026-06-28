import User from "../models/userModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// Temporary in-memory cache for OTP tracking
const otpCache = new Map();

// Helper: Generate JWT Token (Session Management)
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" });
};

// @desc    Register a new user with password encryption
// @route   POST /api/users/register
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Password Encryption
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Secure Login & Session Generation
// @route   POST /api/users/login
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Password Reset - Request Email OTP via Resend
// @route   POST /api/users/forgot-password
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res
        .status(404)
        .json({ message: "User with this email does not exist" });
    }

    // Generate 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 Minutes expiry boundary

    // Store OTP in local memory map cache
    otpCache.set(email, { otp, expiresAt });

    // Send transaction email using Resend API
    const transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      secure: Number(process.env.MAIL_PORT) === 465, // True if port 465 SSL, false for others
      auth: {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
      },
    });

    const mailOptions = {
      from: `"${process.env.MAIL_FROM_NAME || "BillSync Suite"}" <${process.env.MAIL_FROM_ADDRESS}>`,
      to: email,
      subject: "🛡️ Your Password Reset OTP - BillSync.",
      html: `
        <div style="font-family: sans-serif; padding: 30px; background: #faf9f6; color: #1c1a17; border-radius: 8px; max-width: 500px; margin: 0 auto; border: 1px solid #e3e0d5;">
          <h2 style="font-size: 22px; font-weight: 700; color: #1c1a17; margin-bottom: 6px;">Password Reset Request</h2>
          <p style="font-size: 14px; color: #4a453e; margin-top: 0;">You requested a recovery check security clearance for your BillSync account.</p>
          <p style="font-size: 13px; font-weight: 600; color: #706658; uppercase tracking-wider; margin-bottom: 10px;">Your verification check OTP key is:</p>
          <div style="background: #ffffff; border: 1px solid #e3e0d5; padding: 18px; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; text-align: center; border-radius: 6px; color: #1c1a17; margin: 15px 0; box-shadow: 0 1px 3px rgba(0,0,0,0.02);">
            ${otp}
          </div>
          <p style="color: #706658; font-size: 12px; line-height: 1.5; margin-top: 20px;">
            This security clearance code is strictly valid for <strong>10 minutes</strong>. If you did not execute this request, you can safely ignore this automated transmission.
          </p>
        </div>
      `,
    };

    // Dispatch the email
    await transporter.sendMail(mailOptions);

    res
      .status(200)
      .json({ message: "OTP sent successfully to your email address" });
  } catch (error) {
    console.error("❌ Nodemailer Recovery System Error:", error.message);
    res
      .status(500)
      .json({ message: `Email dispatch failed: ${error.message}` });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const record = otpCache.get(email);
    if (!record) {
      return res
        .status(400)
        .json({ message: "No OTP request found for this email" });
    }

    if (Date.now() > record.expiresAt) {
      otpCache.delete(email);
      return res.status(400).json({ message: "OTP has expired" });
    }

    if (record.otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP code" });
    }

    const user = await User.findOne({ email });
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    // Clear OTP entry from cache memory
    otpCache.delete(email);

    res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const logoutUser = async (req, res) => {
  res.status(200).json({
    message:
      "Logged out successfully. Securely clear your token from client storage.",
  });
};
