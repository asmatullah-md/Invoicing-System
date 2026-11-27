import { pool } from "../config/db.js";

const mapInvoice = (invoice, items = []) => {
  return {
    id: invoice.id,
    invoiceNumber: invoice.invoice_number,

    customer: {
      customerId: invoice.customer_id,
      name: invoice.customer_name,
      gstin: invoice.customer_gstin,
      state: invoice.customer_state,
    },

    items: items.map((item) => ({
      productId: item.product_id,
      name: item.name,
      hsnCode: item.hsn_code,
      quantity: Number(item.quantity),
      price: Number(item.price),
      gstRate: Number(item.gst_rate),
      taxableAmount: Number(item.taxable_amount),
      gstAmount: Number(item.gst_amount),
      totalAmount: Number(item.total_amount),
    })),

    summary: {
      totalTaxableAmount: Number(invoice.total_taxable_amount),
      totalCGST: Number(invoice.total_cgst),
      totalSGST: Number(invoice.total_sgst),
      totalIGST: Number(invoice.total_igst),
      totalGST: Number(invoice.total_gst),
      grandTotal: Number(invoice.grand_total),
    },

    status: invoice.status,
    dueDate: invoice.due_date,
    qrCodeUrl: invoice.qr_code_url,

    isRecurring: Boolean(invoice.is_recurring),

    recurringConfig: {
      frequency: invoice.recurring_frequency,
      nextGenerationDate: invoice.next_generation_date,
      endByDate: invoice.end_by_date,
    },

    createdAt: invoice.created_at,
    updatedAt: invoice.updated_at,
  };
};

const getInvoiceItems = async (invoiceId, connection = pool) => {
  const [items] = await connection.query(
    `
    SELECT
      id,
      invoice_id,
      product_id,
      name,
      hsn_code,
      quantity,
      price,
      gst_rate,
      taxable_amount,
      gst_amount,
      total_amount
    FROM invoice_items
    WHERE invoice_id = ?
    ORDER BY id ASC
    `,
    [invoiceId]
  );

  return items;
};

const Invoice = {
  // --------------------------------------------------
  // CREATE INVOICE
  // --------------------------------------------------
  async create(invoiceData, connection = pool) {
    const {
      invoiceNumber,
      customer,
      items,
      summary,
      status = "Unpaid",
      dueDate,
      qrCodeUrl = null,
      isRecurring = false,
      recurringConfig = {},
    } = invoiceData;

    const [invoiceResult] = await connection.query(
      `
      INSERT INTO invoices (
        invoice_number,
        customer_id,
        customer_name,
        customer_gstin,
        customer_state,
        total_taxable_amount,
        total_cgst,
        total_sgst,
        total_igst,
        total_gst,
        grand_total,
        status,
        due_date,
        qr_code_url,
        is_recurring,
        recurring_frequency,
        next_generation_date,
        end_by_date
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        invoiceNumber,
        customer.customerId,
        customer.name,
        customer.gstin,
        customer.state,
        summary.totalTaxableAmount,
        summary.totalCGST,
        summary.totalSGST,
        summary.totalIGST,
        summary.totalGST,
        summary.grandTotal,
        status,
        dueDate,
        qrCodeUrl,
        isRecurring,
        recurringConfig.frequency || "None",
        recurringConfig.nextGenerationDate || null,
        recurringConfig.endByDate || null,
      ]
    );

    const invoiceId = invoiceResult.insertId;

    for (const item of items) {
      await connection.query(
        `
        INSERT INTO invoice_items (
          invoice_id,
          product_id,
          name,
          hsn_code,
          quantity,
          price,
          gst_rate,
          taxable_amount,
          gst_amount,
          total_amount
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          invoiceId,
          item.productId,
          item.name,
          item.hsnCode,
          item.quantity,
          item.price,
          item.gstRate,
          item.taxableAmount,
          item.gstAmount,
          item.totalAmount,
        ]
      );
    }

    return invoiceId;
  },

  // --------------------------------------------------
  // GET ALL INVOICES
  // --------------------------------------------------
  async findAll(status = null, connection = pool) {
    let query = `
      SELECT
        id,
        invoice_number,
        customer_id,
        customer_name,
        customer_gstin,
        customer_state,
        total_taxable_amount,
        total_cgst,
        total_sgst,
        total_igst,
        total_gst,
        grand_total,
        status,
        due_date,
        qr_code_url,
        is_recurring,
        recurring_frequency,
        next_generation_date,
        end_by_date,
        created_at,
        updated_at
      FROM invoices
    `;

    const params = [];

    if (status) {
      query += ` WHERE status = ?`;
      params.push(status);
    }

    query += ` ORDER BY created_at DESC`;

    const [invoices] = await pool.query(query, params);

    const result = [];

    for (const invoice of invoices) {
      const items = await getInvoiceItems(invoice.id);
      result.push(mapInvoice(invoice, items));
    }

    return result;
  },

  // --------------------------------------------------
  // GET INVOICE BY ID
  // --------------------------------------------------
  async findById(id, connection = pool) {
    const [invoices] = await connection.query(
      `
      SELECT
        id,
        invoice_number,
        customer_id,
        customer_name,
        customer_gstin,
        customer_state,
        total_taxable_amount,
        total_cgst,
        total_sgst,
        total_igst,
        total_gst,
        grand_total,
        status,
        due_date,
        qr_code_url,
        is_recurring,
        recurring_frequency,
        next_generation_date,
        end_by_date,
        created_at,
        updated_at
      FROM invoices
      WHERE id = ?
      `,
      [id]
    );

    if (invoices.length === 0) {
      return null;
    }

    const items = await getInvoiceItems(id, connection);

    return mapInvoice(invoices[0], items);
  },

  async findByIdForUpdate(id, connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        id,
        invoice_number,
        customer_id,
        customer_name,
        customer_gstin,
        customer_state,
        total_taxable_amount,
        total_cgst,
        total_sgst,
        total_igst,
        total_gst,
        grand_total,
        status,
        due_date,
        qr_code_url,
        is_recurring,
        recurring_frequency,
        next_generation_date,
        end_by_date,
        created_at,
        updated_at
      FROM invoices
      WHERE id = ?
      FOR UPDATE
      `,
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    const items = await getInvoiceItems(id, connection);

    return mapInvoice(rows[0], items);
},

  // --------------------------------------------------
  // UPDATE INVOICE
  // --------------------------------------------------
  async update(id, invoiceData, connection = pool) {
    const {
      summary,
      status,
      dueDate,
      items,
    } = invoiceData;

    await connection.query(
      `
      UPDATE invoices
      SET
        total_taxable_amount = ?,
        total_cgst = ?,
        total_sgst = ?,
        total_igst = ?,
        total_gst = ?,
        grand_total = ?,
        status = ?,
        due_date = ?
      WHERE id = ?
      `,
      [
        summary.totalTaxableAmount,
        summary.totalCGST,
        summary.totalSGST,
        summary.totalIGST,
        summary.totalGST,
        summary.grandTotal,
        status,
        dueDate,
        id,
      ]
    );

    if (items) {
      await connection.query(
        `DELETE FROM invoice_items WHERE invoice_id = ?`,
        [id]
      );

      for (const item of items) {
        await connection.query(
          `
          INSERT INTO invoice_items (
            invoice_id,
            product_id,
            name,
            hsn_code,
            quantity,
            price,
            gst_rate,
            taxable_amount,
            gst_amount,
            total_amount
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [
            id,
            item.productId,
            item.name,
            item.hsnCode,
            item.quantity,
            item.price,
            item.gstRate,
            item.taxableAmount,
            item.gstAmount,
            item.totalAmount,
          ]
        );
      }
    }

    return true;
  },

  // --------------------------------------------------
  // UPDATE RECURRING CONFIG
  // --------------------------------------------------
  async updateRecurringConfig(id, recurringConfig, isRecurring = true, connection = pool) {
    await connection.query(
      `
      UPDATE invoices
      SET
        is_recurring = ?,
        recurring_frequency = ?,
        next_generation_date = ?,
        end_by_date = ?
      WHERE id = ?
      `,
      [
        isRecurring,
        recurringConfig.frequency || "None",
        recurringConfig.nextGenerationDate || null,
        recurringConfig.endByDate || null,
        id,
      ]
    );

    return true;
  },

  // --------------------------------------------------
  // UPDATE STATUS
  // --------------------------------------------------
  async updateStatus(id, status, connection = pool) {
    const [result] = await connection.query(
      `
      UPDATE invoices
      SET status = ?
      WHERE id = ?
      `,
      [status, id]
    );

    return result.affectedRows;
  },

  // --------------------------------------------------
  // GET RECURRING INVOICES
  // --------------------------------------------------
  async findRecurringInvoices(connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        id,
        invoice_number,
        customer_id,
        customer_name,
        customer_gstin,
        customer_state,
        total_taxable_amount,
        total_cgst,
        total_sgst,
        total_igst,
        total_gst,
        grand_total,
        status,
        due_date,
        qr_code_url,
        is_recurring,
        recurring_frequency,
        next_generation_date,
        end_by_date,
        created_at,
        updated_at
      FROM invoices
      WHERE is_recurring = TRUE
        AND next_generation_date IS NOT NULL
        AND next_generation_date <= CURDATE()
        AND status <> 'Cancelled'
      ORDER BY next_generation_date ASC
      `
    );

    const result = [];

    for (const invoice of rows) {
      const items = await getInvoiceItems(invoice.id, connection);
      result.push(mapInvoice(invoice, items));
    }

    return result;
  },

  // --------------------------------------------------
  // GST SUMMARY REPORT
  // --------------------------------------------------
  async getGstSummaryReport(startDate, endDate) {
    const [rows] = await pool.query(
      `
      SELECT
        ii.gst_rate AS gstRate,

        SUM(ii.taxable_amount) AS taxableAmount,
        SUM(
          CASE
            WHEN i.customer_state = 'West Bengal'
            THEN ii.gst_amount / 2
            ELSE 0
          END
        ) AS cgst,

        SUM(
          CASE
            WHEN i.customer_state = 'West Bengal'
            THEN ii.gst_amount / 2
            ELSE 0
          END
        ) AS sgst,

        SUM(
          CASE
            WHEN i.customer_state <> 'West Bengal'
            THEN ii.gst_amount
            ELSE 0
          END
        ) AS igst,

        SUM(ii.gst_amount) AS gstCollected,
        SUM(ii.quantity) AS itemCount

      FROM invoice_items ii
      INNER JOIN invoices i
        ON i.id = ii.invoice_id

      WHERE i.status <> 'Cancelled'
        AND DATE(i.created_at) BETWEEN ? AND ?

      GROUP BY ii.gst_rate
      ORDER BY ii.gst_rate
      `,
      [startDate, endDate]
    );

    return rows.map((row) => ({
      gstRate: Number(row.gstRate),
      taxableAmount: Number(row.taxableAmount),
      cgst: Number(row.cgst),
      sgst: Number(row.sgst),
      igst: Number(row.igst),
      gstCollected: Number(row.gstCollected),
      itemCount: Number(row.itemCount),
    }));
  },

  // --------------------------------------------------
  // B2B EXPORT LEDGER
  // --------------------------------------------------
  async getB2BExportLedger(startDate, endDate) {
    const [rows] = await pool.query(
      `
      SELECT
        customer_gstin AS gstin,
        MAX(customer_name) AS name,
        MAX(customer_state) AS state,
        COUNT(id) AS invoiceCount,
        SUM(total_taxable_amount) AS taxableAmount,
        SUM(total_gst) AS gstAmount,
        SUM(grand_total) AS grandTotal

      FROM invoices

      WHERE status <> 'Cancelled'
        AND customer_gstin IS NOT NULL
        AND customer_gstin <> ''
        AND DATE(created_at) BETWEEN ? AND ?

      GROUP BY customer_gstin

      ORDER BY name ASC
      `,
      [startDate, endDate]
    );

    return rows.map((row) => ({
      customerGSTIN: row.gstin,
      customerName: row.name,
      placeOfSupply: row.state,
      invoiceCount: Number(row.invoiceCount),
      totalTaxableValue: Number(row.taxableAmount),
      totalGST: Number(row.gstAmount),
      totalInvoiceValue: Number(row.grandTotal),
    }));
  },
};

export default Invoice;