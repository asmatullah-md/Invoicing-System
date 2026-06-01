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

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("reset-password", resetPassword);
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
