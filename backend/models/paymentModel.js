import { pool } from "../config/db.js";

// Convert MySQL row into the same style
// that the old MongoDB model returned.
const mapPayment = (payment) => {
  return {
    id: payment.id,

    invoiceId: payment.invoice_id,

    amountPaid: Number(payment.amount_paid),

    paymentMethod: payment.payment_method,

    transactionReference: payment.transaction_reference,

    paymentDate: payment.payment_date,

    status: payment.status,

    collectedBy: {
      id: payment.collected_by,
      name: payment.collected_by_name,
      email: payment.collected_by_email,
    },

    notes: payment.notes,

    invoiceNumber: payment.invoice_number || null,

    createdAt: payment.created_at,

    updatedAt: payment.updated_at,
  };
};

const Payment = {

  // CREATE PAYMENT
  async create(paymentData, connection = pool) {
    const {
      invoiceId,
      amountPaid,
      paymentMethod,
      transactionReference,
      paymentDate,
      status = "Captured",
      collectedBy,
      notes,
    } = paymentData;

    const [result] = await connection.query(
      `
      INSERT INTO payments (
        invoice_id,
        amount_paid,
        payment_method,
        transaction_reference,
        payment_date,
        status,
        collected_by,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        invoiceId,
        amountPaid,
        paymentMethod,
        transactionReference || null,
        paymentDate || new Date(),
        status,
        collectedBy,
        notes || null,
      ]
    );

    // Return the complete newly created payment
    return await this.findById(result.insertId, connection);
  },

  // GET PAYMENT BY ID
  async findById(id, connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        p.id,
        p.invoice_id,
        p.amount_paid,
        p.payment_method,
        p.transaction_reference,
        p.payment_date,
        p.status,
        p.collected_by,
        p.notes,
        p.created_at,
        p.updated_at,

        u.name AS collected_by_name,
        u.email AS collected_by_email,

        i.invoice_number

      FROM payments p

      LEFT JOIN users u
        ON p.collected_by = u.id

      LEFT JOIN invoices i
        ON p.invoice_id = i.id

      WHERE p.id = ?
      `,
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    return mapPayment(rows[0]);
  },

  // GET PAYMENTS FOR ONE INVOICE
  async findByInvoiceId(invoiceId, status = null, connection = pool) {
    let query = `
      SELECT
        p.id,
        p.invoice_id,
        p.amount_paid,
        p.payment_method,
        p.transaction_reference,
        p.payment_date,
        p.status,
        p.collected_by,
        p.notes,
        p.created_at,
        p.updated_at,

        u.name AS collected_by_name,
        u.email AS collected_by_email,

        i.invoice_number

      FROM payments p

      LEFT JOIN users u
        ON p.collected_by = u.id

      LEFT JOIN invoices i
        ON p.invoice_id = i.id

      WHERE p.invoice_id = ?
    `;

    const params = [invoiceId];

    if (status) {
      query += ` AND p.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY p.created_at DESC`;

    const [rows] = await connection.query(query, params);

    return rows.map((payment) => mapPayment(payment));
  },

  // GET CAPTURED PAYMENTS AND LOCK THEM
  // Used during payment/refund transactions.
  async findCapturedPayments(invoiceId, connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        id,
        amount_paid,
        status
      FROM payments
      WHERE invoice_id = ?
        AND status = 'Captured'
      ORDER BY id
      FOR UPDATE
      `,
      [invoiceId]
    );

    return rows;
  },

  // GET TOTAL CAPTURED PAYMENT
  async getTotalCaptured(invoiceId, connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        COALESCE(SUM(amount_paid), 0) AS totalPaid
      FROM payments
      WHERE invoice_id = ?
        AND status = 'Captured'
      `,
      [invoiceId]
    );

    return Number(rows[0].totalPaid);
  },

  // UPDATE PAYMENT STATUS
  async updateStatus(id, status, connection = pool) {
    const [result] = await connection.query(
      `
      UPDATE payments
      SET status = ?
      WHERE id = ?
      `,
      [status, id]
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return await this.findById(id, connection);
  },

  // REFUND PAYMENT
  async refund(id, connection = pool) {
    return await this.updateStatus(id, "Refunded", connection);
  },

  // GET ALL PAYMENTS
  async findAll(connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        p.id,
        p.invoice_id,
        p.amount_paid,
        p.payment_method,
        p.transaction_reference,
        p.payment_date,
        p.status,
        p.collected_by,
        p.notes,
        p.created_at,
        p.updated_at,

        u.name AS collected_by_name,
        u.email AS collected_by_email,

        i.invoice_number

      FROM payments p

      LEFT JOIN users u
        ON p.collected_by = u.id

      LEFT JOIN invoices i
        ON p.invoice_id = i.id

      ORDER BY p.created_at DESC
      `
    );

    return rows.map((payment) => mapPayment(payment));
  },
};

export default Payment;