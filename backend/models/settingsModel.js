import { pool } from "../config/db.js";

const Settings = {
  async getSettings(connection = pool) {
    const [rows] = await connection.query(`
      SELECT
        id,
        company_name AS companyName,
        gstin,
        address,
        state,
        upi_vpa AS upiVpa,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM settings
      ORDER BY id ASC
      LIMIT 1
    `);

    if (rows.length === 0) {
      return {
        companyName: "Ultimate Coder PVT LTD",
        gstin: "19AAAAA0000A1Z5",
        address: "16A, Park Street, Kolkata",
        state: "West Bengal",
        upiVpa: "mdafnannaushad@okicici",
      };
    }

    return rows[0];
  },

  async updateSettings(settingsData, connection = pool) {
    const {
      companyName,
      gstin,
      address,
      state,
      upiVpa,
    } = settingsData;

    const [rows] = await connection.query(
      "SELECT id FROM settings ORDER BY id ASC LIMIT 1"
    );

    if (rows.length === 0) {
      const [result] = await connection.query(
        `
        INSERT INTO settings
        (company_name, gstin, address, state, upi_vpa)
        VALUES (?, ?, ?, ?, ?)
        `,
        [
          companyName,
          gstin?.toUpperCase().trim(),
          address,
          state,
          upiVpa || null,
        ]
      );

      return result.insertId;
    }

    await connection.query(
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
        gstin?.toUpperCase().trim(),
        address,
        state,
        upiVpa || null,
        rows[0].id,
      ]
    );

    return rows[0].id;
  },
};

export default Settings;