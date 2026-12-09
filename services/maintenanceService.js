const pool = require('../config/db');

// Mengambil seluruh riwayat pemeliharaan dengan opsi pencarian dan filter status
async function getAllMaintenances({ search, status }) {
  const conditions = [];
  const params = [];

  if (search && search.trim() !== '') {
    params.push(`%${search.trim()}%`);
    conditions.push(
      `(a.asset_code ILIKE $${params.length} OR a.asset_name ILIKE $${params.length} OR m.issue_description ILIKE $${params.length})`
    );
  }

  if (status && status.trim() !== '') {
    params.push(status.trim());
    conditions.push(`m.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const query = `
    SELECT
      m.id,
      m.asset_id,
      TO_CHAR(m.maintenance_date, 'YYYY-MM-DD') AS maintenance_date,
      m.issue_description,
      m.action_taken,
      m.status,
      a.asset_code,
      a.asset_name,
      u.full_name AS pic_name
    FROM maintenances m
    JOIN assets a ON m.asset_id = a.id
    LEFT JOIN users u ON m.created_by = u.id
    ${whereClause}
    ORDER BY m.maintenance_date DESC, m.id DESC
  `;

  const result = await pool.query(query, params);
  return result.rows;
}

// Mengambil daftar aset ringkas untuk pilihan dropdown di form pemeliharaan
async function getAssetsForDropdown() {
  const result = await pool.query(
    'SELECT id, asset_code, asset_name, condition_status FROM assets ORDER BY asset_code ASC'
  );
  return result.rows;
}

// Mengambil satu data log pemeliharaan berdasarkan ID (untuk form edit)
async function getMaintenanceById(id) {
  const result = await pool.query(
    `SELECT
      id,
      asset_id,
      TO_CHAR(maintenance_date, 'YYYY-MM-DD') AS maintenance_date,
      issue_description,
      action_taken,
      status
    FROM maintenances
    WHERE id = $1
    LIMIT 1`,
    [id]
  );
  return result.rows[0] || null;
}

// Menentukan status kondisi aset berdasarkan status log pemeliharaan
function mapAssetCondition(maintenanceStatus) {
  return maintenanceStatus === 'Selesai' ? 'Baik' : 'Pemeliharaan';
}

// Menambah log pemeliharaan dan menyinkronkan condition_status aset secara transaksional
async function createMaintenance({ asset_id, maintenance_date, issue_description, action_taken, status }, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Simpan catatan pemeliharaan baru
    await client.query(
      `INSERT INTO maintenances (asset_id, maintenance_date, issue_description, action_taken, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        parseInt(asset_id, 10),
        maintenance_date,
        issue_description.trim(),
        action_taken ? action_taken.trim() : null,
        status,
        userId,
      ]
    );

    // 2. Sinkronkan status kondisi pada tabel assets
    const nextCondition = mapAssetCondition(status);
    await client.query(
      'UPDATE assets SET condition_status = $1 WHERE id = $2',
      [nextCondition, parseInt(asset_id, 10)]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Memperbarui log pemeliharaan dan menyinkronkan condition_status aset secara transaksional
async function updateMaintenance(id, { asset_id, maintenance_date, issue_description, action_taken, status }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Perbarui data log pemeliharaan
    await client.query(
      `UPDATE maintenances
       SET asset_id = $1,
           maintenance_date = $2,
           issue_description = $3,
           action_taken = $4,
           status = $5
       WHERE id = $6`,
      [
        parseInt(asset_id, 10),
        maintenance_date,
        issue_description.trim(),
        action_taken ? action_taken.trim() : null,
        status,
        id,
      ]
    );

    // 2. Sinkronkan status kondisi aset terkait
    const nextCondition = mapAssetCondition(status);
    await client.query(
      'UPDATE assets SET condition_status = $1 WHERE id = $2',
      [nextCondition, parseInt(asset_id, 10)]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Menghapus catatan pemeliharaan berdasarkan ID
async function deleteMaintenance(id) {
  await pool.query('DELETE FROM maintenances WHERE id = $1', [id]);
}

module.exports = {
  getAllMaintenances,
  getAssetsForDropdown,
  getMaintenanceById,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
};