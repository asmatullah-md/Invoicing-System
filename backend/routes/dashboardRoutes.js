import express from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import { getDashboardAnalytics } from "../controllers/dashboardController.js";

const router = express.Router();

router.route("/analytics")
  .get(protect, authorizeRoles("Admin", "Manager", "Accountant","Staff"), getDashboardAnalytics);

export default router;