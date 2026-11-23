const ServiceModel = require('../models/serviceModel');

const ServiceController = {
  async getAllServices(req, res, next) {
    try {
      const { search, activeOnly } = req.query;
      const services = await ServiceModel.getAll({
        search: search || '',
        activeOnly: activeOnly === 'true'
      });
      res.json({ success: true, services });
    } catch (error) {
      next(error);
    }
  },

  async createService(req, res, next) {
    try {
      const {
        service_name,
        category,
        description,
        base_price,
        estimated_duration_mins,
        is_active
      } = req.body;

      const service_code = await ServiceModel.generateNextCode();
      const id = await ServiceModel.create({
        service_code,
        service_name,
        category,
        description,
        base_price,
        estimated_duration_mins,
        is_active: is_active !== undefined ? is_active : 1
      });

      const created = await ServiceModel.getById(id);
      res.status(201).json({
        success: true,
        message: `Service "${created.service_name}" added successfully.`,
        service: created
      });
    } catch (error) {
      if (error.message && /UNIQUE/i.test(error.message)) {
        return res.status(400).json({
          success: false,
          message: 'A service with this name already exists.'
        });
      }
      next(error);
    }
  },

  async updateService(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await ServiceModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Service not found.' });
      }

      await ServiceModel.update(id, {
        service_name: req.body.service_name || existing.service_name,
        category: req.body.category || existing.category,
        description: req.body.description !== undefined ? req.body.description : existing.description,
        base_price: req.body.base_price !== undefined ? req.body.base_price : existing.base_price,
        estimated_duration_mins:
          req.body.estimated_duration_mins !== undefined
            ? req.body.estimated_duration_mins
            : existing.estimated_duration_mins,
        is_active: req.body.is_active !== undefined ? req.body.is_active : existing.is_active
      });

      const updated = await ServiceModel.getById(id);
      res.json({
        success: true,
        message: 'Service updated successfully.',
        service: updated
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteService(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await ServiceModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Service not found.' });
      }

      await ServiceModel.delete(id);
      res.json({
        success: true,
        message: `Service "${existing.service_name}" deleted successfully.`
      });
    } catch (error) {
      if (error.message && /FOREIGN KEY|RESTRICT|CONSTRAINT/i.test(error.message)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete this service because it is linked to existing bookings.'
        });
      }
      next(error);
    }
  }
};

module.exports = ServiceController;
