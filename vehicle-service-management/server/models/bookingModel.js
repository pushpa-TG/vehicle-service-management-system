const { getPool } = require('../config/db');

const BookingModel = {
  async attachServicesToBookings(bookings) {
    if (!bookings || bookings.length === 0) return [];
    const db = await getPool();

    for (const booking of bookings) {
      const [services] = await db.execute(
        `SELECT bs.id, bs.service_id, bs.service_price, bs.notes,
                s.service_name, s.service_code, s.category, s.estimated_duration_mins
         FROM booking_services bs
         JOIN services s ON bs.service_id = s.id
         WHERE bs.booking_id = ?`,
        [booking.id]
      );
      booking.services = services;
      booking.service_names = services.map((s) => s.service_name).join(', ');
    }
    return bookings;
  },

  async getAll({ customerId = null, status = '', search = '' } = {}) {
    const db = await getPool();
    let sql = `
      SELECT b.*,
             c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.customer_code,
             v.registration_number, v.brand, v.model, v.vehicle_type, v.fuel_type, v.mileage_km,
             m.name AS mechanic_name, m.mechanic_code, m.specialization AS mechanic_specialization,
             i.id AS invoice_id, i.invoice_number, i.total_amount AS invoice_total, i.payment_status AS invoice_payment_status
      FROM bookings b
      JOIN customers c ON b.customer_id = c.id
      JOIN vehicles v ON b.vehicle_id = v.id
      LEFT JOIN mechanics m ON b.mechanic_id = m.id
      LEFT JOIN invoices i ON i.booking_id = b.id
      WHERE 1=1
    `;
    const params = [];

    if (customerId) {
      sql += ' AND b.customer_id = ?';
      params.push(customerId);
    }
    if (status) {
      sql += ' AND b.status = ?';
      params.push(status);
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ` AND (b.booking_code LIKE ? OR c.name LIKE ? OR v.registration_number LIKE ? OR v.brand LIKE ? OR v.model LIKE ? OR b.problem_description LIKE ?)`;
      params.push(term, term, term, term, term, term);
    }

    sql += ' ORDER BY b.id DESC';
    const [rows] = await db.execute(sql, params);
    return this.attachServicesToBookings(rows);
  },

  async getById(id) {
    const db = await getPool();
    const [rows] = await db.execute(
      `SELECT b.*,
              c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.address AS customer_address, c.city AS customer_city, c.customer_code,
              v.registration_number, v.brand, v.model, v.vehicle_type, v.fuel_type, v.manufacturing_year, v.mileage_km,
              m.name AS mechanic_name, m.mechanic_code, m.phone AS mechanic_phone, m.specialization AS mechanic_specialization,
              i.id AS invoice_id, i.invoice_number, i.total_amount AS invoice_total, i.payment_status AS invoice_payment_status
       FROM bookings b
       JOIN customers c ON b.customer_id = c.id
       JOIN vehicles v ON b.vehicle_id = v.id
       LEFT JOIN mechanics m ON b.mechanic_id = m.id
       LEFT JOIN invoices i ON i.booking_id = b.id
       WHERE b.id = ?`,
      [id]
    );
    if (!rows[0]) return null;
    const enriched = await this.attachServicesToBookings(rows);
    return enriched[0];
  },

  async generateNextCode() {
    const db = await getPool();
    const [rows] = await db.execute('SELECT id FROM bookings ORDER BY id DESC LIMIT 1');
    const nextNum = (rows[0]?.id || 0) + 1001;
    return `BK-2026-${nextNum}`;
  },

  async create({
    customer_id,
    vehicle_id,
    service_ids = [],
    service_date,
    preferred_time = '10:00 AM',
    problem_description = '',
    mechanic_id = null
  }) {
    const db = await getPool();
    const booking_code = await this.generateNextCode();

    // Calculate estimated cost from selected services
    let estimated_cost = 0;
    const selectedServices = [];
    for (const sId of service_ids) {
      const [sRows] = await db.execute('SELECT * FROM services WHERE id = ?', [Number(sId)]);
      if (sRows[0]) {
        selectedServices.push(sRows[0]);
        estimated_cost += Number(sRows[0].base_price);
      }
    }

    const initialStatus = mechanic_id ? 'Assigned' : 'Pending';
    const [result] = await db.execute(
      `INSERT INTO bookings (booking_code, customer_id, vehicle_id, mechanic_id, service_date, preferred_time, problem_description, status, estimated_cost)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        booking_code,
        Number(customer_id),
        Number(vehicle_id),
        mechanic_id ? Number(mechanic_id) : null,
        service_date,
        preferred_time || '10:00 AM',
        problem_description,
        initialStatus,
        estimated_cost
      ]
    );

    const bookingId = result.insertId;
    for (const srv of selectedServices) {
      await db.execute(
        `INSERT INTO booking_services (booking_id, service_id, service_price, notes)
         VALUES (?, ?, ?, ?)`,
        [bookingId, srv.id, srv.base_price, srv.service_name]
      );
    }

    return this.getById(bookingId);
  },

  async updateStatusAndMechanic(id, { status, mechanic_id, admin_remarks }) {
    const db = await getPool();
    const existing = await this.getById(id);
    if (!existing) return null;

    const newStatus = status || existing.status;
    const newMechanicId =
      mechanic_id !== undefined
        ? mechanic_id
          ? Number(mechanic_id)
          : null
        : existing.mechanic_id;
    const newRemarks =
      admin_remarks !== undefined ? admin_remarks : existing.admin_remarks || '';

    await db.execute(
      `UPDATE bookings
       SET status = ?, mechanic_id = ?, admin_remarks = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [newStatus, newMechanicId, newRemarks, id]
    );

    // Sync mechanic availability if needed
    if (newMechanicId && (newStatus === 'Assigned' || newStatus === 'In Progress')) {
      await db.execute('UPDATE mechanics SET availability = ? WHERE id = ?', [
        'Busy',
        newMechanicId
      ]);
    }

    // If booking is marked Completed, ensure a service_history entry exists
    if (newStatus === 'Completed') {
      const updatedBooking = await this.getById(id);
      const [existingHistory] = await db.execute(
        'SELECT id FROM service_history WHERE booking_id = ?',
        [id]
      );

      const today = new Date().toISOString().split('T')[0];
      const summary = updatedBooking.service_names || 'General Service';
      const paidAmount = Number(
        updatedBooking.invoice_total || updatedBooking.estimated_cost || 0
      );

      if (existingHistory.length === 0) {
        await db.execute(
          `INSERT INTO service_history
           (booking_id, customer_id, vehicle_id, mechanic_id, service_date, completed_date, service_types_summary, work_done_notes, odometer_reading, amount_paid, service_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            updatedBooking.customer_id,
            updatedBooking.vehicle_id,
            updatedBooking.mechanic_id,
            updatedBooking.service_date,
            today,
            summary,
            newRemarks || 'Service completed and verified by workshop engineer.',
            Number(updatedBooking.mileage_km || 0),
            paidAmount,
            'Completed'
          ]
        );
      } else {
        await db.execute(
          `UPDATE service_history
           SET mechanic_id = ?, completed_date = ?, service_types_summary = ?, work_done_notes = ?, amount_paid = ?, service_status = 'Completed'
           WHERE booking_id = ?`,
          [
            updatedBooking.mechanic_id,
            today,
            summary,
            newRemarks || 'Service completed and verified by workshop engineer.',
            paidAmount,
            id
          ]
        );
      }
    }

    return this.getById(id);
  },

  async delete(id) {
    const db = await getPool();
    const [result] = await db.execute('DELETE FROM bookings WHERE id = ?', [id]);
    return result.affectedRows;
  }
};

module.exports = BookingModel;
