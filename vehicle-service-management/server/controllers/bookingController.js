const BookingModel = require('../models/bookingModel');
const VehicleModel = require('../models/vehicleModel');

const BookingController = {
  async getAllBookings(req, res, next) {
    try {
      const { status, search } = req.query;
      const customerId = req.user.role === 'customer' ? req.user.customer_id : null;

      const bookings = await BookingModel.getAll({
        customerId,
        status: status || '',
        search: search || ''
      });

      res.json({ success: true, bookings });
    } catch (error) {
      next(error);
    }
  },

  async getBookingById(req, res, next) {
    try {
      const booking = await BookingModel.getById(req.params.id);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }
      if (req.user.role === 'customer' && booking.customer_id !== req.user.customer_id) {
        return res.status(403).json({
          success: false,
          message: 'You can only view your own bookings.'
        });
      }
      res.json({ success: true, booking });
    } catch (error) {
      next(error);
    }
  },

  async createBooking(req, res, next) {
    try {
      const {
        vehicle_id,
        service_ids,
        service_date,
        preferred_time,
        problem_description,
        mechanic_id
      } = req.body;

      const vehicle = await VehicleModel.getById(vehicle_id);
      if (!vehicle) {
        return res.status(400).json({ success: false, message: 'Selected vehicle not found.' });
      }

      const customer_id =
        req.user.role === 'customer'
          ? req.user.customer_id
          : req.body.customer_id || vehicle.customer_id;

      if (req.user.role === 'customer' && vehicle.customer_id !== req.user.customer_id) {
        return res.status(403).json({
          success: false,
          message: 'You can only book services for your own vehicles.'
        });
      }

      const parsedServiceIds = Array.isArray(service_ids)
        ? service_ids
        : service_ids
        ? [service_ids]
        : [];

      if (parsedServiceIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please select at least one service type.'
        });
      }

      const created = await BookingModel.create({
        customer_id,
        vehicle_id,
        service_ids: parsedServiceIds,
        service_date,
        preferred_time: preferred_time || '10:00 AM',
        problem_description: problem_description || '',
        mechanic_id: req.user.role === 'admin' ? mechanic_id || null : null
      });

      res.status(201).json({
        success: true,
        message: `Service booking ${created.booking_code} submitted successfully!`,
        booking: created
      });
    } catch (error) {
      next(error);
    }
  },

  async updateBookingStatus(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await BookingModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }

      // Customer can only cancel their own Pending booking
      if (req.user.role === 'customer') {
        if (existing.customer_id !== req.user.customer_id) {
          return res.status(403).json({ success: false, message: 'Access denied.' });
        }
        if (req.body.status !== 'Cancelled') {
          return res.status(403).json({
            success: false,
            message: 'Customers can only cancel pending bookings.'
          });
        }
      }

      const updated = await BookingModel.updateStatusAndMechanic(id, {
        status: req.body.status,
        mechanic_id: req.body.mechanic_id,
        admin_remarks: req.body.admin_remarks
      });

      res.json({
        success: true,
        message: `Booking ${updated.booking_code} updated to "${updated.status}".`,
        booking: updated
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteBooking(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await BookingModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Booking not found.' });
      }

      await BookingModel.delete(id);
      res.json({
        success: true,
        message: `Booking ${existing.booking_code} deleted successfully.`
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = BookingController;
