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

// Standard Statutory Indian GST State Code Prefix Map for dynamic state decoding
const GST_STATE_CODES = {
  "01": "Jammu and Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  10: "Bihar",
  11: "Sikkim",
  12: "Arunachal Pradesh",
  13: "Nagaland",
  14: "Manipur",
  15: "Mizoram",
  16: "Tripura",
  17: "Meghalaya",
  18: "Assam",
  19: "West Bengal",
  20: "Jharkhand",
  21: "Odisha",
  22: "Chhattisgarh",
  23: "Madhya Pradesh",
  24: "Gujarat",
  26: "Dadra and Nagar Haveli and Daman and Diu",
  27: "Maharashtra",
  29: "Karnataka",
  30: "Goa",
  31: "Lakshadweep",
  32: "Kerala",
  33: "Tamil Nadu",
  34: "Puducherry",
  35: "Andaman and Nicobar Islands",
  36: "Telangana",
  37: "Andhra Pradesh",
  38: "Ladakh",
};

const getCompanySettings = async(session)=>{
  const SettingsCollection = mongoose.connection.db.collection("settings");
  const currentConfig = await SettingsCollection.findOne({},{session});


if(!currentconfig){
  return {
      companyName: "Ultimate Coder PVT LTD",
      gstin: "19AAAAA0000A1Z5",
      address: "16A, Park Street, Kolkata",
      state: "West Bengal",
      upiVpa: "mdafnannaushad@okicici"
    };
  }
  return currentConfig;
}
export const createInvoice = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { customerId, itemsInput, dueDate, sendEmailNotification } = req.body;

    if (!itemsInput || !Array.isArray(itemsInput) || itemsInput.length === 0) {
      return res
        .status(400)
        .json({ message: "Please provide an itemsInput array." });
    }
    const companyProfile = await getCompanySettings(session)
    const customerProfile =
      await Customer.findById(customerId).session(session);
    if (!customerProfile) {
      return res.status(404).json({ message: "Customer profile not found." });
    }

    // 🔍 OPTIMIZED STATE MATCH CHECK: Check client-sent state, fallback to DB, or decode via GSTIN prefix
    let resolvedCustomerState =
      req.body.customer?.state ||
      req.body.customerDetails?.state ||
      customerProfile.billingAddress?.state;

    if (!resolvedCustomerState || resolvedCustomerState === "Not Configured") {
      const statePrefix = customerProfile.gstin
        ? customerProfile.gstin.substring(0, 2)
        : "";
      resolvedCustomerState = GST_STATE_CODES[statePrefix] || COMPANY_STATE;
    }

    const isSameState =
      resolvedCustomerState.trim().toLowerCase() ===
      COMPANY_STATE.trim().toLowerCase();

    let totalTaxableAmount = 0;
    let totalCGST = 0;
    let totalSGST = 0;
    let totalIGST = 0;
    let totalGST = 0;
    let processedItems = [];
    let stockAdjustmentList = [];

    for (const inputItem of itemsInput) {
      const product = await Item.findById(inputItem.productId).session(session);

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
    }

    const grandTotal = Number((totalTaxableAmount + totalGST).toFixed(2));

    // Run stock adjustments atomically inside transaction safety walls
    await adjustStockLevels(stockAdjustmentList, session);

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
            state: resolvedCustomerState,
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

    // 📨 DYNAMIC MAIL SYSTEM INTEGRATION: Check frontend user selection checkbox flag
   if (sendEmailNotification === true && customerProfile.email) {
      try {
        // Appending dynamic metadata parameter states to invoice object before rendering PDF
        const targetInvoice = invoice[0].toObject();
        targetInvoice.metaConfig = companyProfile;

        const pdfBuffer = await generateInvoicePDF(targetInvoice);

        const transporter = nodemailer.createTransport({
          host: process.env.MAIL_HOST,
          port: Number(process.env.MAIL_PORT),
          secure: Number(process.env.MAIL_PORT) === 465,
          auth: {
            user: process.env.MAIL_USERNAME,
            pass: process.env.MAIL_PASSWORD,
          },
        });

        const mailOptions = {
          from: `"${companyProfile.companyName}" <${process.env.MAIL_FROM_ADDRESS}>`,
          to: customerProfile.email,
          subject: `Tax Invoice ${targetInvoice.invoiceNumber} - ${companyProfile.companyName}`,
          text: `Dear Customer,\n\nPlease find attached your tax invoice reference number ${targetInvoice.invoiceNumber} from ${companyProfile.companyName} for the total amount of Rs. ${targetInvoice.summary.grandTotal}.\n\nScan the embedded UPI QR code to complete immediate settlement.\n\nRegards,\nBilling Team`,
          attachments: [
            {
              filename: `Invoice-${targetInvoice.invoiceNumber}.pdf`,
              content: pdfBuffer,
              contentType: "application/pdf",
            },
          ],
        };

        await transporter.sendMail(mailOptions);
      } catch (emailError) {
        console.error("⚠️ Nodemailer Engine Failed:", emailError.message);
      }
    }

    res.status(201).json(invoice[0]);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).json({ message: error.message });
  }
};

export const updateCompanySettings = async (req,res)=>{
  try {
    const {companyName,gstin,address,state,upiVpa} = req.body;
    const SettingsCollection = mongoose.connection.db.collection("settings");
    await SettingsCollection.updateOne(
      {},
      {$set:{companyName,gstin,address,state,upiVpa}},
      {upsert:true}
    
    );
    res.status(200).json({success:true,message:"Corporate variables updated successfully."})
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// @desc    Get all company invoices ordered natively by creation date
// @route   GET /api/invoices
export const getInvoices = async (req, res) => {
  try {
    const { status } = req.query;
    let query = {};
    if (status) query.status = status;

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

    const existingInvoice = await Invoice.findById(id).session(session);
    if (!existingInvoice) {
      return res.status(404).json({ message: "Invoice record not found." });
    }

    if (existingInvoice.status === "Cancelled") {
      return res
        .status(400)
        .json({ message: "Cannot edit an invoice that has been cancelled." });
    }

    // Rollback old inventory stocks before applying updates
    for (const oldItem of existingInvoice.items) {
      await Item.findByIdAndUpdate(
        oldItem.productId,
        { $inc: { stock: oldItem.quantity } },
        { session },
      );
    }

    let processedItems = existingInvoice.items;
    let totalTaxableAmount = existingInvoice.summary.totalTaxableAmount;
    let totalCGST = existingInvoice.summary.totalCGST;
    let totalSGST = existingInvoice.summary.totalSGST;
    let totalIGST = existingInvoice.summary.totalIGST;
    let totalGST = existingInvoice.summary.totalGST;
    let grandTotal = existingInvoice.summary.grandTotal;

    if (itemsInput && Array.isArray(itemsInput) && itemsInput.length > 0) {
      const customerProfile = await Customer.findById(
        existingInvoice.customer.customerId,
      ).session(session);

      let resolvedCustomerState = customerProfile.billingAddress?.state;
      if (
        !resolvedCustomerState ||
        resolvedCustomerState === "Not Configured"
      ) {
        const statePrefix = customerProfile.gstin
          ? customerProfile.gstin.substring(0, 2)
          : "";
        resolvedCustomerState = GST_STATE_CODES[statePrefix] || COMPANY_STATE;
      }

      const isSameState =
        resolvedCustomerState.trim().toLowerCase() ===
        COMPANY_STATE.trim().toLowerCase();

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

        product.stock -= quantity;
        await product.save({ session });
      }
      grandTotal = Number((totalTaxableAmount + totalGST).toFixed(2));
    }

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
      return res.status(404).json({ message: "Invoice not found" });
    }
    if (invoice.status === "Cancelled") {
      return res
        .status(400)
        .json({ message: "This invoice already flagged as cancelled" });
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

    let dateFilter = { status: { $ne: "Cancelled" } };
    if (fromDate || toDate) {
      dateFilter.createdAt = {};
      if (fromDate) dateFilter.createdAt.$gte = new Date(fromDate);
      if (toDate) dateFilter.createdAt.$lte = new Date(toDate);
    }

    const reportPipeline = [
      { $match: dateFilter },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.gstRate",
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
      { $sort: { gstRateSlab: 1 } },
    ];

    const gstReport = await Invoice.aggregate(reportPipeline);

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
      "Content-Disposition",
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
      secure: Number(process.env.MAIL_PORT) === 465,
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

    const activeTemplates = await Invoice.find({
      isRecurring: true,
      "recurringConfig.nextGenerationDate": { $lte: today },
      status: { $ne: "Cancelled" },
    });

    if (activeTemplates.length === 0) {
      console.log(
        "[Automation Engine] No recurring invoices are due for generation today.",
      );
      return;
    }

    console.log(
      `🚀 [Automation Engine] Found ${activeTemplates.length} templates matching execution schedule...`,
    );

    for (const template of activeTemplates) {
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

      await Invoice.create({
        invoiceNumber: recurringInvoiceNumber,
        customer: template.customer,
        items: itemsClone,
        summary: template.summary,
        dueDate: currentDueDate,
        status: "Unpaid",
      });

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
    }
  } catch (error) {
    console.error("❌ [Automation Engine Critical Crash]:", error.message);
  }
};

export const setupRecurringInvoiceTemplate = async (req, res) => {
  try {
    const { customerId, itemsInput, frequency, endByDate } = req.body;

    const customerProfile = await Customer.findById(customerId);
    if (!customerProfile)
      return res.status(404).json({ message: "Customer profile not found." });

    let resolvedCustomerState = customerProfile.billingAddress?.state;
    if (!resolvedCustomerState || resolvedCustomerState === "Not Configured") {
      const statePrefix = customerProfile.gstin
        ? customerProfile.gstin.substring(0, 2)
        : "";
      resolvedCustomerState = GST_STATE_CODES[statePrefix] || COMPANY_STATE;
    }

    const isSameState =
      resolvedCustomerState.trim().toLowerCase() ===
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

    let tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const template = await Invoice.create({
      invoiceNumber,
      customer: {
        customerId: customerProfile._id,
        name: customerProfile.name,
        gstin: customerProfile.gstin,
        state: resolvedCustomerState,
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
        nextGenerationDate: tomorrow,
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
  const client = new ImapFlow({
    host: process.env.MAIL_HOST,
    port: 993,
    secure: true,
    auth: {
      user: process.env.MAIL_USERNAME,
      pass: process.env.MAIL_PASSWORD,
    },
    logger: false,
  });

  try {
    await client.connect();
    let lock = await client.getMailboxLock("INBOX");
    let emailList = [];

    try {
      for await (let message of client.fetch("1:*", { envelope: true })) {
        emailList.push({
          uid: message.uid,
          subject: message.envelope.subject,
          from: message.envelope.from[0]?.address,
          date: message.envelope.date,
        });
      }
    } finally {
      lock.release();
    }

    await client.logout();
    return res
      .status(200)
      .json({
        success: true,
        count: emailList.length,
        emails: emailList.reverse(),
      });
  } catch (error) {
    res
      .status(500)
      .json({ message: `IMAP Engine Sync Error: ${error.message}` });
  }
};
