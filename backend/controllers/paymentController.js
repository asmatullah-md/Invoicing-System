import Payment from "../models/paymentModel.js";
import Invoice from "../models/invoiceModel.js";
import { pool } from "../config/db.js";
import nodemailer from "nodemailer";

export const recordPayment = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const {
      invoiceId,
      amountPaid,
      paymentMethod,
      transactionReference,
      notes,
    } = req.body;

    await connection.beginTransaction();

    // Get invoice and lock it for this transaction
    const invoice = await Invoice.findByIdForUpdate(invoiceId, connection);

    if (!invoice) {
      await connection.rollback();
      return res.status(404).json({
        message: "Invoice document not found",
      });
    }

    if (invoice.status === "Paid" || invoice.status === "Cancelled") {
      await connection.rollback();
      return res.status(400).json({
        message: `Cannot apply funds against an invoice marked ${invoice.status}`,
      });
    }

    // Get all captured payments and lock them
    const previousPayments = await Payment.findCapturedPayments(
      invoiceId,
      connection
    );

    const totalAlreadyPaid = previousPayments.reduce(
      (sum, payment) => sum + Number(payment.amount_paid),
      0
    );

    const paymentAmount = Number(Number(amountPaid).toFixed(2));

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      await connection.rollback();
      return res.status(400).json({
        message: "Payment amount must be greater than zero",
      });
    }

    const remainingBalance = Number(
      (Number(invoice.summary.grandTotal) - totalAlreadyPaid).toFixed(2)
    );

    if (paymentAmount > remainingBalance) {
      await connection.rollback();
      return res.status(400).json({
        message: `Overpayment Error. Incoming: Rs. ${paymentAmount}, but remaining due balance is only Rs. ${remainingBalance}`,
      });
    }

    // Create payment
    const payment = await Payment.create(
      {
        invoiceId,
        amountPaid: paymentAmount,
        paymentMethod,
        transactionReference,
        collectedBy: req.user.id,
        notes,
        status: "Captured",
      },
      connection
    );

    const newTotalPaid = Number(
      (totalAlreadyPaid + paymentAmount).toFixed(2)
    );

    // Update invoice status
    let newStatus;

    if (newTotalPaid >= Number(invoice.summary.grandTotal)) {
      newStatus = "Paid";
    } else {
      newStatus = "Partially Paid";
    }

    await Invoice.updateStatus(invoiceId, newStatus, connection);

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: `Payment successfully captured. Current Status: ${newStatus}`,
      payment,
      balanceRemaining: Number(
        (Number(invoice.summary.grandTotal) - newTotalPaid).toFixed(2)
      ),
    });
  } catch (error) {
    await connection.rollback();

    console.error("Record payment error:", error);

    return res.status(500).json({
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

export const getInvoicePaymentHistory = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const history = await Payment.findByInvoiceId(invoiceId);

    return res.status(200).json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error) {
    console.error("Payment history error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

export const processPaymentRefund = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { paymentId } = req.params;

    await connection.beginTransaction();

    // Find payment
    const payment = await Payment.findById(paymentId, connection);

    if (!payment) {
      await connection.rollback();
      return res.status(404).json({
        message: "Target payment record not found.",
      });
    }

    if (payment.status === "Refunded") {
      await connection.rollback();
      return res.status(400).json({
        message: "This receipt has already been reversed/refunded.",
      });
    }

    // Lock invoice
    const invoice = await Invoice.findByIdForUpdate(
      payment.invoiceId,
      connection
    );

    if (!invoice) {
      await connection.rollback();
      return res.status(404).json({
        message: "Associated invoice record missing.",
      });
    }

    // Mark payment as refunded
    await Payment.updateStatus(paymentId, "Refunded", connection);

    // Recalculate captured payments
    const activePayments = await Payment.findCapturedPayments(
      payment.invoiceId,
      connection
    );

    const updatedTotalPaid = activePayments.reduce(
      (sum, p) => sum + Number(p.amount_paid),
      0
    );

    let newStatus;

    if (updatedTotalPaid === 0) {
      newStatus = "Unpaid";
    } else if (updatedTotalPaid >= Number(invoice.summary.grandTotal)) {
      newStatus = "Paid";
    } else {
      newStatus = "Partially Paid";
    }

    await Invoice.updateStatus(
      payment.invoiceId,
      newStatus,
      connection
    );

    await connection.commit();

    // Fetch updated invoice after commit
    const updatedInvoice = await Invoice.findById(payment.invoiceId);

    return res.status(200).json({
      success: true,
      message: "Transaction rolled back and invoice updated.",
      invoice: updatedInvoice,
    });
  } catch (error) {
    await connection.rollback();

    console.error("Payment refund error:", error);

    return res.status(500).json({
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

export const triggerPaymentReminder = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const invoice = await Invoice.findById(invoiceId);

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice data not found",
      });
    }

    if (invoice.status === "Paid" || invoice.status === "Cancelled") {
      return res.status(400).json({
        message: `Cannot dispatch alerts for an invoice marked ${invoice.status}`,
      });
    }

    const previousPayments = await Payment.findByInvoiceId(
      invoiceId,
      "Captured"
    );

    const totalPaid = previousPayments.reduce(
      (sum, payment) => sum + Number(payment.amountPaid),
      0
    );

    const balanceDue = Number(
      (Number(invoice.summary.grandTotal) - totalPaid).toFixed(2)
    );

    const transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      secure: true,
      auth: {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
      },
    });

    const customerEmail = invoice.customer?.email;

    const mailOptions = {
      from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,
      to: customerEmail || "accounts-payable@clientdomain.com",
      subject: `⚠️ URGENT PAYMENT REMINDER: Invoice ${invoice.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #c53030;">Payment Reminder</h2>

          <p>Dear Customer,</p>

          <p>
            This is an automated payment reminder for your outstanding invoice.
          </p>

          <table style="border-collapse: collapse; width: 100%; margin: 20px 0;">
            <tr style="background: #f7fafc;">
              <td style="padding: 8px; border: 1px solid #e2e8f0;">
                <b>Invoice Reference:</b>
              </td>
              <td style="padding: 8px; border: 1px solid #e2e8f0;">
                ${invoice.invoiceNumber}
              </td>
            </tr>

            <tr>
              <td style="padding: 8px; border: 1px solid #e2e8f0;">
                <b>Grand Total:</b>
              </td>
              <td style="padding: 8px; border: 1px solid #e2e8f0;">
                Rs. ${invoice.summary.grandTotal}
              </td>
            </tr>

            <tr style="background: #fffaf0;">
              <td style="padding: 8px; border: 1px solid #e2e8f0; color: #dd6b20;">
                <b>Outstanding Balance:</b>
              </td>
              <td style="padding: 8px; border: 1px solid #e2e8f0; color: #dd6b20;">
                <b>Rs. ${balanceDue}</b>
              </td>
            </tr>

            <tr>
              <td style="padding: 8px; border: 1px solid #e2e8f0;">
                <b>Due Date:</b>
              </td>
              <td style="padding: 8px; border: 1px solid #e2e8f0;">
                ${new Date(invoice.dueDate).toLocaleDateString()}
              </td>
            </tr>
          </table>

          <p>
            Please clear your outstanding balance as soon as possible.
          </p>

          <p>
            Regards,<br>
            Finance & Billing Engine
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    return res.status(200).json({
      success: true,
      message: "Payment due warning reminder safely dispatched.",
    });
  } catch (error) {
    console.error("Payment reminder error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// @desc    Retrieve all transaction receipts
// @route   GET /api/payments
export const getAllPayments = async (req, res) => {
  try {
    const history = await Payment.findAll();

    return res.status(200).json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error) {
    console.error("Get all payments error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};