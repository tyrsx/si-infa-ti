const maintenanceService = require('../services/maintenanceService');

// Menampilkan daftar log pemeliharaan dengan pencarian dan filter status
async function index(req, res) {
  const { search = '', status = '' } = req.query;
  try {
    const maintenances = await maintenanceService.getAllMaintenances({ search, status });
    return res.render('maintenances/index', {
      title: 'Log Pemeliharaan Aset - SI-INFA TI',
      maintenances,
      filters: { search, status },
    });
  } catch (err) {
    console.error('Error saat memuat daftar pemeliharaan:', err);
    return res.status(500).send('Terjadi kesalahan saat memuat data pemeliharaan.');
  }
}

// Menampilkan form tambah log pemeliharaan (khusus Admin)
async function createForm(req, res) {
  try {
    const assets = await maintenanceService.getAssetsForDropdown();
    const today = new Date().toISOString().split('T')[0];

    return res.render('maintenances/form', {
      title: 'Catat Pemeliharaan Aset - SI-INFA TI',
      mode: 'create',
      maintenance: { maintenance_date: today, status: 'Proses' },
      assets,
      error: null,
    });
  } catch (err) {
    console.error('Error saat membuka form tambah pemeliharaan:', err);
    return res.status(500).send('Terjadi kesalahan pada server.');
  }
}

// Menyimpan log pemeliharaan baru ke database (khusus Admin)
async function store(req, res) {
  const formData = req.body;
  const userId = req.session.user ? req.session.user.id : null;

  try {
    await maintenanceService.createMaintenance(formData, userId);
    req.session.flash = {
      type: 'success',
      message: `Log pemeliharaan baru (status: ${formData.status}) berhasil dicatat dan kondisi aset disinkronkan.`,
    };
    return res.redirect('/maintenances');
  } catch (err) {
    console.error('Error saat menyimpan log pemeliharaan:', err);
    const assets = await maintenanceService.getAssetsForDropdown();
    return res.status(400).render('maintenances/form', {
      title: 'Catat Pemeliharaan Aset - SI-INFA TI',
      mode: 'create',
      maintenance: formData,
      assets,
      error: 'Gagal menyimpan catatan pemeliharaan. Pastikan semua field wajib diisi.',
    });
  }
}

// Menampilkan form edit log pemeliharaan berdasarkan ID (khusus Admin)
async function editForm(req, res) {
  try {
    const [maintenance, assets] = await Promise.all([
      maintenanceService.getMaintenanceById(req.params.id),
      maintenanceService.getAssetsForDropdown(),
    ]);

    if (!maintenance) {
      return res.status(404).send('Data log pemeliharaan tidak ditemukan.');
    }

    return res.render('maintenances/form', {
      title: 'Edit Log Pemeliharaan - SI-INFA TI',
      mode: 'edit',
      maintenance,
      assets,
      error: null,
    });
  } catch (err) {
    console.error('Error saat membuka form edit pemeliharaan:', err);
    return res.status(500).send('Terjadi kesalahan pada server.');
  }
}

// Memperbarui log pemeliharaan di database (khusus Admin)
async function update(req, res) {
  const { id } = req.params;
  const formData = req.body;

  try {
    await maintenanceService.updateMaintenance(id, formData);
    req.session.flash = {
      type: 'success',
      message: `Log pemeliharaan berhasil diperbarui (status: ${formData.status}) dan kondisi aset disinkronkan.`,
    };
    return res.redirect('/maintenances');
  } catch (err) {
    console.error('Error saat memperbarui log pemeliharaan:', err);
    const assets = await maintenanceService.getAssetsForDropdown();
    return res.status(400).render('maintenances/form', {
      title: 'Edit Log Pemeliharaan - SI-INFA TI',
      mode: 'edit',
      maintenance: { id, ...formData },
      assets,
      error: 'Gagal memperbarui catatan pemeliharaan.',
    });
  }
}

// Menghapus catatan pemeliharaan (khusus Admin)
async function destroy(req, res) {
  try {
    await maintenanceService.deleteMaintenance(req.params.id);
    req.session.flash = {
      type: 'success',
      message: 'Catatan log pemeliharaan berhasil dihapus.',
    };
    return res.redirect('/maintenances');
  } catch (err) {
    console.error('Error saat menghapus log pemeliharaan:', err);
    req.session.flash = {
      type: 'danger',
      message: 'Gagal menghapus catatan pemeliharaan.',
    };
    return res.redirect('/maintenances');
  }
}

module.exports = {
  index,
  createForm,
  store,
  editForm,
  update,
  destroy,
};