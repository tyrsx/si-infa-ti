const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const pool = require('../config/db');

async function seedDatabase() {
  try {
    console.log('Memulai inisialisasi tabel dan pengisian data dummy...');

    // 1. Membaca dan mengeksekusi schema.sql untuk membuat tabel
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    await pool.query(schemaSql);
    console.log('Tabel berhasil dibuat/diverifikasi.');

    // 2. Membuat hash password menggunakan bcrypt (salt rounds = 10)
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const userPasswordHash = await bcrypt.hash('user123', 10);

    // 3. Mengisi data awal Users (1 Admin & 1 User)
    await pool.query(
      `INSERT INTO users (username, password_hash, full_name, role)
       VALUES 
         ('admin', $1, 'Nasywa HH (Aslab TKITI)', 'admin'),
         ('user', $2, 'Mahasiswa / Staf Kampus', 'user')
       ON CONFLICT (username) DO NOTHING`,
      [adminPasswordHash, userPasswordHash]
    );

    // 4. Mengisi data dummy Lokasi Infrastruktur TI
    await pool.query(
      `INSERT INTO locations (location_code, location_name, building, pic_name)
       VALUES
         ('LAB-TKITI', 'Laboratorium TKITI', 'Gedung FTI Lt. 2', 'Koordinator Lab TKITI'),
         ('R-SRV-01', 'Ruang Server Utama', 'Gedung FTI Lt. 1', 'Admin Jaringan FTI'),
         ('R-KUL-201', 'Ruang Kuliah 201', 'Gedung Kuliah Bersama Lt. 2', 'Staf Sarpras TI')
       ON CONFLICT (location_code) DO NOTHING`
    );

    // Mengambil ID lokasi untuk relasi pada tabel assets
    const locRes = await pool.query('SELECT id, location_code FROM locations');
    const locMap = {};
    locRes.rows.forEach((row) => {
      locMap[row.location_code] = row.id;
    });

    // 5. Mengisi data dummy Aset Infrastruktur TI
    await pool.query(
      `INSERT INTO assets (asset_code, asset_name, category, brand_model, condition_status, location_id, notes)
       VALUES
         ('TI-NET-001', 'Core Switch Lab TKITI', 'Jaringan', 'Cisco Catalyst 2960-X', 'Baik', $1, 'Switch utama rak jaringan lab'),
         ('TI-SRV-001', 'Server Virtualisasi Proxmox', 'Komputer/Server', 'Dell PowerEdge R740', 'Baik', $2, 'Host VM praktikum dan tugas besar'),
         ('TI-PC-004', 'PC Workstation Praktikum 04', 'Komputer/Server', 'Lenovo ThinkCentre M720', 'Pemeliharaan', $1, 'Sedang instalasi ulang OS Linux'),
         ('TI-MM-002', 'Proyektor Ruang Kelas', 'Multimedia', 'Epson EB-X500', 'Rusak', $3, 'Lampu proyektor redup dan perlu penggantian')
       ON CONFLICT (asset_code) DO NOTHING`,
      [locMap['LAB-TKITI'], locMap['R-SRV-01'], locMap['R-KUL-201']]
    );

    // 6. Mengisi data dummy Log Pemeliharaan awal (jika tabel maintenances masih kosong)
    const maintCount = await pool.query('SELECT COUNT(*) FROM maintenances');
    if (parseInt(maintCount.rows[0].count, 10) === 0) {
      const assetRes = await pool.query("SELECT id FROM assets WHERE asset_code = 'TI-PC-004' LIMIT 1");
      const adminRes = await pool.query("SELECT id FROM users WHERE username = 'admin' LIMIT 1");

      if (assetRes.rows.length > 0 && adminRes.rows.length > 0) {
        await pool.query(
          `INSERT INTO maintenances (asset_id, maintenance_date, issue_description, action_taken, status, created_by)
           VALUES ($1, CURRENT_DATE, 'Booting lambat dan partisi sistem penuh', 'Pembersihan disk dan instalasi ulang Ubuntu LTS', 'Proses', $2)`,
          [assetRes.rows[0].id, adminRes.rows[0].id]
        );
      }
    }

    console.log('Data dummy berhasil diisi!');
    console.log('Akun uji coba -> Admin: admin / admin123 | User: user / user123');
  } catch (err) {
    console.error('Gagal menjalankan seed database:', err);
  } finally {
    await pool.end();
  }
}

seedDatabase();