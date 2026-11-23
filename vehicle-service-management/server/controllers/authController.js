const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserModel = require('../models/userModel');
const CustomerModel = require('../models/customerModel');
const { JWT_SECRET } = require('../middleware/authMiddleware');

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

const AuthController = {
  async register(req, res, next) {
    try {
      const { name, email, password, phone, address, city } = req.body;
      const cleanEmail = String(email).toLowerCase().trim();

      const existingUser = await UserModel.findByEmail(cleanEmail);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email address already exists.'
        });
      }

      if (String(password).length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters long.'
        });
      }

      const password_hash = await bcrypt.hash(password, 10);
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

      const user = await UserModel.findById(userId);
      const customer = await CustomerModel.getById(customerId);
      const token = generateToken(user);

      res.status(201).json({
        success: true,
        message: 'Registration successful! Welcome to AutoCare Pro.',
        token,
        user: {
          ...user,
          customer_id: customerId,
          customer_code: customer.customer_code,
          address: customer.address,
          city: customer.city
        }
      });
    } catch (error) {
      next(error);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const cleanEmail = String(email).toLowerCase().trim();

      const user = await UserModel.findByEmail(cleanEmail);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.'
        });
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.'
        });
      }

      let customerProfile = null;
      if (user.role === 'customer') {
        customerProfile = await CustomerModel.getByUserId(user.id);
      }

      const token = generateToken(user);

      res.json({
        success: true,
        message: `Welcome back, ${user.name}!`,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          customer_id: customerProfile ? customerProfile.id : null,
          customer_code: customerProfile ? customerProfile.customer_code : null,
          address: customerProfile ? customerProfile.address : '',
          city: customerProfile ? customerProfile.city : ''
        }
      });
    } catch (error) {
      next(error);
    }
  },

  async getMe(req, res, next) {
    try {
      const user = await UserModel.findById(req.user.id);
      let customerProfile = null;
      if (user.role === 'customer') {
        customerProfile = await CustomerModel.getByUserId(user.id);
      }

      res.json({
        success: true,
        user: {
          ...user,
          customer_id: customerProfile ? customerProfile.id : null,
          customer_code: customerProfile ? customerProfile.customer_code : null,
          address: customerProfile ? customerProfile.address : '',
          city: customerProfile ? customerProfile.city : ''
        }
      });
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const { name, phone, address, city, newPassword } = req.body;
      const user = await UserModel.findById(req.user.id);

      await UserModel.updateProfile(req.user.id, {
        name: name ? name.trim() : user.name,
        phone: phone ? phone.trim() : user.phone,
        email: user.email
      });

      if (newPassword && String(newPassword).trim().length >= 6) {
        const hash = await bcrypt.hash(String(newPassword).trim(), 10);
        await UserModel.updatePassword(req.user.id, hash);
      }

      if (user.role === 'customer' && req.user.customer_id) {
        const existingCustomer = await CustomerModel.getById(req.user.customer_id);
        if (existingCustomer) {
          await CustomerModel.update(req.user.customer_id, {
            name: name ? name.trim() : existingCustomer.name,
            email: existingCustomer.email,
            phone: phone ? phone.trim() : existingCustomer.phone,
            address: address !== undefined ? address : existingCustomer.address,
            city: city !== undefined ? city : existingCustomer.city
          });
        }
      }

      const updatedUser = await UserModel.findById(req.user.id);
      const customerProfile =
        user.role === 'customer' ? await CustomerModel.getByUserId(req.user.id) : null;

      res.json({
        success: true,
        message: 'Profile updated successfully.',
        user: {
          ...updatedUser,
          customer_id: customerProfile ? customerProfile.id : null,
          customer_code: customerProfile ? customerProfile.customer_code : null,
          address: customerProfile ? customerProfile.address : '',
          city: customerProfile ? customerProfile.city : ''
        }
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = AuthController;
