import express from "express";
import {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  logoutUser,
} from "../controllers/userController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
const router = express.Router();

/**
 * @openapi
 * /api/users/register:
 *   post:
 *     summary: Register a new user account
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *               - role
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Abdullah"
 *               email:
 *                 type: string
 *                 example: "admin@ultimatecoder.in"
 *               password:
 *                 type: string
 *                 example: "SecurePass123!"
 *               role:
 *                 type: string
 *                 enum:
 *                   - Admin
 *                   - Manager
 *                   - Accountant
 *                   - Staff
 *                 example: "Admin"
 *     responses:
 *       201:
 *         description: User account created successfully.
 *       400:
 *         description: User already exists or validation failure.
 */
router.post("/register", registerUser);
/**
 * @openapi
 * /api/users/login:
 *   post:
 *     summary: User Login Authentication
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: "admin@ultimatecoder.in"
 *               password:
 *                 type: string
 *                 example: "SecurePass123!"
 *     responses:
 *       200:
 *         description: Authentication successful. Token returned.
 *       401:
 *         description: Invalid credentials matching signature.
 */
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/logout", logoutUser);

router.get("/admin-only", protect, authorizeRoles("Admin"), (req, res) => {
  res.status(200).json({ message: "Access granted: admin welcome" });
});

router.get(
  "/invoice-workspace",
  protect,
  authorizeRoles("Admin", "Manager", "Staff"),
  (req, res) => {
    res
      .status(200)
      .json({
        message:
          "Access granted: Workspace open for invoice manipulation operations.",
      });
  },
);

router.get(
  "/financial-reports",
  protect,
  authorizeRoles("Admin", "Accountant"),
  (req, res) => {
    res
      .status(200)
      .json({
        message:
          "Access granted: Financial statements and tax summaries loaded safely.",
      });
  },
);

export default router;
