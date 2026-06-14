import express from "express";
import {
  recordPayment,
  getInvoicePaymentHistory,
  processPaymentRefund,
  triggerPaymentReminder,
  getAllPayments
} from "../controllers/paymentController.js";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
const router = express.Router();

router
  .route("/")
  .get(protect, authorizeRoles("Admin", "Manager", "Accountant"), getAllPayments);
/**
 * @openapi
 * /api/payments/record:
 *   post:
 *     summary: Append incoming capital payment receipts against dynamic ledger points
 *     tags:
 *       - Payment Ledger
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - invoiceId
 *               - amountPaid
 *               - paymentMethod
 *             properties:
 *               invoiceId:
 *                 type: string
 *                 example: "6a23e44c8f098f609e9caf32"
 *               amountPaid:
 *                 type: number
 *                 example: 50000
 *               paymentMethod:
 *                 type: string
 *                 enum:
 *                   - Cash
 *                   - NEFT
 *                   - RTGS
 *                   - IMPS
 *                   - UPI
 *                   - Cheque
 *                 example: "NEFT"
 *               transactionReference:
 *                 type: string
 *                 example: "TXN100234901AXIS"
 *               notes:
 *                 type: string
 *                 example: "Partial installment collection clear trace."
 *     responses:
 *       201:
 *         description: Payment transaction mapped. Parent invoice metrics adjusted atomically.
 *       500:
 *         description: Server Error.
 */
router
  .route("/record")
  .post(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant"),
    recordPayment,
  );

/**
 * @openapi
 * /api/payments/history/{invoiceId}:
 *   get:
 *     summary: Retrieve chronological transaction logs for a targeted Invoice ID
 *     tags:
 *       - Payment Ledger
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Historical trace list tracking balances returned successfully.
 *       404:
 *         description: Invoice not found.
 *       500:
 *         description: Server Error.
 */
router
  .route("/history/:invoiceId")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant", "Staff"),
    getInvoicePaymentHistory,
  );


/**
 * @openapi
 * /api/payments/refund/{paymentId}:
 *   post:
 *     summary: Process Refund Reversal Pipeline
 *     tags:
 *       - Payment Ledger
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: paymentId
 *         required: true
 *         schema:
 *           type: string
 *         example: "6a271166f2ee2270cb492823"
 *     responses:
 *       200:
 *         description: Transaction rolled back and parent invoice updated.
 *       400:
 *         description: Receipt has already been reversed or refunded.
 *       404:
 *         description: Target payment or associated invoice record missing.
 *       500:
 *         description: Server Error.
 */
router
  .route("/refund/:paymentId")
  .post(protect, authorizeRoles("Admin", "Manager"), processPaymentRefund);


/**
 * @openapi
 * /api/payments/reminder/{invoiceId}:
 *   post:
 *     summary: Trigger Outbound Payment Reminder Alert
 *     tags:
 *       - Payment Ledger
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: invoiceId
 *         required: true
 *         schema:
 *           type: string
 *         example: "6a23e44c8f098f609e9caf32"
 *     responses:
 *       200:
 *         description: Payment due warning reminder email safely dispatched.
 *       400:
 *         description: Invoice is already fully paid or cancelled.
 *       404:
 *         description: Target invoice documentation profile not found.
 *       500:
 *         description: Server Error.
 */
router
  .route("/reminder/:invoiceId")
  .post(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant"),
    triggerPaymentReminder,
  );

export default router;
