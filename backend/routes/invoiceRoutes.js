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
} from "../controllers/invoiceController.js";

const router = express.Router();

router
  .route("/")
  .post(protect, authorizeRoles("Admin", "Manager"), createInvoice) // Standard staff roles are blocked from minting financial debt ledgers
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Staff", "Accountant"),
    getInvoices,
  );

router
  .route("/reports/gst-summary")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant"),
    getGstSummaryReport,
  );

router
  .route("/reports/b2b-export")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant"),
    getB2BExportLedger,
  );

router
  .route("/:id")
  .put(protect, authorizeRoles("Admin", "Manager"), updateInvoice);

router
  .route("/:id/cancel")
  .patch(protect, authorizeRoles("Admin", "Manager"), cancelInvoice);

router
  .route("/:id/download")
  .get(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant", "Staff"),
    downloadInvoicePDF,
  );
router
  .route("/:id/share-email")
  .post(
    protect,
    authorizeRoles("Admin", "Manager", "Accountant"),
    shareInvoiceViaEmail,
  );
router
  .route("/recurring/setup")
  .post(
    protect,
    authorizeRoles("Admin", "Manager"),
    setupRecurringInvoiceTemplate,
  );

  router.route("/mail/inbox").get(protect,authorizeRoles("Admin","Manager"),fetchIncomingEmails)
export default router;
