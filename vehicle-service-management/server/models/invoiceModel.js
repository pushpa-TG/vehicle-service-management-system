const { getPool } = require('../config/db');
const BookingModel = require('./bookingModel');

const InvoiceModel = {
  async getAll({ customerId = null, paymentStatus = '', search = '' } = {}) {
    const db = await getPool();
    let sql = `
      SELECT i.*,
             b.booking_code, b.service_date, b.status AS booking_status,
             c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.address AS customer_address, c.city AS customer_city, c.customer_code,
             v.registration_number, v.brand, v.model, v.vehicle_type, v.fuel_type,
             m.name AS mechanic_name
      FROM invoices i
      JOIN bookings b ON i.booking_id = b.id
      JOIN customers c ON i.customer_id = c.id
      JOIN vehicles v ON i.vehicle_id = v.id
      LEFT JOIN mechanics m ON b.mechanic_id = m.id
      WHERE 1=1
    `;
    const params = [];

    if (customerId) {
      sql += ' AND i.customer_id = ?';
      params.push(customerId);
    }
    if (paymentStatus) {
      sql += ' AND i.payment_status = ?';
      params.push(paymentStatus);
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      sql += ' AND (i.invoice_number LIKE ? OR b.booking_code LIKE ? OR c.name LIKE ? OR v.registration_number LIKE ?)';
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY i.id DESC';
    const [rows] = await db.execute(sql, params);

    for (const inv of rows) {
      const [payments] = await db.execute(
        'SELECT * FROM payments WHERE invoice_id = ? ORDER BY id DESC',
        [inv.id]
      );
      inv.payments = payments;
      const [services] = await db.execute(
        `SELECT bs.*, s.service_name, s.service_code
         FROM booking_services bs
         JOIN services s ON bs.service_id = s.id
         WHERE bs.booking_id = ?`,
        [inv.booking_id]
      );
      inv.services = services;
    }

    return rows;
  },

  async getById(id) {
    const db = await getPool();
    const [rows] = await db.execute(
      `SELECT i.*,
              b.booking_code, b.service_date, b.problem_description, b.status AS booking_status,
              c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.address AS customer_address, c.city AS customer_city, c.customer_code,
              v.registration_number, v.brand, v.model, v.vehicle_type, v.fuel_type, v.manufacturing_year, v.mileage_km,
              m.name AS mechanic_name, m.mechanic_code
       FROM invoices i
       JOIN bookings b ON i.booking_id = b.id
       JOIN customers c ON i.customer_id = c.id
       JOIN vehicles v ON i.vehicle_id = v.id
       LEFT JOIN mechanics m ON b.mechanic_id = m.id
       WHERE i.id = ?`,
      [id]
    );
    if (!rows[0]) return null;
    const inv = rows[0];

    const [payments] = await db.execute(
      'SELECT * FROM payments WHERE invoice_id = ? ORDER BY id DESC',
      [inv.id]
    );
    inv.payments = payments;

    const [services] = await db.execute(
      `SELECT bs.*, s.service_name, s.service_code, s.category
       FROM booking_services bs
       JOIN services s ON bs.service_id = s.id
       WHERE bs.booking_id = ?`,
      [inv.booking_id]
    );
    inv.services = services;

    return inv;
  },

  async generateNextInvoiceNumber() {
    const db = await getPool();
    const [rows] = await db.execute('SELECT id FROM invoices ORDER BY id DESC LIMIT 1');
    const nextNum = (rows[0]?.id || 0) + 501;
    return `INV-2026-${nextNum}`;
  },

  async createOrUpdateInvoice({
    booking_id,
    service_charges,
    spare_parts_details = '',
    spare_parts_charges = 0,
    labor_charges = 0,
    discount_amount = 0,
    tax_rate_percent = 9,
    notes = ''
  }) {
    const db = await getPool();
    const booking = await BookingModel.getById(booking_id);
    if (!booking) {
      throw new Error('Booking not found');
    }

    const baseServiceCharges =
      service_charges !== undefined && service_charges !== ''
        ? Number(service_charges)
        : Number(booking.estimated_cost || 0);
    const partsCharges = Number(spare_parts_charges || 0);
    const labor = Number(labor_charges || 0);
    const discount = Number(discount_amount || 0);

    const taxableSubtotal = Math.max(0, baseServiceCharges + partsCharges + labor - discount);
    const tax_amount = Number(((taxableSubtotal * Number(tax_rate_percent)) / 100).toFixed(2));
    const total_amount = Number((taxableSubtotal + tax_amount).toFixed(2));
    const issued_date = new Date().toISOString().split('T')[0];

    const [existingRows] = await db.execute('SELECT * FROM invoices WHERE booking_id = ?', [
      booking_id
    ]);

    if (existingRows.length > 0) {
      const existingId = existingRows[0].id;
      await db.execute(
        `UPDATE invoices
         SET service_charges = ?, spare_parts_details = ?, spare_parts_charges = ?,
             labor_charges = ?, discount_amount = ?, tax_amount = ?, total_amount = ?,
             notes = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          baseServiceCharges,
          spare_parts_details,
          partsCharges,
          labor,
          discount,
          tax_amount,
          total_amount,
          notes,
          existingId
        ]
      );
      return this.getById(existingId);
    }

    const invoice_number = await this.generateNextInvoiceNumber();
    const [result] = await db.execute(
      `INSERT INTO invoices
       (invoice_number, booking_id, customer_id, vehicle_id, service_charges, spare_parts_details,
        spare_parts_charges, labor_charges, discount_amount, tax_amount, total_amount, payment_status, issued_date, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Unpaid', ?, ?)`,
      [
        invoice_number,
        booking.id,
        booking.customer_id,
        booking.vehicle_id,
        baseServiceCharges,
        spare_parts_details,
        partsCharges,
        labor,
        discount,
        tax_amount,
        total_amount,
        issued_date,
        notes
      ]
    );

    return this.getById(result.insertId);
  },

  async recordPayment({ invoice_id, payment_method = 'UPI', reference_note = '' }) {
    const db = await getPool();
    const invoice = await this.getById(invoice_id);
    if (!invoice) {
      throw new Error('Invoice not found');
    }

    const prefix = payment_method.toUpperCase();
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    const transaction_code = `TXN-${prefix}-${randomDigits}`;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    await db.execute(
      `INSERT INTO payments
       (transaction_code, invoice_id, booking_id, customer_id, amount_paid, payment_method, payment_status, payment_date, reference_note)
       VALUES (?, ?, ?, ?, ?, ?, 'Success', ?, ?)`,
      [
        transaction_code,
        invoice.id,
        invoice.booking_id,
        invoice.customer_id,
        invoice.total_amount,
        payment_method,
        nowStr,
        reference_note || `Paid via ${payment_method}`
      ]
    );

    await db.execute(
      `UPDATE invoices SET payment_status = 'Paid', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [invoice.id]
    );

    // Ensure booking is marked Completed and service_history is updated with final amount_paid
    await BookingModel.updateStatusAndMechanic(invoice.booking_id, {
      status: 'Completed'
    });

    await db.execute(
      `UPDATE service_history SET amount_paid = ? WHERE booking_id = ?`,
      [invoice.total_amount, invoice.booking_id]
    );

    return this.getById(invoice.id);
  },

  async getAllPayments({ customerId = null } = {}) {
    const db = await getPool();
    let sql = `
      SELECT p.*, i.invoice_number, b.booking_code, c.name AS customer_name, v.registration_number, v.brand, v.model
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      JOIN bookings b ON p.booking_id = b.id
      JOIN customers c ON p.customer_id = c.id
      JOIN vehicles v ON i.vehicle_id = v.id
      WHERE 1=1
    `;
    const params = [];
    if (customerId) {
      sql += ' AND p.customer_id = ?';
      params.push(customerId);
    }
    sql += ' ORDER BY p.id DESC';
    const [rows] = await db.execute(sql, params);
    return rows;
  }
};

module.exports = InvoiceModel;
