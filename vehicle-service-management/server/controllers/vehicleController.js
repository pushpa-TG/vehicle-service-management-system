const VehicleModel = require('../models/vehicleModel');

const VehicleController = {
  async getAllVehicles(req, res, next) {
    try {
      const { search, fuelType, vehicleType, customerId } = req.query;
      const effectiveCustomerId =
        req.user.role === 'customer' ? req.user.customer_id : customerId || null;

      const vehicles = await VehicleModel.getAll({
        customerId: effectiveCustomerId,
        search: search || '',
        fuelType: fuelType || '',
        vehicleType: vehicleType || ''
      });

      res.json({ success: true, vehicles });
    } catch (error) {
      next(error);
    }
  },

  async createVehicle(req, res, next) {
    try {
      const customer_id =
        req.user.role === 'customer' ? req.user.customer_id : req.body.customer_id;

      if (!customer_id) {
        return res.status(400).json({
          success: false,
          message: 'Customer selection is required.'
        });
      }

      const {
        registration_number,
        brand,
        model,
        vehicle_type,
        manufacturing_year,
        fuel_type,
        color,
        mileage_km
      } = req.body;

      const id = await VehicleModel.create({
        customer_id,
        registration_number,
        brand,
        model,
        vehicle_type,
        manufacturing_year,
        fuel_type,
        color,
        mileage_km
      });

      const created = await VehicleModel.getById(id);
      res.status(201).json({
        success: true,
        message: `Vehicle ${created.registration_number} (${created.brand} ${created.model}) added successfully.`,
        vehicle: created
      });
    } catch (error) {
      if (error.message && /UNIQUE/i.test(error.message)) {
        return res.status(400).json({
          success: false,
          message: 'A vehicle with this registration number already exists.'
        });
      }
      next(error);
    }
  },

  async updateVehicle(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await VehicleModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Vehicle not found.' });
      }

      if (req.user.role === 'customer' && existing.customer_id !== req.user.customer_id) {
        return res.status(403).json({
          success: false,
          message: 'You can only update your own vehicles.'
        });
      }

      const customer_id =
        req.user.role === 'customer'
          ? req.user.customer_id
          : req.body.customer_id || existing.customer_id;

      await VehicleModel.update(id, {
        customer_id,
        registration_number: req.body.registration_number || existing.registration_number,
        brand: req.body.brand || existing.brand,
        model: req.body.model || existing.model,
        vehicle_type: req.body.vehicle_type || existing.vehicle_type,
        manufacturing_year: req.body.manufacturing_year || existing.manufacturing_year,
        fuel_type: req.body.fuel_type || existing.fuel_type,
        color: req.body.color !== undefined ? req.body.color : existing.color,
        mileage_km: req.body.mileage_km !== undefined ? req.body.mileage_km : existing.mileage_km
      });

      const updated = await VehicleModel.getById(id);
      res.json({
        success: true,
        message: 'Vehicle updated successfully.',
        vehicle: updated
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteVehicle(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await VehicleModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Vehicle not found.' });
      }

      if (req.user.role === 'customer' && existing.customer_id !== req.user.customer_id) {
        return res.status(403).json({
          success: false,
          message: 'You can only delete your own vehicles.'
        });
      }

      await VehicleModel.delete(id);
      res.json({
        success: true,
        message: `Vehicle ${existing.registration_number} deleted successfully.`
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = VehicleController;
