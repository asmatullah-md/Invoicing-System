import { pool } from "../config/db.js";

const Item = {
  // CREATE ITEM
  async create(itemData) {
    const {
      name,
      sku,
      barcode,
      category,
      price,
      hsnCode,
      gstRate,
      stock,
      lowStockAlert,
    } = itemData;

    const [result] = await pool.query(
      `
      INSERT INTO items
      (
        name,
        sku,
        barcode,
        category,
        price,
        hsn_code,
        gst_rate,
        stock,
        low_stock_alert
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        name,
        sku,
        barcode || null,
        category,
        price,
        hsnCode,
        gstRate ?? 18,
        stock ?? 0,
        lowStockAlert ?? 5,
      ]
    );

    return result.insertId;
  },

  // GET ALL ITEMS
  async findAll() {
    const [rows] = await pool.query(`
      SELECT
        id,
        name,
        sku,
        barcode,
        category,
        price,
        hsn_code,
        gst_rate,
        stock,
        low_stock_alert,
        created_at,
        updated_at
      FROM items
      ORDER BY created_at DESC
    `);

    return rows.map((item) => ({
      id: item.id,
      name: item.name,
      sku: item.sku,
      barcode: item.barcode,
      category: item.category,
      price: item.price,
      hsnCode: item.hsn_code,
      gstRate: item.gst_rate,
      stock: item.stock,
      lowStockAlert: item.low_stock_alert,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    }));
  },

  // GET ITEM BY ID
  // GET ITEM BY ID
async findById(id, connection = pool) {
  const [rows] = await connection.query(
    `
    SELECT
      id,
      name,
      sku,
      barcode,
      category,
      price,
      hsn_code,
      gst_rate,
      stock,
      low_stock_alert,
      created_at,
      updated_at
    FROM items
    WHERE id = ?
    `,
    [id]
  );

  if (rows.length === 0) {
    return null;
  }

  const item = rows[0];

  return {
    id: item.id,
    name: item.name,
    sku: item.sku,
    barcode: item.barcode,
    category: item.category,
    price: Number(item.price),
    hsnCode: item.hsn_code,
    gstRate: Number(item.gst_rate),
    stock: Number(item.stock),
    lowStockAlert: Number(item.low_stock_alert),
    createdAt: item.created_at,
    updatedAt: item.updated_at,
  };
},

  // FIND ITEM BY SKU
  async findBySku(sku) {
    const [rows] = await pool.query(
      `
      SELECT
        id,
        name,
        sku,
        barcode,
        category,
        price,
        hsn_code,
        gst_rate,
        stock,
        low_stock_alert,
        created_at,
        updated_at
      FROM items
      WHERE sku = ?
      `,
      [sku]
    );

    if (rows.length === 0) {
      return null;
    }

    const item = rows[0];

    return {
      id: item.id,
      name: item.name,
      sku: item.sku,
      barcode: item.barcode,
      category: item.category,
      price: item.price,
      hsnCode: item.hsn_code,
      gstRate: item.gst_rate,
      stock: item.stock,
      lowStockAlert: item.low_stock_alert,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    };
  },

  // FIND ITEM BY BARCODE
  async findByBarcode(barcode) {
    const [rows] = await pool.query(
      `
      SELECT
        id,
        name,
        sku,
        barcode,
        category,
        price,
        hsn_code,
        gst_rate,
        stock,
        low_stock_alert,
        created_at,
        updated_at
      FROM items
      WHERE barcode = ?
      `,
      [barcode]
    );

    if (rows.length === 0) {
      return null;
    }

    const item = rows[0];

    return {
      id: item.id,
      name: item.name,
      sku: item.sku,
      barcode: item.barcode,
      category: item.category,
      price: item.price,
      hsnCode: item.hsn_code,
      gstRate: item.gst_rate,
      stock: item.stock,
      lowStockAlert: item.low_stock_alert,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    };
  },

  // UPDATE ITEM
  async update(id, itemData) {
    const {
      name,
      sku,
      barcode,
      category,
      price,
      hsnCode,
      gstRate,
      stock,
      lowStockAlert,
    } = itemData;

    const [result] = await pool.query(
      `
      UPDATE items SET
        name = ?,
        sku = ?,
        barcode = ?,
        category = ?,
        price = ?,
        hsn_code = ?,
        gst_rate = ?,
        stock = ?,
        low_stock_alert = ?
      WHERE id = ?
      `,
      [
        name,
        sku,
        barcode || null,
        category,
        price,
        hsnCode,
        gstRate,
        stock,
        lowStockAlert,
        id,
      ]
    );

    return result.affectedRows;
  },

  // DELETE ITEM
  async delete(id) {
    const [result] = await pool.query(
      "DELETE FROM items WHERE id = ?",
      [id]
    );

    return result.affectedRows;
  },
};

export default Item;