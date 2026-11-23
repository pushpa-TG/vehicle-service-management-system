const bcrypt = require('bcryptjs');
const CustomerModel = require('../models/customerModel');
const UserModel = require('../models/userModel');
const VehicleModel = require('../models/vehicleModel');
const BookingModel = require('../models/bookingModel');

const CustomerController = {
  async getAllCustomers(req, res, next) {
    try {
      const { search } = req.query;
      const customers = await CustomerModel.getAll(search || '');
      res.json({ success: true, customers });
    } catch (error) {
      next(error);
    }
  },

  async getCustomerById(req, res, next) {
    try {
      const customer = await CustomerModel.getById(req.params.id);
      if (!customer) {
        return res.status(404).json({ success: false, message: 'Customer not found.' });
      }
      const vehicles = await VehicleModel.getAll({ customerId: customer.id });
      const bookings = await BookingModel.getAll({ customerId: customer.id });
      res.json({ success: true, customer, vehicles, bookings });
    } catch (error) {
      next(error);
    }
  },

  async createCustomer(req, res, next) {
    try {
      const { name, email, phone, address, city, password } = req.body;
      const cleanEmail = String(email).toLowerCase().trim();

      const existingUser = await UserModel.findByEmail(cleanEmail);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'A customer or user with this email already exists.'
        });
      }

      const password_hash = await bcrypt.hash(password || 'Customer@123', 10);
      const userId = await UserModel.create({
        name: name.trim(),
        email: cleanEmail,
        password_hash,
        phone: phone.trim(),
        role: 'customer'
      });

      const customer_code = await CustomerModel.generateNextCode();
      const customerId = await CustomerModel.create({
        user_id: userId,
        customer_code,
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        address: address || '',
        city: city || ''
      });

      const created = await CustomerModel.getById(customerId);
      res.status(201).json({
        success: true,
        message: `Customer ${created.name} (${created.customer_code}) added successfully.`,
        customer: created
      });
    } catch (error) {
      next(error);
    }
  },

  async updateCustomer(req, res, next) {
    try {
      const { id } = req.params;
      const { name, email, phone, address, city } = req.body;
      const existing = await CustomerModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Customer not found.' });
      }

      await CustomerModel.update(id, {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        address: address || '',
        city: city || ''
      });

      if (existing.user_id) {
        await UserModel.updateProfile(existing.user_id, {
          name: name.trim(),
          phone: phone.trim(),
          email: email.toLowerCase().trim()
        });
      }

      const updated = await CustomerModel.getById(id);
      res.json({
        success: true,
        message: 'Customer details updated successfully.',
        customer: updated
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteCustomer(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await CustomerModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Customer not found.' });
      }

      await CustomerModel.delete(id);
      res.json({
        success: true,
        message: `Customer ${existing.name} deleted successfully.`
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = CustomerController;
