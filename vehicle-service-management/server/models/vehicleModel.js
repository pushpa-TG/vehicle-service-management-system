const { getPool } = require('../config/db');

const VehicleModel = {
  async getAll({ customerId = null, search = '', fuelType = '', vehicleType = '' } = {}) {
    const db = await getPool();
    let sql = `
      SELECT v.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.customer_code
      FROM vehicles v
      JOIN customers c ON v.customer_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (customerId) {
      sql += ' AND v.customer_id = ?';
      params.push(customerId);
    }
    if (fuelType) {
      sql += ' AND v.fuel_type = ?';
      params.push(fuelType);
    }
    if (vehicleType) {
      sql += ' AND v.vehicle_type = ?';
      params.push(vehicleType);
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ' AND (v.registration_number LIKE ? OR v.brand LIKE ? OR v.model LIKE ? OR c.name LIKE ?)';
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY v.id DESC';
    const [rows] = await db.execute(sql, params);
    return rows;
  },

  async getById(id) {
    const db = await getPool();
    const [rows] = await db.execute(
      `SELECT v.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
       FROM vehicles v
       JOIN customers c ON v.customer_id = c.id
       WHERE v.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async create({
    customer_id,
    registration_number,
    brand,
    model,
    vehicle_type,
    manufacturing_year,
    fuel_type,
    color,
    mileage_km
  }) {
    const db = await getPool();
    const [result] = await db.execute(
      `INSERT INTO vehicles (customer_id, registration_number, brand, model, vehicle_type, manufacturing_year, fuel_type, color, mileage_km)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customer_id,
        registration_number.toUpperCase().trim(),
        brand.trim(),
        model.trim(),
        vehicle_type || 'Sedan',
        Number(manufacturing_year),
        fuel_type || 'Petrol',
        color || 'White',
        Number(mileage_km || 0)
      ]
    );
    return result.insertId;
  },

  async update(
    id,
    {
      customer_id,
      registration_number,
      brand,
      model,
      vehicle_type,
      manufacturing_year,
      fuel_type,
      color,
      mileage_km
    }
  ) {
    const db = await getPool();
    const [result] = await db.execute(
      `UPDATE vehicles
       SET customer_id = ?, registration_number = ?, brand = ?, model = ?, vehicle_type = ?,
           manufacturing_year = ?, fuel_type = ?, color = ?, mileage_km = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        customer_id,
        registration_number.toUpperCase().trim(),
        brand.trim(),
        model.trim(),
        vehicle_type || 'Sedan',
        Number(manufacturing_year),
        fuel_type || 'Petrol',
        color || 'White',
        Number(mileage_km || 0),
        id
      ]
    );
    return result.affectedRows;
  },

  async delete(id) {
    const db = await getPool();
    const [result] = await db.execute('DELETE FROM vehicles WHERE id = ?', [id]);
    return result.affectedRows;
  }
};

module.exports = VehicleModel;
