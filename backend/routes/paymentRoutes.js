import express from 'express';
import { recordPayment,getInvoicePaymentHistory,processPaymentRefund,triggerPaymentReminder } from '../controllers/paymentController.js';
import { protect,authorizeRoles } from '../middleware/authMiddleware.js';
const router = express.Router();


router.route("/record").post(protect,authorizeRoles("Admin","Manager","Accountant"),recordPayment);

router.route("/history/:invoiceId").get(protect,authorizeRoles("Admin","Manager","Accountant","Staff"),getInvoicePaymentHistory);

router.route("/refund/:paymentId")
  .post(protect, authorizeRoles("Admin", "Manager"), processPaymentRefund);

router.route("/reminder/:invoiceId")
  .post(protect, authorizeRoles("Admin", "Manager", "Accountant"), triggerPaymentReminder);

export default router;