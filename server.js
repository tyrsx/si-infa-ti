const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const { isAuthenticated, attachUserToViews } = require('./middlewares/authMiddleware');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Konfigurasi template engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware membaca data form (urlencoded) dan JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Konfigurasi manajemen sesi login
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 4 }, // Sesi berlaku 4 jam
  })
);

// Menyediakan data currentUser untuk seluruh template EJS
app.use(attachUserToViews);

// Pengalihan halaman utama berdasarkan status login
app.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  return res.redirect('/login');
});

// Rute autentikasi (login & logout)
app.use('/', authRoutes);

// Rute dashboard sementara untuk pengujian Tahap 3A
app.get('/dashboard', isAuthenticated, (req, res) => {
  res.render('dashboard/index', {
    title: 'Dashboard - SI-INFA TI',
  });
});

app.listen(PORT, () => {
  console.log(`Server SI-INFA TI berjalan di http://localhost:${PORT}`);
});