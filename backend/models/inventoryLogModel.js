import { pool } from "../config/db.js";

const InventoryLog = {

  // CREATE INVENTORY LOG
  async create(logData, connection = pool) {
    const {
      productId,
      warehouseName,
      transactionType,
      quantityChanged,
      postMovementStock,
      reason,
      performedBy,
      notes,
    } = logData;

    const [result] = await connection.query(
      `
      INSERT INTO inventory_logs (
        product_id,
        warehouse_name,
        transaction_type,
        quantity_changed,
        post_movement_stock,
        reason,
        performed_by,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        productId,
        warehouseName || "Main Hub",
        transactionType,
        quantityChanged,
        postMovementStock,
        reason,
        performedBy,
        notes || null,
      ]
    );

    return result.insertId;
  },

  // GET INVENTORY LOGS FOR A PRODUCT
  async findByProductId(
    productId,
    warehouse = null,
    connection = pool
  ) {

    let query = `
      SELECT
        il.id,
        il.product_id,
        il.warehouse_name,
        il.transaction_type,
        il.quantity_changed,
        il.post_movement_stock,
        il.reason,
        il.performed_by,
        il.notes,
        il.created_at,
        il.updated_at,

        u.name AS performed_by_name,
        u.email AS performed_by_email

      FROM inventory_logs il

      LEFT JOIN users u
        ON il.performed_by = u.id

      WHERE il.product_id = ?
    `;

    const params = [productId];

    if (warehouse) {
      query += ` AND il.warehouse_name = ?`;
      params.push(warehouse);
    }

    query += ` ORDER BY il.created_at DESC`;

    const [rows] = await connection.query(query, params);

    return rows.map((log) => ({
      id: log.id,

      productId: log.product_id,

      warehouseName: log.warehouse_name,

      transactionType: log.transaction_type,

      quantityChanged: Number(log.quantity_changed),

      postMovementStock: Number(
        log.post_movement_stock
      ),

      reason: log.reason,

      performedBy: {
        id: log.performed_by,
        name: log.performed_by_name,
        email: log.performed_by_email,
      },

      notes: log.notes,

      createdAt: log.created_at,
      updatedAt: log.updated_at,
    }));
  },

  // GET ALL INVENTORY LOGS
  async findAll(connection = pool) {

    const [rows] = await connection.query(
      `
      SELECT
        il.id,
        il.product_id,
        il.warehouse_name,
        il.transaction_type,
        il.quantity_changed,
        il.post_movement_stock,
        il.reason,
        il.performed_by,
        il.notes,
        il.created_at,
        il.updated_at,

        u.name AS performed_by_name,
        u.email AS performed_by_email

      FROM inventory_logs il

      LEFT JOIN users u
        ON il.performed_by = u.id

      ORDER BY il.created_at DESC
      `
    );

    return rows;
  },
};

export default InventoryLog;