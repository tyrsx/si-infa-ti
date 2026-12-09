const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

// Rute Dashboard (dapat diakses oleh Admin maupun User yang sudah login)
router.get('/', isAuthenticated, dashboardController.index);

module.exports = router;