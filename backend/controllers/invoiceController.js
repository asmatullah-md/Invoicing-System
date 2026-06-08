import Invoice from "../models/invoiceModel.js";
import Customer from "../models/customerModel.js";
import mongoose from "mongoose";
import Item from "../models/itemModel.js";
import { adjustStockLevels } from "./itemController.js";
import { generateInvoicePDF } from "../utils/pdfGenerator.js";
import { Resend } from "resend";
import cron from "node-cron";
import nodemailer from "nodemailer";
import { ImapFlow } from "imapflow";

// 🏢 Set this to the legal STATE name for accurate GST logic evaluations
const COMPANY_STATE = "West Bengal";

export const createInvoice = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { customerId, itemsInput, dueDate } = req.body;
    if (!itemsInput || !Array.isArray(itemsInput) || itemsInput.length === 0) {
      return res
        .status(400)
        .json({ message: "Please provide an itemsInput array." });
    }

    const customerProfile =
      await Customer.findById(customerId).session(session);
    if (!customerProfile) {
      return res.status(404).json({ message: "Customer profile not found." });
    }

    const isSameState =
      customerProfile.billingAddress.state.trim().toLowerCase() ===
      COMPANY_STATE.trim().toLowerCase();

    let totalTaxableAmount = 0;
    let totalCGST = 0;
    let totalSGST = 0;
    let totalIGST = 0;
    let totalGST = 0;
    let processedItems = [];
    let stockAdjustmentList = [];

    // ✅ FIX 1 & 2: Loop now encapsulates all line-item processing logic cleanly
    for (const inputItem of itemsInput) {
      const product = await Item.findById(inputItem.productId).session(session); // Fixed typo from inputItems to inputItem

      if (!product) {
        throw new Error(
          `Product with ID ${inputItem.productId} was not found in catalog.`,
        );
      }

      const quantity = Number(inputItem.quantity);
      const taxableAmount = Number((product.price * quantity).toFixed(2));
      const gstAmount = Number(
        (taxableAmount * (product.gstRate / 100)).toFixed(2),
      );
      const totalAmount = Number((taxableAmount + gstAmount).toFixed(2));

      let cgst = 0,
        sgst = 0,
        igst = 0;

      if (isSameState) {
        cgst = Number((gstAmount / 2).toFixed(2));
        sgst = Number((gstAmount / 2).toFixed(2));
        totalCGST += cgst;
        totalSGST += sgst;
      } else {
        igst = gstAmount;
        totalIGST += igst;
      }

      totalTaxableAmount += taxableAmount;
      totalGST += gstAmount;

      processedItems.push({
        productId: product._id,
        name: product.name,
        hsnCode: product.hsnCode,
        quantity,
        price: product.price,
        gstRate: product.gstRate,
        taxableAmount,
        gstAmount,
        totalAmount,
      });

      stockAdjustmentList.push({
        productId: product._id,
        quantity,
      });
    } // Loop safely ends here after processing ALL items entirely

    // ✅ FIX 3: Named this variable grandTotal to match the schema generation layout below
    const grandTotal = Number((totalTaxableAmount + totalGST).toFixed(2));

    // Run stock adjustments atomically inside the transaction session wrapper
    await adjustStockLevels(stockAdjustmentList, session);

    // ✅ FIX 4: Aligned variable casings cleanly (lowercase 's')
    const uniqueTimestamp = Date.now().toString().slice(-6);
    const invoiceNumber = `INV-${customerProfile.gstin.slice(0, 4)}-${uniqueTimestamp}`;

    const invoice = await Invoice.create(
      [
        {
          invoiceNumber,
          customer: {
            customerId: customerProfile._id,
            name: customerProfile.name,
            gstin: customerProfile.gstin,
            state: customerProfile.billingAddress.state,
          },
          items: processedItems,
          summary: {
            totalTaxableAmount: Number(totalTaxableAmount.toFixed(2)),
            totalCGST: Number(totalCGST.toFixed(2)),
            totalSGST: Number(totalSGST.toFixed(2)),
            totalIGST: Number(totalIGST.toFixed(2)),
            totalGST: Number(totalGST.toFixed(2)),
            grandTotal: Number(grandTotal.toFixed(2)),
          },
          dueDate: new Date(dueDate),
        },
      ],
      { session },
    );

    await session.commitTransaction();
    session.endSession();

    res.status(201).json(invoice[0]);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all company invoices ordered natively by creation date
// @route   GET /api/invoices
export const getInvoices = async (req, res) => {
  try {
    const { status } = req.query;
    let query = {};
    if (status) query.status = status;

    // ✅ FIX 6: Replaced broken .toSorted() array hook with Mongoose native database .sort()
    const invoices = await Invoice.find(query).sort({ createdAt: -1 });
    res.status(200).json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateInvoice = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const { itemsInput, dueDate, status } = req.body;

    // 1. Fetch current invoice state
    const existingInvoice = await Invoice.findById(id).session(session);
    if (!existingInvoice) {
      return res.status(404).json({ message: "Invoice record not found." });
    }

    if (existingInvoice.status === "Cancelled") {
      return res
        .status(400)
        .json({ message: "Cannot edit an invoice that has been cancelled." });
    }

    // 🏢 Use your anchor state for comparison
    const COMPANY_STATE = "West Bengal";

    // 2. STEP A: Rollback old inventory stocks before applying updates
    for (const oldItem of existingInvoice.items) {
      await Item.findByIdAndUpdate(
        oldItem.productId,
        { $inc: { stock: oldItem.quantity } },
        { session },
      );
    }

    // 3. STEP B: Process new incoming line items (if provided)
    let processedItems = existingInvoice.items;
    let totalTaxableAmount = existingInvoice.summary.totalTaxableAmount;
    let totalCGST = existingInvoice.summary.totalCGST;
    let totalSGST = existingInvoice.summary.totalSGST;
    let totalIGST = existingInvoice.summary.totalIGST;
    let totalGST = existingInvoice.summary.totalGST;
    let grandTotal = existingInvoice.summary.grandTotal;

    if (itemsInput && Array.isArray(itemsInput) && itemsInput.length > 0) {
      // Re-evaluate customer's billing location rules
      const customerProfile = await Customer.findById(
        existingInvoice.customer.customerId,
      ).session(session);
      const isSameState =
        customerProfile.billingAddress.state.trim().toLowerCase() ===
        COMPANY_STATE.trim().toLowerCase();

      // Reset accumulators for full re-calculation
      totalTaxableAmount = 0;
      totalCGST = 0;
      totalSGST = 0;
      totalIGST = 0;
      totalGST = 0;
      processedItems = [];

      for (const inputItem of itemsInput) {
        const product = await Item.findById(inputItem.productId).session(
          session,
        );
        if (!product) {
          throw new Error(
            `Product with ID ${inputItem.productId} was not found.`,
          );
        }

        const quantity = Number(inputItem.quantity);

        // Crucial Safety Guard: Check if available warehouse stock can fulfill request
        // (Note: stock has already been incremented by old quantities above)
        if (product.stock < quantity) {
          throw new Error(
            `Inadequate stock for ${product.name}. Available: ${product.stock}, Requested: ${quantity}`,
          );
        }

        const taxableAmount = Number((product.price * quantity).toFixed(2));
        const gstAmount = Number(
          (taxableAmount * (product.gstRate / 100)).toFixed(2),
        );
        const totalAmount = Number((taxableAmount + gstAmount).toFixed(2));

        let cgst = 0,
          sgst = 0,
          igst = 0;
        if (isSameState) {
          cgst = Number((gstAmount / 2).toFixed(2));
          sgst = Number((gstAmount / 2).toFixed(2));
          totalCGST += cgst;
          totalSGST += sgst;
        } else {
          igst = gstAmount;
          totalIGST += igst;
        }

        totalTaxableAmount += taxableAmount;
        totalGST += gstAmount;

        processedItems.push({
          productId: product._id,
          name: product.name,
          hsnCode: product.hsnCode,
          quantity,
          price: product.price,
          gstRate: product.gstRate,
          taxableAmount,
          gstAmount,
          totalAmount,
        });

        // STEP C: Deduct the new structural inventory counts immediately
        product.stock -= quantity;
        await product.save({ session });
      }
      grandTotal = Number((totalTaxableAmount + totalGST).toFixed(2));
    }

    // 4. Save modifications to database
    existingInvoice.items = processedItems;
    existingInvoice.summary = {
      totalTaxableAmount: Number(totalTaxableAmount.toFixed(2)),
      totalCGST: Number(totalCGST.toFixed(2)),
      totalSGST: Number(totalSGST.toFixed(2)),
      totalIGST: Number(totalIGST.toFixed(2)),
      totalGST: Number(totalGST.toFixed(2)),
      grandTotal: Number(grandTotal.toFixed(2)),
    };
    if (dueDate) existingInvoice.dueDate = new Date(dueDate);
    if (status) existingInvoice.status = status;

    await existingInvoice.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json(existingInvoice);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).json({ message: error.message });
  }
};

export const cancelInvoice = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;

    const invoice = await Invoice.findById(id).session(session);
    if (!invoice) {
      return res.status(404).josn({ message: "Invoice not found" });
    }
    if (invoice.status === "Cancelled") {
      return res
        .status(400)
        .josn({ message: "This invoice already flagged as cancelled" });
    }
    for (const lineItem of invoice.items) {
      await Item.findByIdAndUpdate(
        lineItem.productId,
        { $inc: { stock: lineItem.quantity } },
        { session },
      );
    }
    invoice.status = "Cancelled";
    await invoice.save({ session });

    await session.commitTransaction();
    session.endSession();
    res.status(200).json({
      message:
        "Invoice successfully cancelled and items returned to stock catalog.",
      invoice,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).json({ message: error.message });
  }
};

export const getGstSummaryReport = async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;

    // Setup date boundary filtering rules
    let dateFilter = { status: { $ne: "Cancelled" } }; // Exclude voided ledgers from audit compliance calculations
    if (fromDate || toDate) {
      dateFilter.createdAt = {};
      if (fromDate) dateFilter.createdAt.$gte = new Date(fromDate);
      if (toDate) dateFilter.createdAt.$lte = new Date(toDate);
    }

    // High-performance multi-stage aggregation pipeline
    const reportPipeline = [
      { $match: dateFilter }, // Stage 1: Filter out cancelled invoices and match date bounds
      { $unwind: "$items" }, // Stage 2: Flatten out line-item arrays into individual document stages
      {
        $group: {
          _id: "$items.gstRate", // Stage 3: Group everything by individual statutory GST Slabs (e.g. 18, 28)
          totalTaxableValue: { $sum: "$items.taxableAmount" },
          totalCGST: {
            $sum: {
              $cond: [
                { $gt: ["$summary.totalCGST", 0] },
                { $divide: ["$items.gstAmount", 2] },
                0,
              ],
            },
          },
          totalSGST: {
            $sum: {
              $cond: [
                { $gt: ["$summary.totalSGST", 0] },
                { $divide: ["$items.gstAmount", 2] },
                0,
              ],
            },
          },
          totalIGST: {
            $sum: {
              $cond: [
                { $gt: ["$summary.totalIGST", 0] },
                "$items.gstAmount",
                0,
              ],
            },
          },
          totalGstCollected: { $sum: "$items.gstAmount" },
          itemCount: { $sum: "$items.quantity" },
        },
      },
      {
        $project: {
          _id: 0,
          gstRateSlab: { $concat: [{ $toString: "$_id" }, "%"] },
          totalTaxableValue: { $round: ["$totalTaxableValue", 2] },
          totalCGST: { $round: ["$totalCGST", 2] },
          totalSGST: { $round: ["$totalSGST", 2] },
          totalIGST: { $round: ["$totalIGST", 2] },
          totalGstCollected: { $round: ["$totalGstCollected", 2] },
          itemCount: 1,
        },
      },
      { $sort: { gstRateSlab: 1 } }, // Stage 5: Sort neatly from lower tax tiers up to luxury brackets
    ];

    const gstReport = await Invoice.aggregate(reportPipeline);

    // Calculate a high-level summary overview of everything combined
    const totalAggregates = await Invoice.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          grandTaxableAmount: { $sum: "$summary.totalTaxableAmount" },
          grandCGST: { $sum: "$summary.totalCGST" },
          grandSGST: { $sum: "$summary.totalSGST" },
          grandIGST: { $sum: "$summary.totalIGST" },
          grandTotalRevenue: { $sum: "$summary.grandTotal" },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      timeframe: { from: fromDate || "All Time", to: toDate || "All Time" },
      summaryTotals: totalAggregates[0] || {
        grandTaxableAmount: 0,
        grandCGST: 0,
        grandSGST: 0,
        grandIGST: 0,
        grandTotalRevenue: 0,
      },
      taxSlabBreakdown: gstReport,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Export a B2B Ledger Summary organized cleanly by Customer GSTIN for easy tax compliance upload
// @route   GET /api/invoices/reports/b2b-export
export const getB2BExportLedger = async (req, res) => {
  try {
    const b2bPipeline = [
      { $match: { status: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: "$customer.gstin",
          customerName: { $first: "$customer.name" },
          placeOfSupply: { $first: "$customer.state" },
          invoiceCount: { $sum: 1 },
          totalTaxableValue: { $sum: "$summary.totalTaxableAmount" },
          totalGST: { $sum: "$summary.totalGST" },
          totalInvoiceValue: { $sum: "$summary.grandTotal" },
        },
      },
      {
        $project: {
          _id: 0,
          customerGSTIN: "$_id",
          customerName: 1,
          placeOfSupply: 1,
          invoiceCount: 1,
          totalTaxableValue: { $round: ["$totalTaxableValue", 2] },
          totalGST: { $round: ["$totalGST", 2] },
          totalInvoiceValue: { $round: ["$totalInvoiceValue", 2] },
        },
      },
      { $sort: { customerName: 1 } },
    ];

    const b2bLedger = await Invoice.aggregate(b2bPipeline);
    res
      .status(200)
      .json({ success: true, count: b2bLedger.length, data: b2bLedger });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const downloadInvoicePDF = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: "Invoice record not found" });
    }
    const pdfBuffer = await generateInvoicePDF(invoice);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Dispostion",
      `attachment; filename=Invoice-${invoice.invoiceNumber}.pdf`,
    );
    return res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const shareInvoiceViaEmail = async (req, res) => {
  try {
    const { recipientEmail } = req.body;
    if (!recipientEmail) {
      return res.status(400).json({ message: "Recipient Email is required" });
    }
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res
        .status(404)
        .json({ message: "Invoice data profile not found." });
    }
    const pdfBuffer = await generateInvoicePDF(invoice);
    const transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      success: true,
      auth: {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
      },
    });

    const mailOptions = {
      from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,
      to: recipientEmail,
      subject: `Tax Invoice ${invoice.invoiceNumber} from ${process.env.MAIL_FROM_NAME}`,
      text: `Dear Customer,\n\nPlease find attached your tax invoice reference number ${invoice.invoiceNumber} for the total amount of Rs. ${invoice.summary.grandTotal}.\n\nYou can process payment easily by opening the attached PDF document and scanning the dynamic UPI QR Code embedded directly in the footer.\n\nRegards,\nBilling Team`,
      attachments: [
        {
          filename: `Invoice-${invoice.invoiceNumber}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    };
    const info = await transporter.sendMail(mailOptions);
    return res.status(200).json({
      success: true,
      message: `Invoice cleanly dispatched via SSL to ${recipientEmail}!`,
      messageId: info.messageId,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const processRecurringInvoicesEngine = async () => {
  console.log(
    "[Automation Engine] Polling database for scheduled recurring invoices...",
  );
  try {
    const today = new Date();

    // ✅ FIX 1: Changed "invoice.find" to uppercase "Invoice.find"
    const activeTemplates = await Invoice.find({
      isRecurring: true,
      "recurringConfig.nextGenerationDate": { $lte: today },
      status: { $ne: "Cancelled" },
    });

    if (activeTemplates.length === 0) {
      console.log(
        " [Automation Engine] No recurring invoices are due for generation today.",
      );
      return;
    }

    console.log(
      `🚀 [Automation Engine] Found ${activeTemplates.length} templates matching execution schedule...`,
    );

    // ✅ FIX 2: Aligned iterator name to "template" (singular)
    for (const template of activeTemplates) {
      // Safety Cap: Stop generating if the template has passed its final contract date boundaries
      if (
        template.recurringConfig.endByDate &&
        today > new Date(template.recurringConfig.endByDate)
      ) {
        template.isRecurring = false;
        await template.save();
        continue;
      }

      const uniqueTimestamp = Date.now().toString().slice(-6);
      const recurringInvoiceNumber = `INV-REC-${template.customer.gstin.slice(0, 4)}-${uniqueTimestamp}`;

      let currentDueDate = new Date();
      currentDueDate.setDate(currentDueDate.getDate() + 14);

      const itemsClone = template.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        hsnCode: item.hsnCode,
        quantity: item.quantity,
        price: item.price,
        gstRate: item.gstRate,
        taxableAmount: item.taxableAmount,
        gstAmount: item.gstAmount,
        totalAmount: item.totalAmount,
      }));

      // Mint the clean, populated live Invoice instance to the data cluster
      await Invoice.create({
        invoiceNumber: recurringInvoiceNumber,
        customer: template.customer,
        items: itemsClone,
        summary: template.summary,
        dueDate: currentDueDate,
        status: "Unpaid",
      });

      // ✅ FIX 3: Changed lowercase "new date()" to correct "new Date()"
      let nextRun = new Date(template.recurringConfig.nextGenerationDate);
      if (template.recurringConfig.frequency === "Monthly") {
        nextRun.setMonth(nextRun.getMonth() + 1);
      } else if (template.recurringConfig.frequency === "Quarterly") {
        nextRun.setMonth(nextRun.getMonth() + 3);
      } else if (template.recurringConfig.frequency === "Annually") {
        nextRun.setFullYear(nextRun.getFullYear() + 1);
      }

      template.recurringConfig.nextGenerationDate = nextRun;
      await template.save();

      console.log(
        `✅ [Automation Engine] Successfully generated Recurring Invoice ${recurringInvoiceNumber}`,
      );
    } // ✅ FIX 4: The loop now correctly ends HERE, executing everything per template!
  } catch (error) {
    console.error("❌ [Automation Engine Critical Crash]:", error.message);
  }
};
export const setupRecurringInvoiceTemplate = async (req, res) => {
  try {
    const { customerId, itemsInput, frequency, endByDate } = req.body;

    const COMPANY_STATE = "West Bengal";
    const customerProfile = await Customer.findById(customerId);
    if (!customerProfile)
      return res.status(404).json({ message: "Customer profile not found." });

    const isSameState =
      customerProfile.billingAddress.state.trim().toLowerCase() ===
      COMPANY_STATE.trim().toLowerCase();

    let totalTaxableAmount = 0,
      totalCGST = 0,
      totalSGST = 0,
      totalIGST = 0,
      totalGST = 0,
      processedItems = [];

    for (const inputItem of itemsInput) {
      const product = await Item.findById(inputItem.productId);
      if (!product)
        throw new Error(`Product ${inputItem.productId} not found.`);

      const quantity = Number(inputItem.quantity);
      const taxableAmount = Number((product.price * quantity).toFixed(2));
      const gstAmount = Number(
        (taxableAmount * (product.gstRate / 100)).toFixed(2),
      );
      const totalAmount = Number((taxableAmount + gstAmount).toFixed(2));

      let cgst = 0,
        sgst = 0,
        igst = 0;
      if (isSameState) {
        cgst = Number((gstAmount / 2).toFixed(2));
        sgst = Number((gstAmount / 2).toFixed(2));
        totalCGST += cgst;
        totalSGST += sgst;
      } else {
        igst = gstAmount;
        totalIGST += igst;
      }

      totalTaxableAmount += taxableAmount;
      totalGST += gstAmount;
      processedItems.push({
        productId: product._id,
        name: product.name,
        hsnCode: product.hsnCode,
        quantity,
        price: product.price,
        gstRate: product.gstRate,
        taxableAmount,
        gstAmount,
        totalAmount,
      });
    }

    const uniqueTimestamp = Date.now().toString().slice(-6);
    const invoiceNumber = `TMP-REC-${customerProfile.gstin.slice(0, 4)}-${uniqueTimestamp}`;

    // Setup first run target to execute tomorrow morning safely
    let tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const template = await Invoice.create({
      invoiceNumber,
      customer: {
        customerId: customerProfile._id,
        name: customerProfile.name,
        gstin: customerProfile.gstin,
        state: customerProfile.billingAddress.state,
      },
      items: processedItems,
      summary: {
        totalTaxableAmount: Number(totalTaxableAmount.toFixed(2)),
        totalCGST: Number(totalCGST.toFixed(2)),
        totalSGST: Number(totalSGST.toFixed(2)),
        totalIGST: Number(totalIGST.toFixed(2)),
        totalGST: Number(totalGST.toFixed(2)),
        grandTotal: Number((totalTaxableAmount + totalGST).toFixed(2)),
      },
      dueDate: new Date(),
      isRecurring: true,
      recurringConfig: {
        frequency,
        nextGenerationDate: tomorrow, // Staged to trigger automatically on the next scheduled cron cycle check loop
        endByDate: endByDate ? new Date(endByDate) : undefined,
      },
    });

    res.status(201).json({
      success: true,
      message: "Recurring Invoice contract active!",
      template,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};


export const fetchIncomingEmails = async (req, res) => {
  // Initialize the IMAP client with corporate configurations
  const client = new ImapFlow({
    host: process.env.MAIL_HOST,
    port: 993, // Standard highly secure IMAP Port
    secure: true,
    auth: {
      user: process.env.MAIL_USERNAME,
      pass: process.env.MAIL_PASSWORD,
    },
    logger: false // Turn to true if you need to debug raw socket transfers
  });

  try {
    await client.connect();
    
    // Acquire a temporary secure mailbox thread lock for the INBOX folder
    let lock = await client.getMailboxLock("INBOX");
    let emailList = [];

    try {
      // Fetch the envelope metadata for the latest messages
      // '1:*' scans all. For optimization, we can pull the latest 10 messages
      for await (let message of client.fetch("1:*", { envelope: true })) {
        emailList.push({
          uid: message.uid,
          subject: message.envelope.subject,
          from: message.envelope.from[0]?.address,
          date: message.envelope.date
        });
      }
    } finally {
      // Make sure the mailbox lock is released under all circumstances
      lock.release();
    }

    await client.logout();
    
    // Reverse the list so the newest incoming emails display first on your dashboard
    return res.status(200).json({ success: true, count: emailList.length, emails: emailList.reverse() });

  } catch (error) {
    res.status(500).json({ message: `IMAP Engine Sync Error: ${error.message}` });
  }
};