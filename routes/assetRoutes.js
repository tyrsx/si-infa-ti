const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');
const { isAuthenticated, isAdmin } = require('../middlewares/authMiddleware');

// Rute Read daftar aset (Admin & User)
router.get('/', isAuthenticated, assetController.index);

// Rute Create (Khusus Admin - wajib didefinisikan sebelum rute /:id)
router.get('/create', isAuthenticated, isAdmin, assetController.createForm);
router.post('/', isAuthenticated, isAdmin, assetController.store);

// Rute Read detail aset (Admin & User)
router.get('/:id', isAuthenticated, assetController.show);

// Rute Update & Delete (Khusus Admin)
router.get('/:id/edit', isAuthenticated, isAdmin, assetController.editForm);
router.post('/:id/update', isAuthenticated, isAdmin, assetController.update);
router.post('/:id/delete', isAuthenticated, isAdmin, assetController.destroy);

module.exports = router;