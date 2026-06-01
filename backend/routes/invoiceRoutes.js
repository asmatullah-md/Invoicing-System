import express from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

import {
  createInvoice,
  getInvoices,
} from "../controllers/invoiceController.js";
const router = express.Router();

router.get("/", authorizeRoles("Admin", "Manager", "Accountant"), getInvoices);
router.post(
  "/",
  protect,
  authorizeRoles("Admin", "Manager", "Staff"),
  createInvoice,
);
export default router;
