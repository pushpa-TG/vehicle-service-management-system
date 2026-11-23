const express = require('express');
const router = express.Router();
const CustomerController = require('../controllers/customerController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateFields } = require('../middleware/validationMiddleware');

router.use(protect, authorizeRoles('admin'));

router.get('/', CustomerController.getAllCustomers);
router.get('/:id', CustomerController.getCustomerById);
router.post(
  '/',
  validateFields(['name', 'email', 'phone']),
  CustomerController.createCustomer
);
router.put(
  '/:id',
  validateFields(['name', 'email', 'phone']),
  CustomerController.updateCustomer
);
router.delete('/:id', CustomerController.deleteCustomer);

module.exports = router;
