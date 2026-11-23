const express = require('express');
const router = express.Router();
const BillingController = require('../controllers/billingController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateFields } = require('../middleware/validationMiddleware');

router.use(protect);

router.get('/invoices', BillingController.getAllInvoices);
router.get('/invoices/:id', BillingController.getInvoiceById);
router.post(
  '/invoices',
  authorizeRoles('admin'),
  validateFields(['booking_id']),
  BillingController.generateInvoice
);
router.post('/invoices/:id/pay', BillingController.processPayment);
router.get('/payments', BillingController.getAllPayments);

module.exports = router;
