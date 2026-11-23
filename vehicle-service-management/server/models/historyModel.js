const { getPool } = require('../config/db');

const HistoryModel = {
  async getAll({ customerId = null, vehicleId = null, search = '' } = {}) {
    const db = await getPool();
    let sql = `
      SELECT sh.*,
             b.booking_code,
             c.name AS customer_name, c.phone AS customer_phone, c.customer_code,
             v.registration_number, v.brand, v.model, v.vehicle_type, v.fuel_type,
             m.name AS mechanic_name, m.mechanic_code,
             i.invoice_number, i.id AS invoice_id, i.payment_status
      FROM service_history sh
      JOIN bookings b ON sh.booking_id = b.id
      JOIN customers c ON sh.customer_id = c.id
      JOIN vehicles v ON sh.vehicle_id = v.id
      LEFT JOIN mechanics m ON sh.mechanic_id = m.id
      LEFT JOIN invoices i ON i.booking_id = sh.booking_id
      WHERE 1=1
    `;
    const params = [];

    if (customerId) {
      sql += ' AND sh.customer_id = ?';
      params.push(customerId);
    }
    if (vehicleId) {
      sql += ' AND sh.vehicle_id = ?';
      params.push(vehicleId);
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ` AND (v.registration_number LIKE ? OR v.brand LIKE ? OR v.model LIKE ? OR c.name LIKE ? OR sh.service_types_summary LIKE ? OR b.booking_code LIKE ?)`;
      params.push(term, term, term, term, term, term);
    }

    sql += ' ORDER BY sh.completed_date DESC, sh.id DESC';
    const [rows] = await db.execute(sql, params);
    return rows;
  }
};

module.exports = HistoryModel;
