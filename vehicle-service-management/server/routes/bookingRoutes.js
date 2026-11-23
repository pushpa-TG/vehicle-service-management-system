const express = require('express');
const router = express.Router();
const BookingController = require('../controllers/bookingController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { validateFields } = require('../middleware/validationMiddleware');

router.use(protect);

router.get('/', BookingController.getAllBookings);
router.get('/:id', BookingController.getBookingById);
router.post(
  '/',
  validateFields(['vehicle_id', 'service_date']),
  BookingController.createBooking
);
router.patch('/:id/status', BookingController.updateBookingStatus);
router.delete('/:id', authorizeRoles('admin'), BookingController.deleteBooking);

module.exports = router;
