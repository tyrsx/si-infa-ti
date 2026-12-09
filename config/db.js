const { Pool } = require('pg');
require('dotenv').config();

// Membuat pool koneksi ke PostgreSQL berdasarkan konfigurasi di file .env
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// Mencatat log jika terjadi error tak terduga pada koneksi idle
pool.on('error', (err) => {
  console.error('Terjadi kesalahan pada koneksi PostgreSQL:', err);
});

module.exports = pool;