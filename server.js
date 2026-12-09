const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const { attachUserToViews } = require('./middlewares/authMiddleware');
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const locationRoutes = require('./routes/locationRoutes');
const assetRoutes = require('./routes/assetRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Mengaktifkan trust proxy agar sesi berjalan optimal di belakang Nginx reverse proxy (VM Proxmox)
app.set('trust proxy', 1);

// Konfigurasi template engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware membaca data form (urlencoded) dan JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Konfigurasi manajemen sesi login dengan opsi keamanan cookie
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true', // Set true hanya jika menggunakan HTTPS
      maxAge: 1000 * 60 * 60 * 4, // Sesi berlaku 4 jam
    },
  })
);

// Menyediakan data currentUser, currentPath, dan notifikasi flash sekali tampil ke seluruh EJS
app.use(attachUserToViews);
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
});

// Pengalihan halaman utama berdasarkan status login
app.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  return res.redirect('/login');
});

// Pendaftaran seluruh rute utama aplikasi
app.use('/', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/locations', locationRoutes);
app.use('/assets', assetRoutes);
app.use('/maintenances', maintenanceRoutes);

// Penanganan Error 404 untuk rute yang tidak ditemukan
app.use((req, res) => {
  res.status(404).render('errors/404', {
    title: '404 Halaman Tidak Ditemukan - SI-INFA TI',
  });
});

app.listen(PORT, () => {
  console.log(`Server SI-INFA TI berjalan di http://localhost:${PORT}`);
});