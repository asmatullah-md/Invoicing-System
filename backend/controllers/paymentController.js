import Payment from "../models/paymentModel.js";
import Invoice from "../models/invoiceModel.js";
import mongoose from "mongoose";
import nodemailer from "nodemailer";

export const recordPayment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const {
      invoiceId,
      amountPaid,
      paymentMethod,
      transactionReference,
      notes,
    } = req.body;

    const invoice = await Invoice.findById(invoiceId).session(session);
    if (!invoice) {
      return res.status(404).json({ message: "Invoice document not found" });
    }
    if (invoice.status === "Paid" || invoice.status === "Cancelled") {
      return res.status(400).json({
        message: `Cannot apply funds against an invoice marked ${invoice.status}`,
      });
    }

    const previousPayments = await Payment.find({
      invoiceId,
      status: "Captured",
    }).session(session);
    const totalAlreadyPaid = previousPayments.reduce(
      (sum, p) => sum + p.amountPaid,
      0,
    );
    const remainingBalance = Number(
      (invoice.summary.grandTotal - totalAlreadyPaid).toFixed(2),
    );

    if (amountPaid > remainingBalance) {
      return res.status(400).json({
        message: `Overpayment Error. Incoming: Rs. ${amountPaid}, but remaining due balance is only Rs. ${remainingBalance}`,
      });
    }

    const payment = await Payment.create(
      [
        {
          invoiceId,
          amountPaid: Number(Number(amountPaid).toFixed(2)),
          paymentMethod,
          transactionReference,
          collectedBy: req.user._id,
          notes,
          status: "Captured",
        },
      ],
      { session },
    );

    const newTotalPaid = Number(
      totalAlreadyPaid + Number(amountPaid).toFixed(2),
    );

    if (newTotalPaid >= invoice.summary.grandTotal) {
      invoice.status = "Paid";
    } else {
      invoice.status = "Partially Paid";
    }
    await invoice.save({ session });
    await session.commitTransaction();
    session.endSession();
    return res.status(201).json({
      success: true,
      message: `Payment successfully captured. Current Status: ${invoice.status}`,
      payment: payment[0],
      balanceRemaining: Number(
        (invoice.summary.grandTotal - newTotalPaid).toFixed(2),
      ),
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({ message: error.message });
  }
};

export const getInvoicePaymentHistory = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const history = await Payment.find({ invoiceId })
      .sort({ createdAt: -1 }) // Sorting happens smoothly at the database index layer first
      .populate("collectedBy", "name email");

    return res
      .status(200)
      .json({ success: true, count: history.length, data: history });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const processPaymentRefund = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { paymentId } = req.params;

    const payment = await Payment.findById(paymentId).session(session);
    if (!payment)
      return res
        .status(404)
        .json({ message: "Target payment record not found." });
    if (payment.status === "Refunded")
      return res
        .status(400)
        .json({ message: "This receipt has already been reversed/refunded." });

    const invoice = await Invoice.findById(payment.invoiceId).session(session);
    if (!invoice)
      return res
        .status(404)
        .json({ message: "Associated invoice record missing." });

    // Mark payment log state as reversed permanently
    payment.status = "Refunded";
    await payment.save({ session });

    // Recalculate invoice allocation parameters
    const activePayments = await Payment.find({
      invoiceId: invoice._id,
      status: "Captured",
    }).session(session);
    const updatedTotalPaid = activePayments.reduce(
      (sum, p) => sum + p.amountPaid,
      0,
    );

    if (updatedTotalPaid === 0) {
      invoice.status = "Unpaid";
    } else {
      invoice.status = "Partially Paid";
    }

    await invoice.save({ session });
    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      success: true,
      message: "Transaction rolled back and invoice updated.",
      invoice,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({ message: error.message });
  }
};

export const triggerPaymentReminder = async (req, res) => {
  try {
    const { invoiceId } = req.params;
    const invoice = await Invoice.findById(invoiceId);
    if (!invoice)
      return res.status(404).json({ message: "Invoice data not found" });
    if (invoice.status === "Paid" || invoice.status === "Cancelled") {
      return res.status(400).json({
        message: `Cannot dispatch alerts for an invoice marked ${invoice.status}`,
      });
    }
    const previousPayments = await Payment.find({
      invoiceId: invoice._id,
      status: "Captured",
    });
    const totalPaid = previousPayments.reduce(
      (sum, p) => sum + p.amountPaid,
      0,
    );
    const balanceDue = Number(
      (invoice.summary.grandTotal - totalPaid).toFixed(2),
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

    const mailOptions = {
      from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,
      to:
        invoice.customer.customerId.email ||
        "accounts-payable@clientdomain.com", // Fallback text formatting
      subject: `⚠️ URGENT PAYMENT REMINDER: Invoice ${invoice.invoiceNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #c53030;">Payment Reminder</h2>
          <p>Dear Customer,</p>
          <p>This is an automated operational alert notice tracking outstanding balances against your account sequence line index ledger.</p>
          <table style="border-collapse: collapse; width: 100%; margin: 20px 0;">
            <tr style="background: #f7fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><b>Invoice Reference:</b></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${invoice.invoiceNumber}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><b>Grand Valuation Total:</b></td><td style="padding: 8px; border: 1px solid #e2e8f0;">Rs. ${invoice.summary.grandTotal}</td></tr>
            <tr style="background: #fffaf0;"><td style="padding: 8px; border: 1px solid #e2e8f0; color: #dd6b20;"><b>Outstanding Balance Due:</b></td><td style="padding: 8px; border: 1px solid #e2e8f0; color: #dd6b20;"><b>Rs. ${balanceDue}</b></td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><b>Due Date Limits:</b></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${new Date(invoice.dueDate).toLocaleDateString()}</td></tr>
          </table>
          <p>Please clear your outstanding balance fields immediately via corporate wire transfer infrastructure or by scanning the UPI attachment codes on your invoice document.</p>
          <p>Regards,<br>Finance & Billing Engine</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    return res.status(200).json({
      success: true,
      message: `Payment due warning reminder safely dispatched.`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// @desc    Retrieve all chronological transaction receipts across the company workspace
// @route   GET /api/payments
export const getAllPayments = async (req, res) => {
  try {
    const history = await Payment.find({})
      .sort({ createdAt: -1 })
      .populate({
        path: "invoiceId",
        select: "invoiceNumber summary customer" // Fetches parent invoice details
      })
      .populate("collectedBy", "name email");

    return res.status(200).json({ success: true, count: history.length, data: history });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};