const express = require('express');
const router = express.Router();
const VehicleController = require('../controllers/vehicleController');
const { protect } = require('../middleware/authMiddleware');
const { validateFields } = require('../middleware/validationMiddleware');

router.use(protect);

router.get('/', VehicleController.getAllVehicles);
router.post(
  '/',
  validateFields(['registration_number', 'brand', 'model', 'manufacturing_year']),
  VehicleController.createVehicle
);
router.put('/:id', VehicleController.updateVehicle);
router.delete('/:id', VehicleController.deleteVehicle);

module.exports = router;
