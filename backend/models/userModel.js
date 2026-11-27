import { pool } from "../config/db.js";

const User = {
  async create(userData, connection = pool) {
    const {
      name,
      email,
      password,
      role = "Staff",
      isActive = true,
    } = userData;

    const [result] = await connection.query(
      `
      INSERT INTO users
      (name, email, password, role, is_active)
      VALUES (?, ?, ?, ?, ?)
      `,
      [
        name,
        email.toLowerCase().trim(),
        password,
        role,
        isActive,
      ]
    );

    return this.findById(result.insertId, connection);
  },

  async findById(id, connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        id,
        name,
        email,
        password,
        role,
        is_active AS isActive,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM users
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    return rows.length ? rows[0] : null;
  },


  async findByEmail(email, connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        id,
        name,
        email,
        password,
        role,
        is_active AS isActive,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM users
      WHERE email = ?
      LIMIT 1
      `,
      [email.toLowerCase().trim()]
    );

    return rows.length ? rows[0] : null;
  },


  async findOne(query, connection = pool) {
    if (!query?.email) {
      return null;
    }

    const [rows] = await connection.query(
      `
      SELECT
        id,
        name,
        email,
        password,
        role,
        is_active AS isActive,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM users
      WHERE email = ?
      LIMIT 1
      `,
      [query.email.toLowerCase().trim()]
    );

    return rows.length ? rows[0] : null;
  },

  async findAll(connection = pool) {
    const [rows] = await connection.query(
      `
      SELECT
        id,
        name,
        email,
        password,
        role,
        is_active AS isActive,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM users
      ORDER BY id DESC
      `
    );

    return rows;
  },

  async update(id, userData, connection = pool) {
    const {
      name,
      email,
      password,
      role,
      isActive,
    } = userData;

    const fields = [];
    const values = [];

    if (name !== undefined) {
      fields.push("name = ?");
      values.push(name);
    }

    if (email !== undefined) {
      fields.push("email = ?");
      values.push(email.toLowerCase().trim());
    }

    if (password !== undefined) {
      fields.push("password = ?");
      values.push(password);
    }

    if (role !== undefined) {
      fields.push("role = ?");
      values.push(role);
    }

    if (isActive !== undefined) {
      fields.push("is_active = ?");
      values.push(isActive);
    }

    if (fields.length === 0) {
      return this.findById(id, connection);
    }

    values.push(id);

    await connection.query(
      `
      UPDATE users
      SET ${fields.join(", ")}
      WHERE id = ?
      `,
      values
    );

    return this.findById(id, connection);
  },

  async delete(id, connection = pool) {
    const [result] = await connection.query(
      "DELETE FROM users WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  },
};

export default User;