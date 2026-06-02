import express from "express";

import {
  createItem,
  getItemById,
  getItems,
  updateItem,
  deleteItem,
  testStockAdjustment
} from "../controllers/itemController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
const router = express.Router();

router
  .route("/")
  .post(protect, authorizeRoles("Admin", "Manager"), createItem)
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Staff", "Accountant"),
    getItems,
  );//only manager can add items

// router.route("/adjust-stock")
//   .post(protect, authorizeRoles("Admin", "Manager"), testStockAdjustment);


router
  .route("/:id")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Staff", "Accountant"),
    getItemById,
  )
  .put(protect, authorizeRoles("Admin", "Manager"), updateItem)
  .delete(protect, authorizeRoles("Admin"), deleteItem); // High risk

export default router;
