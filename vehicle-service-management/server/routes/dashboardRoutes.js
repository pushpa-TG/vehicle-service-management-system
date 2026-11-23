const express = require('express');
const router = express.Router();
const DashboardController = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, DashboardController.getDashboardStats);

module.exports = router;
