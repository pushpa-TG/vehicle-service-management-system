const { getPool } = require('../config/db');

const ServiceModel = {
  async getAll({ search = '', activeOnly = false } = {}) {
    const db = await getPool();
    let sql = 'SELECT * FROM services WHERE 1=1';
    const params = [];

    if (activeOnly) {
      sql += ' AND is_active = 1';
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ' AND (service_name LIKE ? OR category LIKE ? OR service_code LIKE ? OR description LIKE ?)';
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY id ASC';
    const [rows] = await db.execute(sql, params);
    return rows;
  },

  async getById(id) {
    const db = await getPool();
    const [rows] = await db.execute('SELECT * FROM services WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async create({
    service_code,
    service_name,
    category,
    description,
    base_price,
    estimated_duration_mins,
    is_active = 1
  }) {
    const db = await getPool();
    const [result] = await db.execute(
      `INSERT INTO services (service_code, service_name, category, description, base_price, estimated_duration_mins, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        service_code,
        service_name.trim(),
        category || 'Maintenance',
        description || '',
        Number(base_price),
        Number(estimated_duration_mins || 60),
        is_active ? 1 : 0
      ]
    );
    return result.insertId;
  },

  async update(
    id,
    {
      service_name,
      category,
      description,
      base_price,
      estimated_duration_mins,
      is_active
    }
  ) {
    const db = await getPool();
    const [result] = await db.execute(
      `UPDATE services
       SET service_name = ?, category = ?, description = ?, base_price = ?,
           estimated_duration_mins = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        service_name.trim(),
        category || 'Maintenance',
        description || '',
        Number(base_price),
        Number(estimated_duration_mins || 60),
        is_active !== undefined ? (is_active ? 1 : 0) : 1,
        id
      ]
    );
    return result.affectedRows;
  },

  async delete(id) {
    const db = await getPool();
    const [result] = await db.execute('DELETE FROM services WHERE id = ?', [id]);
    return result.affectedRows;
  },

  async generateNextCode() {
    const db = await getPool();
    const [rows] = await db.execute('SELECT id FROM services ORDER BY id DESC LIMIT 1');
    const nextNum = String((rows[0]?.id || 0) + 1).padStart(3, '0');
    return `SRV-${nextNum}`;
  }
};

module.exports = ServiceModel;
