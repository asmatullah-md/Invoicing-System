import Item from "../models/itemModel.js";
import InventoryLog from "../models/inventoryLogModel.js";
import { pool } from "../config/db.js";
import nodemailer from "nodemailer";

export const processStockMovement = async (req, res) => {
  const connection = await pool.getConnection();

  let lowStockAlertTriggered = false;
  let productCopy = null;

  try {
    await connection.beginTransaction();

    const {
      productId,
      warehouseName,
      transactionType,
      quantity,
      reason,
      notes,
    } = req.body;

    // Get product using the same transaction connection
    const product = await Item.findById(productId, connection);

    if (!product) {
      await connection.rollback();

      return res.status(404).json({
        message: "Product not found in system catalog.",
      });
    }

    const changeQty = Number(quantity);

    if (!Number.isFinite(changeQty) || changeQty <= 0) {
      await connection.rollback();

      return res.status(400).json({
        message: "Quantity must be a valid positive number.",
      });
    }

    let stockModifier = 0;

    if (transactionType === "Stock In") {
      stockModifier = changeQty;
    } else if (transactionType === "Stock Out") {
      stockModifier = -changeQty;
    } else if (transactionType === "Adjustment") {
      stockModifier = changeQty;
    } else {
      await connection.rollback();

      return res.status(400).json({
        message: "Invalid transaction type.",
      });
    }

    const currentStock = Number(product.stock);

    const newStock = currentStock + stockModifier;

    if (newStock < 0) {
      await connection.rollback();

      return res.status(400).json({
        message:
          `Inadequate stock levels. Action requires ${changeQty} items, ` +
          `but only ${currentStock} are available.`,
      });
    }

    // Update item stock
    await connection.query(
      `
      UPDATE items
      SET stock = ?
      WHERE id = ?
      `,
      [newStock, productId]
    );

    // Create inventory log
    const logId = await InventoryLog.create(
      {
        productId,
        warehouseName: warehouseName || "Main Hub",
        transactionType,
        quantityChanged: stockModifier,
        postMovementStock: newStock,
        reason,
        performedBy: req.user.id,
        notes,
      },
      connection
    );

    // Check low stock threshold
    const threshold = Number(
      product.lowStockAlert ?? 5
    );

    if (newStock <= threshold) {
      lowStockAlertTriggered = true;

      productCopy = {
        ...product,
        stock: newStock,
      };
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message:
        `Stock level updated successfully for ${product.name}`,
      currentStock: newStock,
      lowStockAlertTriggered,
      logId,
    });

  } catch (error) {
    await connection.rollback();

    console.error(
      "❌ Stock movement error:",
      error
    );

    return res.status(500).json({
      message: error.message,
    });

  } finally {
    connection.release();

    // Send email only after successful transaction
    if (
      lowStockAlertTriggered &&
      productCopy
    ) {
      triggerLowStockEmailAlert(
        productCopy
      ).catch((err) => {
        console.error(
          "❌ Background Mail Delivery Error:",
          err.message
        );
      });
    }
  }
};


export const getProductInventoryLogs = async (
  req,
  res
) => {
  try {
    const { productId } = req.params;
    const { warehouse } = req.query;

    if (
      !productId ||
      isNaN(Number(productId))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid Product ID.",
      });
    }

    const logs =
      await InventoryLog.findByProductId(
        Number(productId),
        warehouse || null
      );

    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });

  } catch (error) {
    console.error(
      "❌ Inventory Logs Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


const triggerLowStockEmailAlert = async (
  product
) => {
  try {
    const transporter =
      nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT),
        secure:
          Number(process.env.MAIL_PORT) === 465,
        auth: {
          user: process.env.MAIL_USERNAME,
          pass: process.env.MAIL_PASSWORD,
        },
      });

    await transporter.sendMail({
      from:
        `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,

      to: process.env.MAIL_FROM_ADDRESS,

      subject:
        `🚨 CRITICAL LOW STOCK ALERT: ${product.name}`,

      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Low Stock Alert</h2>

          <p>
            The following item has dropped below
            its safe operational limit:
          </p>

          <p>
            <b>Product Name:</b>
            ${product.name}
          </p>

          <p>
            <b>Product SKU / HSN:</b>
            ${product.hsnCode}
          </p>

          <p>
            <b>Current Stock:</b>
            ${product.stock}
          </p>

          <p>
            Please restock this item.
          </p>
        </div>
      `,
    });

    console.log(
      `✉️ Low stock email sent for ${product.name}.`
    );

  } catch (error) {
    console.error(
      "❌ Alert System Error:",
      error.message
    );
  }
};