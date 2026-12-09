const express = require('express');
const router = express.Router();
const maintenanceController = require('../controllers/maintenanceController');
const { isAuthenticated, isAdmin } = require('../middlewares/authMiddleware');

// Rute Read daftar log pemeliharaan (Admin & User)
router.get('/', isAuthenticated, maintenanceController.index);

// Rute Create, Update, Delete (Khusus Admin)
router.get('/create', isAuthenticated, isAdmin, maintenanceController.createForm);
router.post('/', isAuthenticated, isAdmin, maintenanceController.store);
router.get('/:id/edit', isAuthenticated, isAdmin, maintenanceController.editForm);
router.post('/:id/update', isAuthenticated, isAdmin, maintenanceController.update);
router.post('/:id/delete', isAuthenticated, isAdmin, maintenanceController.destroy);

module.exports = router;