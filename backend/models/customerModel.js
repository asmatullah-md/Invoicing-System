import { pool } from "../config/db.js";

const Customer = {
  // CREATE CUSTOMER
  async create(customerData) {
    const {
      name,
      gstin,
      email,
      phone,
      billingAddress,
      shippingAddress,
    } = customerData;

    const [result] = await pool.query(
      `INSERT INTO customers
      (
        name,
        gstin,
        email,
        phone,
        billing_street,
        billing_city,
        billing_state,
        billing_zip_code,
        shipping_street,
        shipping_city,
        shipping_state,
        shipping_zip_code
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        gstin,
        email,
        phone,

        billingAddress.street,
        billingAddress.city,
        billingAddress.state,
        billingAddress.zipCode,

        shippingAddress.street,
        shippingAddress.city,
        shippingAddress.state,
        shippingAddress.zipCode,
      ]
    );

    return result.insertId;
  },

  // GET ALL CUSTOMERS
  async findAll() {
    const [rows] = await pool.query(`
      SELECT
        id,
        name,
        gstin,
        email,
        phone,

        billing_street,
        billing_city,
        billing_state,
        billing_zip_code,

        shipping_street,
        shipping_city,
        shipping_state,
        shipping_zip_code,

        created_at,
        updated_at

      FROM customers
      ORDER BY created_at DESC
    `);

    return rows.map((customer) => ({
      id: customer.id,
      name: customer.name,
      gstin: customer.gstin,
      email: customer.email,
      phone: customer.phone,

      billingAddress: {
        street: customer.billing_street,
        city: customer.billing_city,
        state: customer.billing_state,
        zipCode: customer.billing_zip_code,
      },

      shippingAddress: {
        street: customer.shipping_street,
        city: customer.shipping_city,
        state: customer.shipping_state,
        zipCode: customer.shipping_zip_code,
      },

      createdAt: customer.created_at,
      updatedAt: customer.updated_at,
    }));
  },

  // GET CUSTOMER BY ID
  // GET CUSTOMER BY ID
async findById(id, connection = pool) {
  const [rows] = await connection.query(
    `
    SELECT
      id,
      name,
      gstin,
      email,
      phone,

      billing_street,
      billing_city,
      billing_state,
      billing_zip_code,

      shipping_street,
      shipping_city,
      shipping_state,
      shipping_zip_code,

      created_at,
      updated_at

    FROM customers
    WHERE id = ?
    `,
    [id]
  );

  if (rows.length === 0) {
    return null;
  }

  const customer = rows[0];

  return {
    id: customer.id,
    name: customer.name,
    gstin: customer.gstin,
    email: customer.email,
    phone: customer.phone,

    billingAddress: {
      street: customer.billing_street,
      city: customer.billing_city,
      state: customer.billing_state,
      zipCode: customer.billing_zip_code,
    },

    shippingAddress: {
      street: customer.shipping_street,
      city: customer.shipping_city,
      state: customer.shipping_state,
      zipCode: customer.shipping_zip_code,
    },

    createdAt: customer.created_at,
    updatedAt: customer.updated_at,
  };
},

  // FIND CUSTOMER BY GSTIN
  async findByGstin(gstin) {
    const [rows] = await pool.query(
      `
      SELECT
        id,
        name,
        gstin,
        email,
        phone,

        billing_street,
        billing_city,
        billing_state,
        billing_zip_code,

        shipping_street,
        shipping_city,
        shipping_state,
        shipping_zip_code,

        created_at,
        updated_at

      FROM customers
      WHERE gstin = ?
      `,
      [gstin]
    );

    if (rows.length === 0) {
      return null;
    }

    const customer = rows[0];

    return {
      id: customer.id,
      name: customer.name,
      gstin: customer.gstin,
      email: customer.email,
      phone: customer.phone,

      billingAddress: {
        street: customer.billing_street,
        city: customer.billing_city,
        state: customer.billing_state,
        zipCode: customer.billing_zip_code,
      },

      shippingAddress: {
        street: customer.shipping_street,
        city: customer.shipping_city,
        state: customer.shipping_state,
        zipCode: customer.shipping_zip_code,
      },

      createdAt: customer.created_at,
      updatedAt: customer.updated_at,
    };
  },

  // UPDATE CUSTOMER
  async update(id, customerData) {
    const {
      name,
      gstin,
      email,
      phone,
      billingAddress,
      shippingAddress,
    } = customerData;

    const [result] = await pool.query(
      `
      UPDATE customers SET

        name = ?,
        gstin = ?,
        email = ?,
        phone = ?,

        billing_street = ?,
        billing_city = ?,
        billing_state = ?,
        billing_zip_code = ?,

        shipping_street = ?,
        shipping_city = ?,
        shipping_state = ?,
        shipping_zip_code = ?

      WHERE id = ?
      `,
      [
        name,
        gstin,
        email,
        phone,

        billingAddress.street,
        billingAddress.city,
        billingAddress.state,
        billingAddress.zipCode,

        shippingAddress.street,
        shippingAddress.city,
        shippingAddress.state,
        shippingAddress.zipCode,

        id,
      ]
    );

    return result.affectedRows;
  },

  // DELETE CUSTOMER
  async delete(id) {
    const [result] = await pool.query(
      "DELETE FROM customers WHERE id = ?",
      [id]
    );

    return result.affectedRows;
  },
};

export default Customer;