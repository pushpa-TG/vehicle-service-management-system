const express = require('express');
const router = express.Router();
const HistoryController = require('../controllers/historyController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, HistoryController.getServiceHistory);

module.exports = router;
