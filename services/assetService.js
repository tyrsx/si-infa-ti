const pool = require('../config/db');

// Mengambil daftar aset dengan opsi pencarian dan filter status/lokasi
async function getAllAssets({ search, status, location_id }) {
  const conditions = [];
  const params = [];

  if (search && search.trim() !== '') {
    params.push(`%${search.trim()}%`);
    conditions.push(`(a.asset_code ILIKE $${params.length} OR a.asset_name ILIKE $${params.length})`);
  }

  if (status && status.trim() !== '') {
    params.push(status.trim());
    conditions.push(`a.condition_status = $${params.length}`);
  }

  if (location_id && location_id.trim() !== '') {
    params.push(parseInt(location_id, 10));
    conditions.push(`a.location_id = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const query = `
    SELECT
      a.id,
      a.asset_code,
      a.asset_name,
      a.category,
      a.brand_model,
      a.condition_status,
      a.location_id,
      l.location_code,
      l.location_name
    FROM assets a
    LEFT JOIN locations l ON a.location_id = l.id
    ${whereClause}
    ORDER BY a.asset_code ASC
  `;

  const result = await pool.query(query, params);
  return result.rows;
}

// Mengambil satu data aset untuk form edit
async function getAssetById(id) {
  const result = await pool.query(
    `SELECT id, asset_code, asset_name, category, brand_model, condition_status, location_id, notes
     FROM assets WHERE id = $1 LIMIT 1`,
    [id]
  );
  return result.rows[0] || null;
}

// Mengambil detail lengkap aset beserta riwayat pemeliharaannya
async function getAssetDetailById(id) {
  const assetRes = await pool.query(
    `SELECT
      a.id,
      a.asset_code,
      a.asset_name,
      a.category,
      a.brand_model,
      a.condition_status,
      a.notes,
      TO_CHAR(a.created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
      l.location_code,
      l.location_name,
      l.building
    FROM assets a
    LEFT JOIN locations l ON a.location_id = l.id
    WHERE a.id = $1
    LIMIT 1`,
    [id]
  );

  if (assetRes.rows.length === 0) {
    return null;
  }

  const maintRes = await pool.query(
    `SELECT
      m.id,
      TO_CHAR(m.maintenance_date, 'YYYY-MM-DD') AS maintenance_date,
      m.issue_description,
      m.action_taken,
      m.status,
      u.full_name AS pic_name
    FROM maintenances m
    LEFT JOIN users u ON m.created_by = u.id
    WHERE m.asset_id = $1
    ORDER BY m.maintenance_date DESC, m.id DESC`,
    [id]
  );

  return {
    asset: assetRes.rows[0],
    maintenances: maintRes.rows,
  };
}

// Menambahkan aset baru
async function createAsset({ asset_code, asset_name, category, brand_model, condition_status, location_id, notes }) {
  const locId = location_id && location_id !== '' ? parseInt(location_id, 10) : null;
  await pool.query(
    `INSERT INTO assets (asset_code, asset_name, category, brand_model, condition_status, location_id, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      asset_code.trim().toUpperCase(),
      asset_name.trim(),
      category.trim(),
      brand_model ? brand_model.trim() : null,
      condition_status,
      locId,
      notes ? notes.trim() : null,
    ]
  );
}

// Memperbarui data aset berdasarkan ID
async function updateAsset(id, { asset_code, asset_name, category, brand_model, condition_status, location_id, notes }) {
  const locId = location_id && location_id !== '' ? parseInt(location_id, 10) : null;
  await pool.query(
    `UPDATE assets
     SET asset_code = $1, asset_name = $2, category = $3, brand_model = $4,
         condition_status = $5, location_id = $6, notes = $7
     WHERE id = $8`,
    [
      asset_code.trim().toUpperCase(),
      asset_name.trim(),
      category.trim(),
      brand_model ? brand_model.trim() : null,
      condition_status,
      locId,
      notes ? notes.trim() : null,
      id,
    ]
  );
}

// Menghapus data aset berdasarkan ID
async function deleteAsset(id) {
  await pool.query('DELETE FROM assets WHERE id = $1', [id]);
}

module.exports = {
  getAllAssets,
  getAssetById,
  getAssetDetailById,
  createAsset,
  updateAsset,
  deleteAsset,
};