const { getPool } = require('../config/db');

const MechanicModel = {
  async getAll({ search = '', availability = '' } = {}) {
    const db = await getPool();
    let sql = `
      SELECT m.*,
        (SELECT COUNT(*) FROM bookings b WHERE b.mechanic_id = m.id AND b.status IN ('Assigned', 'In Progress')) AS active_jobs
      FROM mechanics m
      WHERE 1=1
    `;
    const params = [];

    if (availability) {
      sql += ' AND m.availability = ?';
      params.push(availability);
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ' AND (m.name LIKE ? OR m.specialization LIKE ? OR m.mechanic_code LIKE ? OR m.phone LIKE ?)';
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY m.id ASC';
    const [rows] = await db.execute(sql, params);
    return rows;
  },

  async getById(id) {
    const db = await getPool();
    const [rows] = await db.execute('SELECT * FROM mechanics WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async create({
    mechanic_code,
    name,
    phone,
    email,
    specialization,
    experience_years,
    availability,
    hourly_rate
  }) {
    const db = await getPool();
    const [result] = await db.execute(
      `INSERT INTO mechanics (mechanic_code, name, phone, email, specialization, experience_years, availability, hourly_rate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        mechanic_code,
        name.trim(),
        phone.trim(),
        email || '',
        specialization.trim(),
        Number(experience_years || 1),
        availability || 'Available',
        Number(hourly_rate || 500)
      ]
    );
    return result.insertId;
  },

  async update(
    id,
    { name, phone, email, specialization, experience_years, availability, hourly_rate }
  ) {
    const db = await getPool();
    const [result] = await db.execute(
      `UPDATE mechanics
       SET name = ?, phone = ?, email = ?, specialization = ?,
           experience_years = ?, availability = ?, hourly_rate = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        name.trim(),
        phone.trim(),
        email || '',
        specialization.trim(),
        Number(experience_years || 1),
        availability || 'Available',
        Number(hourly_rate || 500),
        id
      ]
    );
    return result.affectedRows;
  },

  async delete(id) {
    const db = await getPool();
    const [result] = await db.execute('DELETE FROM mechanics WHERE id = ?', [id]);
    return result.affectedRows;
  },

  async generateNextCode() {
    const db = await getPool();
    const [rows] = await db.execute('SELECT id FROM mechanics ORDER BY id DESC LIMIT 1');
    const nextNum = String((rows[0]?.id || 0) + 1).padStart(2, '0');
    return `MECH-${nextNum}`;
  }
};

module.exports = MechanicModel;
