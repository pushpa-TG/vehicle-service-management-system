const { getPool } = require('../config/db');

const CustomerModel = {
  async getAll(search = '') {
    const db = await getPool();
    let sql = `
      SELECT c.*,
        (SELECT COUNT(*) FROM vehicles v WHERE v.customer_id = c.id) AS vehicle_count,
        (SELECT COUNT(*) FROM bookings b WHERE b.customer_id = c.id) AS booking_count
      FROM customers c
    `;
    const params = [];
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ` WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ? OR c.customer_code LIKE ? OR c.city LIKE ?`;
      params.push(term, term, term, term, term);
    }
    sql += ' ORDER BY c.id DESC';
    const [rows] = await db.execute(sql, params);
    return rows;
  },

  async getById(id) {
    const db = await getPool();
    const [rows] = await db.execute('SELECT * FROM customers WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async getByUserId(userId) {
    const db = await getPool();
    const [rows] = await db.execute('SELECT * FROM customers WHERE user_id = ?', [userId]);
    return rows[0] || null;
  },

  async create({ user_id = null, customer_code, name, email, phone, address, city }) {
    const db = await getPool();
    const [result] = await db.execute(
      'INSERT INTO customers (user_id, customer_code, name, email, phone, address, city) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [user_id, customer_code, name, email, phone, address || '', city || '']
    );
    return result.insertId;
  },

  async update(id, { name, email, phone, address, city }) {
    const db = await getPool();
    const [result] = await db.execute(
      'UPDATE customers SET name = ?, email = ?, phone = ?, address = ?, city = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, email, phone, address || '', city || '', id]
    );
    return result.affectedRows;
  },

  async delete(id) {
    const db = await getPool();
    const customer = await this.getById(id);
    const [result] = await db.execute('DELETE FROM customers WHERE id = ?', [id]);
    if (customer && customer.user_id) {
      await db.execute('DELETE FROM users WHERE id = ? AND role = ?', [customer.user_id, 'customer']);
    }
    return result.affectedRows;
  },

  async generateNextCode() {
    const db = await getPool();
    const [rows] = await db.execute('SELECT id FROM customers ORDER BY id DESC LIMIT 1');
    const nextNum = (rows[0]?.id || 0) + 1001;
    return `CUST-${nextNum}`;
  }
};

module.exports = CustomerModel;
