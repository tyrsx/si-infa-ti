const pool = require('../config/db');

// Mengambil ringkasan statistik untuk halaman Dashboard utama
async function getDashboardSummary() {
  // 1. Menghitung total lokasi terdaftar
  const locationCountRes = await pool.query('SELECT COUNT(*)::int AS total_locations FROM locations');

  // 2. Menghitung total aset dan rincian berdasarkan condition_status
  const assetStatsRes = await pool.query(`
    SELECT
      COUNT(*)::int AS total_assets,
      COUNT(*) FILTER (WHERE condition_status = 'Baik')::int AS total_baik,
      COUNT(*) FILTER (WHERE condition_status = 'Pemeliharaan')::int AS total_pemeliharaan,
      COUNT(*) FILTER (WHERE condition_status = 'Rusak')::int AS total_rusak
    FROM assets
  `);

  // 3. Menghitung jumlah pemeliharaan yang berstatus 'Proses'
  const activeMaintRes = await pool.query(
    "SELECT COUNT(*)::int AS active_maintenances FROM maintenances WHERE status = $1",
    ['Proses']
  );

  // 4. Mengambil 5 aktivitas pemeliharaan terbaru beserta nama aset dan pencatat
  const recentMaintRes = await pool.query(
    `SELECT
      m.id,
      TO_CHAR(m.maintenance_date, 'YYYY-MM-DD') AS maintenance_date,
      m.issue_description,
      m.status,
      a.asset_code,
      a.asset_name,
      u.full_name AS pic_name
    FROM maintenances m
    JOIN assets a ON m.asset_id = a.id
    LEFT JOIN users u ON m.created_by = u.id
    ORDER BY m.maintenance_date DESC, m.id DESC
    LIMIT $1`,
    [5]
  );

  return {
    totalLocations: locationCountRes.rows[0].total_locations,
    assetStats: assetStatsRes.rows[0],
    activeMaintenances: activeMaintRes.rows[0].active_maintenances,
    recentMaintenances: recentMaintRes.rows,
  };
}

module.exports = {
  getDashboardSummary,
};