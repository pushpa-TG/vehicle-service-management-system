const express = require('express');
const router = express.Router();
const MechanicController = require('../controllers/mechanicController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateFields } = require('../middleware/validationMiddleware');

router.get('/', protect, MechanicController.getAllMechanics);
router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  validateFields(['name', 'phone', 'specialization']),
  MechanicController.createMechanic
);
router.put('/:id', protect, authorizeRoles('admin'), MechanicController.updateMechanic);
router.delete('/:id', protect, authorizeRoles('admin'), MechanicController.deleteMechanic);

module.exports = router;
