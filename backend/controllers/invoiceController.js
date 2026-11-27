import Invoice from "../models/invoiceModel.js";
import Customer from "../models/customerModel.js";
import Item from "../models/itemModel.js";
import Settings from "../models/settingsModel.js";
import { adjustStockLevels } from "./itemController.js";
import { generateInvoicePDF } from "../utils/pdfGenerator.js";
import { pool } from "../config/db.js";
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

const getCompanySettings = async (connection = pool) => {
  return await Settings.getSettings(connection);
};

export const createInvoice = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      customerId,
      itemsInput,
      dueDate,
      sendEmailNotification,
    } = req.body;

    if (!itemsInput || !Array.isArray(itemsInput) || itemsInput.length === 0) {
      await connection.rollback();

      return res.status(400).json({
        message: "Please provide an itemsInput array.",
      });
    }

    if (!dueDate) {
      await connection.rollback();

      return res.status(400).json({
        message: "Due date is required.",
      });
    }

    // Get company settings from MySQL
    const companyProfile = await getCompanySettings(connection);

    // Get customer from MySQL
    const customerProfile = await Customer.findById(
      customerId,
      connection
    );

    if (!customerProfile) {
      await connection.rollback();

      return res.status(404).json({
        message: "Customer profile not found.",
      });
    }

    // Resolve customer state
    let resolvedCustomerState =
      req.body.customer?.state ||
      req.body.customerDetails?.state ||
      customerProfile.billingAddress?.state;

    if (
      !resolvedCustomerState ||
      resolvedCustomerState === "Not Configured"
    ) {
      const statePrefix = customerProfile.gstin
        ? customerProfile.gstin.substring(0, 2)
        : "";

      resolvedCustomerState =
        GST_STATE_CODES[statePrefix] || COMPANY_STATE;
    }

    const isSameState =
      resolvedCustomerState.trim().toLowerCase() ===
      COMPANY_STATE.trim().toLowerCase();

    let totalTaxableAmount = 0;
    let totalCGST = 0;
    let totalSGST = 0;
    let totalIGST = 0;
    let totalGST = 0;

    const processedItems = [];
    const stockAdjustmentList = [];

    // Process every invoice item
    for (const inputItem of itemsInput) {
      const product = await Item.findById(
        inputItem.productId,
        connection
      );

      if (!product) {
        throw new Error(
          `Product with ID ${inputItem.productId} was not found in catalog.`
        );
      }

      const quantity = Number(inputItem.quantity);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error(
          `Invalid quantity for product ${inputItem.productId}.`
        );
      }

      if (product.stock < quantity) {
        throw new Error(
          `Inadequate stock for ${product.name}. Available: ${product.stock}, Requested: ${quantity}`
        );
      }

      const taxableAmount = Number(
        (Number(product.price) * quantity).toFixed(2)
      );

      const gstAmount = Number(
        (taxableAmount * (Number(product.gstRate) / 100)).toFixed(2)
      );

      const totalAmount = Number(
        (taxableAmount + gstAmount).toFixed(2)
      );

      let cgst = 0;
      let sgst = 0;
      let igst = 0;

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
        productId: product.id,
        name: product.name,
        hsnCode: product.hsnCode,
        quantity,
        price: Number(product.price),
        gstRate: Number(product.gstRate),
        taxableAmount,
        gstAmount,
        totalAmount,
      });

      stockAdjustmentList.push({
        productId: product.id,
        quantity,
      });
    }

    const grandTotal = Number(
      (totalTaxableAmount + totalGST).toFixed(2)
    );

    // Reduce inventory inside the SAME MySQL transaction
    await adjustStockLevels(
      stockAdjustmentList,
      connection
    );

    const uniqueTimestamp = Date.now()
      .toString()
      .slice(-6);

    const invoiceNumber =
      `INV-${customerProfile.gstin.slice(0, 4)}-${uniqueTimestamp}`;

    const invoiceData = {
      invoiceNumber,

      customer: {
        customerId: customerProfile.id,
        name: customerProfile.name,
        gstin: customerProfile.gstin,
        state: resolvedCustomerState,
      },

      items: processedItems,

      summary: {
        totalTaxableAmount: Number(
          totalTaxableAmount.toFixed(2)
        ),
        totalCGST: Number(totalCGST.toFixed(2)),
        totalSGST: Number(totalSGST.toFixed(2)),
        totalIGST: Number(totalIGST.toFixed(2)),
        totalGST: Number(totalGST.toFixed(2)),
        grandTotal,
      },

      dueDate,

      status: "Unpaid",

      qrCodeUrl: null,

      isRecurring: false,

      recurringConfig: {
        frequency: "None",
        nextGenerationDate: null,
        endByDate: null,
      },
    };

    // Create invoice + invoice_items
    const invoiceId = await Invoice.create(
      invoiceData,
      connection
    );

    // Get complete invoice in the same transaction
    const invoice = await Invoice.findById(
      invoiceId,
      connection
    );

    // Commit transaction
    await connection.commit();

    // Send email AFTER successful database commit
    if (
      sendEmailNotification === true &&
      customerProfile.email
    ) {
      try {
        const targetInvoice = {
          ...invoice,
          metaConfig: companyProfile,
        };

        const pdfBuffer =
          await generateInvoicePDF(targetInvoice);

        const transporter = nodemailer.createTransport({
          host: process.env.MAIL_HOST,
          port: Number(process.env.MAIL_PORT),
          secure:
            Number(process.env.MAIL_PORT) === 465,
          auth: {
            user: process.env.MAIL_USERNAME,
            pass: process.env.MAIL_PASSWORD,
          },
        });

        const mailOptions = {
          from: `"${companyProfile.companyName}" <${process.env.MAIL_FROM_ADDRESS}>`,
          to: customerProfile.email,

          subject:
            `Tax Invoice ${targetInvoice.invoiceNumber} - ${companyProfile.companyName}`,

          text:
            `Dear Customer,\n\n` +
            `Please find attached your tax invoice reference number ` +
            `${targetInvoice.invoiceNumber} from ` +
            `${companyProfile.companyName} for the total amount of Rs. ` +
            `${targetInvoice.summary.grandTotal}.\n\n` +
            `Scan the embedded UPI QR code to complete immediate settlement.\n\n` +
            `Regards,\nBilling Team`,

          attachments: [
            {
              filename:
                `Invoice-${targetInvoice.invoiceNumber}.pdf`,
              content: pdfBuffer,
              contentType: "application/pdf",
            },
          ],
        };

        await transporter.sendMail(mailOptions);
      } catch (emailError) {
        console.error(
          "⚠️ Nodemailer Engine Failed:",
          emailError.message
        );
      }
    }

    return res.status(201).json(invoice);

  } catch (error) {
    await connection.rollback();

    console.error(
      "❌ Create invoice error:",
      error
    );

    return res.status(400).json({
      message: error.message,
    });

  } finally {
    connection.release();
  }
};

export const updateCompanySettings = async (req, res) => {
  try {
    const {
      companyName,
      gstin,
      address,
      state,
      upiVpa,
    } = req.body;

    if (!companyName || !gstin || !address || !state) {
      return res.status(400).json({
        message: "Company name, GSTIN, address and state are required.",
      });
    }

    const [existing] = await pool.query(
      `SELECT id FROM settings ORDER BY id ASC LIMIT 1`
    );

    if (existing.length > 0) {
      await pool.query(
        `
        UPDATE settings
        SET
          company_name = ?,
          gstin = ?,
          address = ?,
          state = ?,
          upi_vpa = ?
        WHERE id = ?
        `,
        [
          companyName,
          gstin,
          address,
          state,
          upiVpa || null,
          existing[0].id,
        ]
      );
    } else {
      await pool.query(
        `
        INSERT INTO settings
        (
          company_name,
          gstin,
          address,
          state,
          upi_vpa
        )
        VALUES (?, ?, ?, ?, ?)
        `,
        [
          companyName,
          gstin,
          address,
          state,
          upiVpa || null,
        ]
      );
    }

    return res.status(200).json({
      success: true,
      message: "Corporate variables updated successfully.",
    });
  } catch (error) {
    console.error("❌ Update company settings error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// @desc    Get all company invoices ordered natively by creation date
// @route   GET /api/invoices
export const getInvoices = async (req, res) => {
  try {
    const { status } = req.query;

    const invoices = await Invoice.findAll(status || null);

    return res.status(200).json(invoices);
  } catch (error) {
    console.error("❌ Get invoices error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

export const updateInvoice = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { itemsInput, dueDate, status } = req.body;

    // Lock invoice row for this transaction
    const existingInvoice = await Invoice.findByIdForUpdate(
      id,
      connection
    );

    if (!existingInvoice) {
      await connection.rollback();

      return res.status(404).json({
        message: "Invoice record not found.",
      });
    }

    if (existingInvoice.status === "Cancelled") {
      await connection.rollback();

      return res.status(400).json({
        message: "Cannot edit an invoice that has been cancelled.",
      });
    }

    let processedItems = existingInvoice.items;

    let totalTaxableAmount =
      existingInvoice.summary.totalTaxableAmount;

    let totalCGST =
      existingInvoice.summary.totalCGST;

    let totalSGST =
      existingInvoice.summary.totalSGST;

    let totalIGST =
      existingInvoice.summary.totalIGST;

    let totalGST =
      existingInvoice.summary.totalGST;

    let grandTotal =
      existingInvoice.summary.grandTotal;

    /*
     * Only rebuild inventory and invoice items
     * when new itemsInput is actually provided.
     *
     * This prevents a simple due-date/status update
     * from accidentally changing stock.
     */
    if (
      itemsInput !== undefined &&
      Array.isArray(itemsInput) &&
      itemsInput.length > 0
    ) {
      // --------------------------------------------------
      // 1. Restore stock from old invoice
      // --------------------------------------------------

      const restoreStockList = existingInvoice.items.map(
        (item) => ({
          productId: item.productId,
          quantity: -Number(item.quantity),
        })
      );

      await adjustStockLevels(
        restoreStockList,
        connection
      );

      // --------------------------------------------------
      // 2. Get customer
      // --------------------------------------------------

      const customerProfile = await Customer.findById(
        existingInvoice.customer.customerId,
        connection
      );

      if (!customerProfile) {
        throw new Error("Customer profile not found.");
      }

      // --------------------------------------------------
      // 3. Resolve customer state
      // --------------------------------------------------

      let resolvedCustomerState =
        customerProfile.billingAddress?.state;

      if (
        !resolvedCustomerState ||
        resolvedCustomerState === "Not Configured"
      ) {
        const statePrefix = customerProfile.gstin
          ? customerProfile.gstin.substring(0, 2)
          : "";

        resolvedCustomerState =
          GST_STATE_CODES[statePrefix] ||
          COMPANY_STATE;
      }

      const isSameState =
        resolvedCustomerState.trim().toLowerCase() ===
        COMPANY_STATE.trim().toLowerCase();

      // --------------------------------------------------
      // 4. Recalculate invoice
      // --------------------------------------------------

      totalTaxableAmount = 0;
      totalCGST = 0;
      totalSGST = 0;
      totalIGST = 0;
      totalGST = 0;

      processedItems = [];

      const newStockList = [];

      for (const inputItem of itemsInput) {
        const product = await Item.findById(
          inputItem.productId,
          connection
        );

        if (!product) {
          throw new Error(
            `Product with ID ${inputItem.productId} was not found.`
          );
        }

        const quantity = Number(inputItem.quantity);

        if (!Number.isFinite(quantity) || quantity <= 0) {
          throw new Error(
            `Invalid quantity for product ${inputItem.productId}.`
          );
        }

        if (Number(product.stock) < quantity) {
          throw new Error(
            `Inadequate stock for ${product.name}. Available: ${product.stock}, Requested: ${quantity}`
          );
        }

        const taxableAmount = Number(
          (
            Number(product.price) * quantity
          ).toFixed(2)
        );

        const gstAmount = Number(
          (
            taxableAmount *
            (Number(product.gstRate) / 100)
          ).toFixed(2)
        );

        const totalAmount = Number(
          (taxableAmount + gstAmount).toFixed(2)
        );

        let cgst = 0;
        let sgst = 0;
        let igst = 0;

        if (isSameState) {
          cgst = Number(
            (gstAmount / 2).toFixed(2)
          );

          sgst = Number(
            (gstAmount / 2).toFixed(2)
          );

          totalCGST += cgst;
          totalSGST += sgst;
        } else {
          igst = gstAmount;
          totalIGST += igst;
        }

        totalTaxableAmount += taxableAmount;
        totalGST += gstAmount;

        processedItems.push({
          productId: product.id,
          name: product.name,
          hsnCode: product.hsnCode,
          quantity,
          price: Number(product.price),
          gstRate: Number(product.gstRate),
          taxableAmount,
          gstAmount,
          totalAmount,
        });

        newStockList.push({
          productId: product.id,
          quantity,
        });
      }

      // --------------------------------------------------
      // 5. Reduce stock for new invoice items
      // --------------------------------------------------

      await adjustStockLevels(
        newStockList,
        connection
      );

      grandTotal = Number(
        (
          totalTaxableAmount + totalGST
        ).toFixed(2)
      );
    }

    // --------------------------------------------------
    // 6. Update invoice
    // --------------------------------------------------

    await Invoice.update(
      id,
      {
        summary: {
          totalTaxableAmount: Number(
            totalTaxableAmount.toFixed(2)
          ),
          totalCGST: Number(
            totalCGST.toFixed(2)
          ),
          totalSGST: Number(
            totalSGST.toFixed(2)
          ),
          totalIGST: Number(
            totalIGST.toFixed(2)
          ),
          totalGST: Number(
            totalGST.toFixed(2)
          ),
          grandTotal: Number(
            grandTotal.toFixed(2)
          ),
        },

        status:
          status || existingInvoice.status,

        dueDate:
          dueDate || existingInvoice.dueDate,

        items: processedItems,
      },
      connection
    );

    // --------------------------------------------------
    // 7. Get updated invoice
    // --------------------------------------------------

    const updatedInvoice = await Invoice.findById(
      id,
      connection
    );

    await connection.commit();

    return res.status(200).json(updatedInvoice);

  } catch (error) {
    await connection.rollback();

    console.error(
      "❌ Update invoice error:",
      error
    );

    return res.status(400).json({
      message: error.message,
    });

  } finally {
    connection.release();
  }
};

export const cancelInvoice = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    // Lock invoice during cancellation
    const invoice = await Invoice.findByIdForUpdate(
      id,
      connection
    );

    if (!invoice) {
      await connection.rollback();

      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    if (invoice.status === "Cancelled") {
      await connection.rollback();

      return res.status(400).json({
        message: "This invoice already flagged as cancelled",
      });
    }

    // --------------------------------------------------
    // Return invoice items to stock
    // --------------------------------------------------

    const restoreStockList = invoice.items.map(
      (item) => ({
        productId: item.productId,
        quantity: -Number(item.quantity),
      })
    );

    await adjustStockLevels(
      restoreStockList,
      connection
    );

    // --------------------------------------------------
    // Mark invoice as cancelled
    // --------------------------------------------------

    await Invoice.updateStatus(
      id,
      "Cancelled",
      connection
    );

    const cancelledInvoice = await Invoice.findById(
      id,
      connection
    );

    await connection.commit();

    return res.status(200).json({
      message:
        "Invoice successfully cancelled and items returned to stock catalog.",
      invoice: cancelledInvoice,
    });

  } catch (error) {
    await connection.rollback();

    console.error(
      "❌ Cancel invoice error:",
      error
    );

    return res.status(400).json({
      message: error.message,
    });

  } finally {
    connection.release();
  }
};

export const getGstSummaryReport = async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;

    // If no dates are provided, use a wide range.
    const startDate = fromDate || "2000-01-01";
    const endDate = toDate || "2099-12-31";

    const gstReport = await Invoice.getGstSummaryReport(
      startDate,
      endDate
    );

    // Calculate overall totals
    const [totalRows] = await pool.query(
      `
      SELECT
        COALESCE(SUM(total_taxable_amount), 0) AS grandTaxableAmount,
        COALESCE(SUM(total_cgst), 0) AS grandCGST,
        COALESCE(SUM(total_sgst), 0) AS grandSGST,
        COALESCE(SUM(total_igst), 0) AS grandIGST,
        COALESCE(SUM(grand_total), 0) AS grandTotalRevenue
      FROM invoices
      WHERE status <> 'Cancelled'
        AND DATE(created_at) BETWEEN ? AND ?
      `,
      [startDate, endDate]
    );

    const totals = totalRows[0];

    return res.status(200).json({
      success: true,

      timeframe: {
        from: fromDate || "All Time",
        to: toDate || "All Time",
      },

      summaryTotals: {
        grandTaxableAmount: Number(
          totals.grandTaxableAmount
        ),
        grandCGST: Number(
          totals.grandCGST
        ),
        grandSGST: Number(
          totals.grandSGST
        ),
        grandIGST: Number(
          totals.grandIGST
        ),
        grandTotalRevenue: Number(
          totals.grandTotalRevenue
        ),
      },

      taxSlabBreakdown: gstReport.map((row) => ({
        gstRateSlab: `${row.gstRate}%`,
        totalTaxableValue: Number(
          row.taxableAmount
        ),
        totalCGST: Number(row.cgst),
        totalSGST: Number(row.sgst),
        totalIGST: Number(row.igst),
        totalGstCollected: Number(
          row.gstCollected
        ),
        itemCount: Number(row.itemCount),
      })),
    });

  } catch (error) {
    console.error(
      "❌ GST summary report error:",
      error
    );

    return res.status(500).json({
      message: error.message,
    });
  }
};

export const getB2BExportLedger = async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;

    const startDate = fromDate || "2000-01-01";
    const endDate = toDate || "2099-12-31";

    const b2bLedger = await Invoice.getB2BExportLedger(
      startDate,
      endDate
    );

    return res.status(200).json({
      success: true,
      count: b2bLedger.length,
      data: b2bLedger,
    });

  } catch (error) {
    console.error(
      "❌ B2B export ledger error:",
      error
    );

    return res.status(500).json({
      message: error.message,
    });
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

    const activeTemplates = await Invoice.findRecurringInvoices();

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
      const connection = await pool.getConnection();

      try {
        await connection.beginTransaction();

        // Check whether the recurring template has passed its end date
        if (
          template.recurringConfig.endByDate &&
          today > new Date(template.recurringConfig.endByDate)
        ) {
          await Invoice.updateRecurringConfig(
            template.id,
            {
              frequency: template.recurringConfig.frequency,
              nextGenerationDate:
                template.recurringConfig.nextGenerationDate,
              endByDate: template.recurringConfig.endByDate,
            },
            false,
            connection
          );

          await connection.commit();

          console.log(
            `⏹️ [Automation Engine] Recurring invoice ${template.invoiceNumber} has reached its end date.`,
          );

          continue;
        }

        // Generate unique invoice number
        const uniqueTimestamp = Date.now().toString().slice(-6);

        const recurringInvoiceNumber = `INV-REC-${template.customer.gstin.slice(
          0,
          4
        )}-${uniqueTimestamp}`;

        // Default due date = 14 days from today
        const currentDueDate = new Date();
        currentDueDate.setDate(currentDueDate.getDate() + 14);

        // Clone invoice items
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

        // Create the new invoice
        await Invoice.create(
          {
            invoiceNumber: recurringInvoiceNumber,

            customer: {
              customerId: template.customer.customerId,
              name: template.customer.name,
              gstin: template.customer.gstin,
              state: template.customer.state,
            },

            items: itemsClone,

            summary: {
              totalTaxableAmount:
                template.summary.totalTaxableAmount,
              totalCGST: template.summary.totalCGST,
              totalSGST: template.summary.totalSGST,
              totalIGST: template.summary.totalIGST,
              totalGST: template.summary.totalGST,
              grandTotal: template.summary.grandTotal,
            },

            dueDate: currentDueDate,
            status: "Unpaid",
            qrCodeUrl: null,
            isRecurring: false,
            recurringConfig: {
              frequency: "None",
              nextGenerationDate: null,
              endByDate: null,
            },
          },
          connection
        );

        // Calculate next execution date
        const nextRun = new Date(
          template.recurringConfig.nextGenerationDate
        );

        if (template.recurringConfig.frequency === "Monthly") {
          nextRun.setMonth(nextRun.getMonth() + 1);
        } else if (
          template.recurringConfig.frequency === "Quarterly"
        ) {
          nextRun.setMonth(nextRun.getMonth() + 3);
        } else if (
          template.recurringConfig.frequency === "Annually"
        ) {
          nextRun.setFullYear(nextRun.getFullYear() + 1);
        }

        // Update the recurring template
        await Invoice.updateRecurringConfig(
          template.id,
          {
            frequency: template.recurringConfig.frequency,
            nextGenerationDate: nextRun,
            endByDate: template.recurringConfig.endByDate,
          },
          true,
          connection
        );

        await connection.commit();

        console.log(
          `✅ [Automation Engine] Successfully generated Recurring Invoice ${recurringInvoiceNumber}`,
        );
      } catch (templateError) {
        await connection.rollback();

        console.error(
          `❌ [Automation Engine] Failed to process recurring invoice template ${template.id}:`,
          templateError.message
        );
      } finally {
        connection.release();
      }
    }
  } catch (error) {
    console.error(
      "❌ [Automation Engine Critical Crash]:",
      error.message
    );
  }
};

export const setupRecurringInvoiceTemplate = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { customerId, itemsInput, frequency, endByDate } = req.body;

    if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        message: "At least one invoice item is required.",
      });
    }

    if (!["Monthly", "Quarterly", "Annually"].includes(frequency)) {
      await connection.rollback();
      return res.status(400).json({
        message: "Invalid recurring frequency.",
      });
    }

    const customerProfile = await Customer.findById(
      customerId,
      connection
    );

    if (!customerProfile) {
      await connection.rollback();
      return res.status(404).json({
        message: "Customer profile not found.",
      });
    }

    let resolvedCustomerState = customerProfile.billingAddress?.state;

    if (
      !resolvedCustomerState ||
      resolvedCustomerState === "Not Configured"
    ) {
      const statePrefix = customerProfile.gstin
        ? customerProfile.gstin.substring(0, 2)
        : "";

      resolvedCustomerState =
        GST_STATE_CODES[statePrefix] || COMPANY_STATE;
    }

    const isSameState =
      resolvedCustomerState.trim().toLowerCase() ===
      COMPANY_STATE.trim().toLowerCase();

    let totalTaxableAmount = 0;
    let totalCGST = 0;
    let totalSGST = 0;
    let totalIGST = 0;
    let totalGST = 0;

    const processedItems = [];

    for (const inputItem of itemsInput) {
      const product = await Item.findById(
        inputItem.productId,
        connection
      );

      if (!product) {
        throw new Error(
          `Product ${inputItem.productId} not found.`
        );
      }

      const quantity = Number(inputItem.quantity);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error(
          `Invalid quantity for product ${inputItem.productId}.`
        );
      }

      const taxableAmount = Number(
        (Number(product.price) * quantity).toFixed(2)
      );

      const gstAmount = Number(
        (
          taxableAmount *
          (Number(product.gstRate) / 100)
        ).toFixed(2)
      );

      const totalAmount = Number(
        (taxableAmount + gstAmount).toFixed(2)
      );

      let cgst = 0;
      let sgst = 0;
      let igst = 0;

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
        productId: product.id,
        name: product.name,
        hsnCode: product.hsnCode,
        quantity,
        price: Number(product.price),
        gstRate: Number(product.gstRate),
        taxableAmount,
        gstAmount,
        totalAmount,
      });
    }

    totalTaxableAmount = Number(totalTaxableAmount.toFixed(2));
    totalCGST = Number(totalCGST.toFixed(2));
    totalSGST = Number(totalSGST.toFixed(2));
    totalIGST = Number(totalIGST.toFixed(2));
    totalGST = Number(totalGST.toFixed(2));

    const grandTotal = Number(
      (totalTaxableAmount + totalGST).toFixed(2)
    );

    const uniqueTimestamp = Date.now().toString().slice(-6);

    const invoiceNumber = `TMP-REC-${customerProfile.gstin.slice(
      0,
      4
    )}-${uniqueTimestamp}`;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const templateId = await Invoice.create(
      {
        invoiceNumber,

        customer: {
          customerId: customerProfile.id,
          name: customerProfile.name,
          gstin: customerProfile.gstin,
          state: resolvedCustomerState,
        },

        items: processedItems,

        summary: {
          totalTaxableAmount,
          totalCGST,
          totalSGST,
          totalIGST,
          totalGST,
          grandTotal,
        },

        dueDate: new Date(),

        status: "Unpaid",

        isRecurring: true,

        recurringConfig: {
          frequency,
          nextGenerationDate: tomorrow,
          endByDate: endByDate
            ? new Date(endByDate)
            : null,
        },
      },
      connection
    );

    const template = await Invoice.findById(
      templateId,
      connection
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Recurring Invoice contract active!",
      template,
    });
  } catch (error) {
    await connection.rollback();

    console.error(
      "❌ Setup recurring invoice error:",
      error
    );

    return res.status(400).json({
      message: error.message,
    });
  } finally {
    connection.release();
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
