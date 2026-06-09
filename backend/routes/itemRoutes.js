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


/**
 * @openapi
 * /api/items:
 *   post:
 *     summary: Insert a new product item entry
 *     tags:
 *       - Items Catalog
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - hsnCode
 *               - price
 *               - gstRate
 *               - stock
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Legion X1 Carbon Gen 12"
 *               hsnCode:
 *                 type: string
 *                 example: "84713010"
 *               price:
 *                 type: number
 *                 example: 185000
 *               gstRate:
 *                 type: number
 *                 example: 18
 *               stock:
 *                 type: number
 *                 example: 150
 *               lowStockThreshold:
 *                 type: number
 *                 example: 10
 *     responses:
 *       201:
 *         description: Item created successfully.
 *       400:
 *         description: Validation error.
 *       500:
 *         description: Server Error.
 *
 *   get:
 *     summary: Fetch active structural catalog items
 *     tags:
 *       - Items Catalog
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of catalog items returned.
 *       500:
 *         description: Server Error.
 */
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
