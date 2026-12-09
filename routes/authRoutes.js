const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

// Rute halaman dan proses login
router.get('/login', authController.showLogin);
router.post('/login', authController.login);

// Rute logout (hanya bisa diakses jika sudah login)
router.post('/logout', isAuthenticated, authController.logout);

module.exports = router;