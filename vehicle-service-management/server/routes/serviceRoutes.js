const express = require('express');
const router = express.Router();
const ServiceController = require('../controllers/serviceController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateFields } = require('../middleware/validationMiddleware');

router.get('/', protect, ServiceController.getAllServices);
router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  validateFields(['service_name', 'base_price']),
  ServiceController.createService
);
router.put('/:id', protect, authorizeRoles('admin'), ServiceController.updateService);
router.delete('/:id', protect, authorizeRoles('admin'), ServiceController.deleteService);

module.exports = router;
