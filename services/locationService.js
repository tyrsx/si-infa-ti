const pool = require('../config/db');

// Mengambil seluruh data lokasi beserta jumlah aset TI di dalamnya
async function getAllLocations() {
  const result = await pool.query(`
    SELECT
      l.id,
      l.location_code,
      l.location_name,
      l.building,
      l.pic_name,
      COUNT(a.id)::int AS asset_count
    FROM locations l
    LEFT JOIN assets a ON l.id = a.location_id
    GROUP BY l.id
    ORDER BY l.location_code ASC
  `);
  return result.rows;
}

// Mengambil daftar lokasi ringkas untuk dropdown pada form aset
async function getSimpleLocations() {
  const result = await pool.query(
    'SELECT id, location_code, location_name, building FROM locations ORDER BY location_name ASC'
  );
  return result.rows;
}

// Mengambil satu data lokasi berdasarkan ID
async function getLocationById(id) {
  const result = await pool.query(
    'SELECT id, location_code, location_name, building, pic_name FROM locations WHERE id = $1 LIMIT 1',
    [id]
  );
  return result.rows[0] || null;
}

// Menambahkan lokasi baru
async function createLocation({ location_code, location_name, building, pic_name }) {
  await pool.query(
    `INSERT INTO locations (location_code, location_name, building, pic_name)
     VALUES ($1, $2, $3, $4)`,
    [location_code.trim().toUpperCase(), location_name.trim(), building.trim(), pic_name ? pic_name.trim() : null]
  );
}

// Memperbarui data lokasi berdasarkan ID
async function updateLocation(id, { location_code, location_name, building, pic_name }) {
  await pool.query(
    `UPDATE locations
     SET location_code = $1, location_name = $2, building = $3, pic_name = $4
     WHERE id = $5`,
    [location_code.trim().toUpperCase(), location_name.trim(), building.trim(), pic_name ? pic_name.trim() : null, id]
  );
}

// Menghapus data lokasi berdasarkan ID (location_id pada aset otomatis menjadi NULL)
async function deleteLocation(id) {
  await pool.query('DELETE FROM locations WHERE id = $1', [id]);
}

module.exports = {
  getAllLocations,
  getSimpleLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
};