const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateFields } = require('../middleware/validationMiddleware');

router.post(
  '/register',
  validateFields(['name', 'email', 'password', 'phone']),
  AuthController.register
);
router.post('/login', validateFields(['email', 'password']), AuthController.login);
router.get('/me', protect, AuthController.getMe);
router.put('/profile', protect, AuthController.updateProfile);

module.exports = router;
