const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');
const { isAuthenticated, isAdmin } = require('../middlewares/authMiddleware');

// Rute Read (Admin & User)
router.get('/', isAuthenticated, locationController.index);

// Rute Create, Update, Delete (Khusus Admin)
router.get('/create', isAuthenticated, isAdmin, locationController.createForm);
router.post('/', isAuthenticated, isAdmin, locationController.store);
router.get('/:id/edit', isAuthenticated, isAdmin, locationController.editForm);
router.post('/:id/update', isAuthenticated, isAdmin, locationController.update);
router.post('/:id/delete', isAuthenticated, isAdmin, locationController.destroy);

module.exports = router;