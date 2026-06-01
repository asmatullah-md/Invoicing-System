import express from "express";
import {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} from "../controllers/customerController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post(
  "/",
  protect,
  authorizeRoles("Admin", "Manager", "Staff"),
  createCustomer,
);

router.get(
  "/",
  protect,
  authorizeRoles("Admin", "Manager", "Staff", "Accountant"),
  getCustomers,
);

router.get(
  "/:id",
  protect,
  authorizeRoles("Admin", "Manager", "Staff", "Accountant"),
  getCustomerById,
);

router.put(
  "/:id",
  protect,
  authorizeRoles("Admin", "Manager", "Staff"),
  updateCustomer,
);

router.delete(
  "/:id",
  protect,
  authorizeRoles("Admin", "Manager"),
  deleteCustomer,
);

export default router;
