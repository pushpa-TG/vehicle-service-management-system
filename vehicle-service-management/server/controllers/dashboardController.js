const { getPool } = require('../config/db');
const BookingModel = require('../models/bookingModel');
const VehicleModel = require('../models/vehicleModel');

const DashboardController = {
  async getDashboardStats(req, res, next) {
    try {
      const db = await getPool();

      if (req.user.role === 'admin') {
        const [[custCount]] = await db.execute('SELECT COUNT(*) AS total FROM customers');
        const [[vehCount]] = await db.execute('SELECT COUNT(*) AS total FROM vehicles');
        const [[bookCount]] = await db.execute('SELECT COUNT(*) AS total FROM bookings');
        const [[mechCount]] = await db.execute('SELECT COUNT(*) AS total FROM mechanics');
        const [[pendingCount]] = await db.execute(
          "SELECT COUNT(*) AS total FROM bookings WHERE status IN ('Pending', 'Approved', 'Assigned', 'In Progress')"
        );
        const [[completedCount]] = await db.execute(
          "SELECT COUNT(*) AS total FROM bookings WHERE status = 'Completed'"
        );
        const [[revRow]] = await db.execute(
          "SELECT COALESCE(SUM(total_amount), 0) AS revenue FROM invoices WHERE payment_status = 'Paid'"
        );

        // Status breakdown for chart
        const [statusRows] = await db.execute(
          'SELECT status, COUNT(*) AS count FROM bookings GROUP BY status'
        );

        // Service popularity breakdown for chart
        const [serviceDemandRows] = await db.execute(`
          SELECT s.service_name AS name, COUNT(bs.id) AS bookings_count, COALESCE(SUM(bs.service_price), 0) AS revenue
          FROM services s
          LEFT JOIN booking_services bs ON bs.service_id = s.id
          GROUP BY s.id, s.service_name
          ORDER BY bookings_count DESC
        `);

        // Invoice revenue breakdown for bar/area chart
        const [invoiceTrend] = await db.execute(`
          SELECT i.invoice_number, i.issued_date, i.total_amount, i.payment_status, c.name AS customer_name
          FROM invoices i
          JOIN customers c ON i.customer_id = c.id
          ORDER BY i.issued_date ASC, i.id ASC
          LIMIT 8
        `);

        const recentBookings = (await BookingModel.getAll()).slice(0, 6);

        return res.json({
          success: true,
          role: 'admin',
          stats: {
            totalCustomers: Number(custCount.total || 0),
            totalVehicles: Number(vehCount.total || 0),
            totalBookings: Number(bookCount.total || 0),
            totalMechanics: Number(mechCount.total || 0),
            pendingServices: Number(pendingCount.total || 0),
            completedServices: Number(completedCount.total || 0),
            totalRevenue: Number(Number(revRow.revenue || 0).toFixed(2))
          },
          charts: {
            statusBreakdown: statusRows,
            serviceDemand: serviceDemandRows,
            revenueTrend: invoiceTrend
          },
          recentBookings
        });
      } else {
        // Customer Dashboard
        const customerId = req.user.customer_id;
        const [[vehCount]] = await db.execute(
          'SELECT COUNT(*) AS total FROM vehicles WHERE customer_id = ?',
          [customerId]
        );
        const [[bookCount]] = await db.execute(
          'SELECT COUNT(*) AS total FROM bookings WHERE customer_id = ?',
          [customerId]
        );
        const [[activeCount]] = await db.execute(
          "SELECT COUNT(*) AS total FROM bookings WHERE customer_id = ? AND status IN ('Pending', 'Approved', 'Assigned', 'In Progress')",
          [customerId]
        );
        const [[completedCount]] = await db.execute(
          "SELECT COUNT(*) AS total FROM bookings WHERE customer_id = ? AND status = 'Completed'",
          [customerId]
        );
        const [[spentRow]] = await db.execute(
          "SELECT COALESCE(SUM(total_amount), 0) AS totalSpent FROM invoices WHERE customer_id = ? AND payment_status = 'Paid'",
          [customerId]
        );
        const [[unpaidRow]] = await db.execute(
          "SELECT COALESCE(SUM(total_amount), 0) AS unpaidAmount FROM invoices WHERE customer_id = ? AND payment_status = 'Unpaid'",
          [customerId]
        );

        const myBookings = await BookingModel.getAll({ customerId });
        const myVehicles = await VehicleModel.getAll({ customerId });

        return res.json({
          success: true,
          role: 'customer',
          stats: {
            totalVehicles: Number(vehCount.total || 0),
            totalBookings: Number(bookCount.total || 0),
            pendingServices: Number(activeCount.total || 0),
            completedServices: Number(completedCount.total || 0),
            totalSpent: Number(Number(spentRow.totalSpent || 0).toFixed(2)),
            unpaidAmount: Number(Number(unpaidRow.unpaidAmount || 0).toFixed(2))
          },
          recentBookings: myBookings.slice(0, 5),
          myVehicles
        });
      }
    } catch (error) {
      next(error);
    }
  }
};

module.exports = DashboardController;
