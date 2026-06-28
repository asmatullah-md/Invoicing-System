import express from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import {
  createInvoice,
  getInvoices,
  updateInvoice,
  cancelInvoice,
  getGstSummaryReport,
  getB2BExportLedger,
  downloadInvoicePDF,
  shareInvoiceViaEmail,
  setupRecurringInvoiceTemplate,
  fetchIncomingEmails,
  updateCompanySettings
} from "../controllers/invoiceController.js";

const router = express.Router();

/**
 * @openapi
 * /api/invoices:
 *   post:
 *     summary: Process and compile a baseline custom Tax Invoice
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customerId
 *               - itemsInput
 *               - dueDate
 *             properties:
 *               customerId:
 *                 type: string
 *                 example: "6a2083cb15983efc20ddf9b7"
 *               dueDate:
 *                 type: string
 *                 example: "2026-07-15"
 *               itemsInput:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: string
 *                       example: "6a270e63afca50838f142400"
 *                     quantity:
 *                       type: number
 *                       example: 2
 *     responses:
 *       201:
 *         description: Invoice processed cleanly.
 *       500:
 *         description: Server Error.
 *
 *   get:
 *     summary: Gather summary profiles for all system invoices
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Array of all invoice data profiles returned.
 *       500:
 *         description: Server Error.
 */
router
  .route("/")
  .post(protect, authorizeRoles("Admin", "Manager"), createInvoice) // Standard staff roles are blocked from minting financial debt ledgers
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Staff", "Accountant"),
    getInvoices,
  );

/**
 * @openapi
 * /api/invoices/reports/gst-summary:
 *   get:
 *     summary: Generate GST Summary Report
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: GST summary report generated successfully.
 *       500:
 *         description: Server Error.
 */
router
  .route("/reports/gst-summary")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant"),
    getGstSummaryReport,
  );

/**
 * @openapi
 * /api/invoices/reports/b2b-export:
 *   get:
 *     summary: Export B2B GST Ledger Data
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: B2B export ledger generated successfully.
 *       500:
 *         description: Server Error.
 */
router
  .route("/reports/b2b-export")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant"),
    getB2BExportLedger,
  );
/**
 * @openapi
 * /api/invoices/{id}:
 *   put:
 *     summary: Modify parameters of an existing unpaid invoice
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               dueDate:
 *                 type: string
 *                 example: "2026-08-01"
 *     responses:
 *       200:
 *         description: Invoice updated successfully.
 *       500:
 *         description: Server Error.
 */
router
  .route("/:id")
  .put(protect, authorizeRoles("Admin", "Manager"), updateInvoice);

/**
 * @openapi
 * /api/invoices/{id}/cancel:
 *   patch:
 *     summary: Set an invoice state flag to Cancelled
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Invoice status successfully flipped to Cancelled.
 *       500:
 *         description: Server Error.
 */
router
  .route("/:id/cancel")
  .patch(protect, authorizeRoles("Admin", "Manager"), cancelInvoice);

/**
 * @openapi
 * /api/invoices/{id}/download:
 *   get:
 *     summary: Download Invoice PDF
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: PDF file generated successfully.
 *       404:
 *         description: Invoice not found.
 *       500:
 *         description: Server Error.
 */
router
  .route("/:id/download")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant", "Staff"),
    downloadInvoicePDF,
  );

/**
 * @openapi
 * /api/invoices/{id}/share-email:
 *   post:
 *     summary: Share Invoice via Email
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - recipientEmail
 *             properties:
 *               recipientEmail:
 *                 type: string
 *                 example: "customer@gmail.com"
 *     responses:
 *       200:
 *         description: Invoice emailed successfully.
 *       500:
 *         description: Server Error.
 */
router
  .route("/:id/share-email")
  .post(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant"),
    shareInvoiceViaEmail,
  );

/**
 * @openapi
 * /api/invoices/recurring/setup:
 *   post:
 *     summary: Configure Recurring Invoice Template
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customerId
 *               - frequency
 *               - itemsInput
 *             properties:
 *               customerId:
 *                 type: string
 *                 example: "6a2083cb15983efc20ddf9b7"
 *               frequency:
 *                 type: string
 *                 enum:
 *                   - Monthly
 *                   - Quarterly
 *                   - Annually
 *                 example: "Monthly"
 *               itemsInput:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     productId:
 *                       type: string
 *                       example: "6a270e63afca50838f142400"
 *                     quantity:
 *                       type: number
 *                       example: 1
 *     responses:
 *       201:
 *         description: Recurring invoice template configured.
 *       500:
 *         description: Server Error.
 */
router
  .route("/recurring/setup")
  .post(
    protect,
    authorizeRoles("Admin", "Manager"),
    setupRecurringInvoiceTemplate,
  );

/**
 * @openapi
 * /api/invoices/mail/inbox:
 *   get:
 *     summary: Synchronize Incoming Email Inbox
 *     tags:
 *       - Invoices Core
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Inbox synchronized successfully.
 *       500:
 *         description: Server Error.
 */
router
  .route("/mail/inbox")
  .get(protect, authorizeRoles("Admin", "Manager"), fetchIncomingEmails);
export default router;

router.route("/settings/configure")
  .put(protect, authorizeRoles("Admin"), updateCompanySettings);