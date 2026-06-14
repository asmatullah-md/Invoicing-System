import Item from "../models/itemModel.js";
import InventoryLog from "../models/inventoryLogModel.js";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import User from "../models/userModel.js";

export const processStockMovement = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  // Create a tracking flag outside the try block so we can read it after commit
  let lowStockAlertTriggered = false;
  let productCopy = null;

  try {
    const {
      productId,
      warehouseName,
      transactionType,
      quantity,
      reason,
      notes,
    } = req.body;

    const product = await Item.findById(productId).session(session);
    if (!product) {
      await session.abortTransaction();
      session.endSession();
      return res
        .status(404)
        .json({ message: "Product not found in system catalog." });
    }

    const changeQty = Number(quantity);
    let stockModifier = 0;

    if (transactionType === "Stock In") {
      stockModifier = changeQty;
    } else if (transactionType === "Stock Out") {
      stockModifier = -changeQty;
    } else if (transactionType === "Adjustment") {
      stockModifier = changeQty;
    } else {
      await session.abortTransaction();
      session.endSession();
      return res
        .status(400)
        .json({ message: "Invalid transaction type execution parameters." });
    }

    if (product.stock + stockModifier < 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        message: `Inadequate stock levels. Action requires ${changeQty} items, but only ${product.stock} are available.`,
      });
    }

    product.stock += stockModifier;
    await product.save({ session });

    const logEntry = await InventoryLog.create(
      [
        {
          productId,
          warehouseName: warehouseName || "Main Hub",
          transactionType,
          quantityChanged: stockModifier,
          postMovementStock: product.stock,
          reason,
          performedBy: req.user._id,
          notes,
        },
      ],
      { session },
    );

    const threshold = product.lowStockThreshold || 10;
    if (product.stock <= threshold) {
      lowStockAlertTriggered = true;
      productCopy = product;
    }

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      success: true,
      message: `Stock level updated successfully for ${product.name}`,
      currentStock: product.stock,
      lowStockAlertTriggered,
      log: logEntry[0],
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    session.endSession();
    return res.status(500).json({ message: error.message });
  } finally {
    if (lowStockAlertTriggered && productCopy) {
      triggerLowStockEmailAlert(productCopy).catch((err) =>
        console.error("❌ Background Mail Delivery Deferred:", err.message),
      );
    }
  }
};

export const getProductInventoryLogs = async (req, res) => {
  try {
    const { productId } = req.params;
    const { warehouse } = req.query;

    // 1. Safety Guard: Validate if the incoming string is a valid 24-character ObjectId
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid Product ID format requested: ${productId}` 
      });
    }

    // 2. Build out query filter properties
    let filter = { productId: new mongoose.Types.ObjectId(productId) };
    if (warehouse) filter.warehouseName = warehouse;

    // 3. Execute the database lookups
    const logs = await InventoryLog.find(filter)
      .sort({ createdAt: -1 })
      .populate("performedBy", "name email");

    return res.status(200).json({ 
      success: true, 
      count: logs.length, 
      data: logs 
    });

  } catch (error) {
    // 🔥 CRITICAL: This will print the exact stack trace in your terminal window running Node/Nodemon
    console.error("❌ [Backend Inventory Logs Error Stack]:", error);
    
    return res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};
const triggerLowStockEmailAlert = async (product) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      secure: true,
      auth: {
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
      },
    });

    await transporter.sendMail({
      from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,
      to: process.env.MAIL_FROM_ADDRESS, // Alerts directed to inventory management admins
      subject: `🚨 CRITICAL LOW STOCK ALERT: ${product.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 2px solid #e53e3e;">
          <h2 style="color: #e53e3e;">Low Stock Alert</h2>
          <p>The following item has dropped below its safe operational limit:</p>
          <p><b>Product Name:</b> ${product.name}</p>
          <p><b>Product SKU / HSN:</b> ${product.hsnCode}</p>
          <p style="font-size: 16px; color: #c53030;"><b>Current Warehouse Stock: Only ${product.stock} left!</b></p>
          <p>Please log a vendor restock request immediately to prevent supply order disruption.</p>
        </div>
      `,
    });
    console.log(
      `✉️ [Alert System] Low stock email alert sent out for ${product.name}.`,
    );
  } catch (error) {
    console.error(
      "❌ [Alert System Error]: Failed to dispatch alert email:",
      err.message,
    );
  }
};
