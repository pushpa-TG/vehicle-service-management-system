const HistoryModel = require('../models/historyModel');

const HistoryController = {
  async getServiceHistory(req, res, next) {
    try {
      const { search, vehicleId } = req.query;
      const customerId = req.user.role === 'customer' ? req.user.customer_id : null;

      const history = await HistoryModel.getAll({
        customerId,
        vehicleId: vehicleId || null,
        search: search || ''
      });

      res.json({ success: true, history });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = HistoryController;
