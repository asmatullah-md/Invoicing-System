import express from "express";
import {
  processStockMovement,
  getProductInventoryLogs,
} from "../controllers/inventoryController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * @openapi
 * /api/inventory/movement:
 *   post:
 *     summary: Stock In / Stock Adjustments
 *     tags:
 *       - Inventory Control
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - productId
 *               - transactionType
 *               - quantity
 *               - reason
 *             properties:
 *               productId:
 *                 type: string
 *                 example: "6a270e63afca50838f142400"
 *               warehouseName:
 *                 type: string
 *                 example: "Warehouse East"
 *               transactionType:
 *                 type: string
 *                 enum:
 *                   - Stock In
 *                   - Stock Out
 *                   - Adjustment
 *                 example: "Stock In"
 *               quantity:
 *                 type: number
 *                 example: 50
 *               reason:
 *                 type: string
 *                 enum:
 *                   - Supplier Purchase
 *                   - Customer Sale
 *                   - Damaged Goods
 *                   - Audit Correction
 *                   - Internal Use
 *                 example: "Supplier Purchase"
 *               notes:
 *                 type: string
 *                 example: "Bulk stock replenishment intake."
 *     responses:
 *       200:
 *         description: Stock balance modified successfully.
 *       500:
 *         description: Server Error.
 */
router
  .route("/movement")
  .post(protect, authorizeRoles("Admin", "Manager"), processStockMovement);

/**
 * @openapi
 * /api/inventory/logs/{productId}:
 *   get:
 *     summary: Stock Out Alert & Historical Audit Logs
 *     tags:
 *       - Inventory Control
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *         example: "6a270e63afca50838f142400"
 *     responses:
 *       200:
 *         description: Returns chronological tracking array logs.
 *       500:
 *         description: Server Error.
 */
router
  .route("/logs/:productId")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Staff"),
    getProductInventoryLogs,
  );

export default router;
