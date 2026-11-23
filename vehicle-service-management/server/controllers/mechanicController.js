const MechanicModel = require('../models/mechanicModel');

const MechanicController = {
  async getAllMechanics(req, res, next) {
    try {
      const { search, availability } = req.query;
      const mechanics = await MechanicModel.getAll({
        search: search || '',
        availability: availability || ''
      });
      res.json({ success: true, mechanics });
    } catch (error) {
      next(error);
    }
  },

  async createMechanic(req, res, next) {
    try {
      const {
        name,
        phone,
        email,
        specialization,
        experience_years,
        availability,
        hourly_rate
      } = req.body;

      const mechanic_code = await MechanicModel.generateNextCode();
      const id = await MechanicModel.create({
        mechanic_code,
        name,
        phone,
        email,
        specialization,
        experience_years,
        availability,
        hourly_rate
      });

      const created = await MechanicModel.getById(id);
      res.status(201).json({
        success: true,
        message: `Mechanic ${created.name} (${created.mechanic_code}) added successfully.`,
        mechanic: created
      });
    } catch (error) {
      next(error);
    }
  },

  async updateMechanic(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await MechanicModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Mechanic not found.' });
      }

      await MechanicModel.update(id, {
        name: req.body.name || existing.name,
        phone: req.body.phone || existing.phone,
        email: req.body.email !== undefined ? req.body.email : existing.email,
        specialization: req.body.specialization || existing.specialization,
        experience_years:
          req.body.experience_years !== undefined
            ? req.body.experience_years
            : existing.experience_years,
        availability: req.body.availability || existing.availability,
        hourly_rate:
          req.body.hourly_rate !== undefined ? req.body.hourly_rate : existing.hourly_rate
      });

      const updated = await MechanicModel.getById(id);
      res.json({
        success: true,
        message: 'Mechanic details updated successfully.',
        mechanic: updated
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteMechanic(req, res, next) {
    try {
      const { id } = req.params;
      const existing = await MechanicModel.getById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Mechanic not found.' });
      }

      await MechanicModel.delete(id);
      res.json({
        success: true,
        message: `Mechanic ${existing.name} removed successfully.`
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = MechanicController;
