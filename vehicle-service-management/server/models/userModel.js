const { getPool } = require('../config/db');

const UserModel = {
  async findByEmail(email) {
    const db = await getPool();
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  },

  async findById(id) {
    const db = await getPool();
    const [rows] = await db.execute(
      'SELECT id, name, email, phone, role, status, created_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  },

  async create({ name, email, password_hash, phone, role = 'customer' }) {
    const db = await getPool();
    const [result] = await db.execute(
      'INSERT INTO users (name, email, password_hash, phone, role, status) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, password_hash, phone || '', role, 'active']
    );
    return result.insertId;
  },

  async updateProfile(id, { name, phone, email }) {
    const db = await getPool();
    await db.execute(
      'UPDATE users SET name = ?, phone = ?, email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, phone, email, id]
    );
  },

  async updatePassword(id, password_hash) {
    const db = await getPool();
    await db.execute(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [password_hash, id]
    );
  }
};

module.exports = UserModel;
