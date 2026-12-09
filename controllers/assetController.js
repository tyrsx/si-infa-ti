const assetService = require('../services/assetService');
const locationService = require('../services/locationService');

// Menampilkan daftar aset dengan pencarian dan filter
async function index(req, res) {
  const { search = '', status = '', location_id = '' } = req.query;
  try {
    const [assets, locations] = await Promise.all([
      assetService.getAllAssets({ search, status, location_id }),
      locationService.getSimpleLocations(),
    ]);

    return res.render('assets/index', {
      title: 'Aset Infrastruktur TI - SI-INFA TI',
      assets,
      locations,
      filters: { search, status, location_id },
    });
  } catch (err) {
    console.error('Error saat memuat daftar aset:', err);
    return res.status(500).send('Terjadi kesalahan saat memuat data aset.');
  }
}

// Menampilkan detail satu aset beserta riwayat pemeliharaannya
async function show(req, res) {
  try {
    const detail = await assetService.getAssetDetailById(req.params.id);
    if (!detail) {
      return res.status(404).send('Data aset tidak ditemukan.');
    }

    return res.render('assets/detail', {
      title: `Detail Aset ${detail.asset.asset_code} - SI-INFA TI`,
      asset: detail.asset,
      maintenances: detail.maintenances,
    });
  } catch (err) {
    console.error('Error saat memuat detail aset:', err);
    return res.status(500).send('Terjadi kesalahan saat memuat detail aset.');
  }
}

// Menampilkan form tambah aset (khusus Admin)
async function createForm(req, res) {
  try {
    const locations = await locationService.getSimpleLocations();
    return res.render('assets/form', {
      title: 'Tambah Aset TI - SI-INFA TI',
      mode: 'create',
      asset: {},
      locations,
      error: null,
    });
  } catch (err) {
    console.error('Error saat membuka form tambah aset:', err);
    return res.status(500).send('Terjadi kesalahan pada server.');
  }
}

// Menyimpan aset baru ke database (khusus Admin)
async function store(req, res) {
  const formData = req.body;
  try {
    await assetService.createAsset(formData);
    req.session.flash = {
      type: 'success',
      message: `Aset TI "${formData.asset_code.trim().toUpperCase()} - ${formData.asset_name.trim()}" berhasil ditambahkan.`,
    };
    return res.redirect('/assets');
  } catch (err) {
    console.error('Error saat menambah aset:', err);
    const locations = await locationService.getSimpleLocations();
    const errorMsg = err.code === '23505'
      ? 'Kode aset sudah terdaftar. Gunakan kode aset yang unik.'
      : 'Gagal menyimpan data aset.';
    return res.status(400).render('assets/form', {
      title: 'Tambah Aset TI - SI-INFA TI',
      mode: 'create',
      asset: formData,
      locations,
      error: errorMsg,
    });
  }
}

// Menampilkan form edit aset berdasarkan ID (khusus Admin)
async function editForm(req, res) {
  try {
    const [asset, locations] = await Promise.all([
      assetService.getAssetById(req.params.id),
      locationService.getSimpleLocations(),
    ]);

    if (!asset) {
      return res.status(404).send('Data aset tidak ditemukan.');
    }

    return res.render('assets/form', {
      title: 'Edit Aset TI - SI-INFA TI',
      mode: 'edit',
      asset,
      locations,
      error: null,
    });
  } catch (err) {
    console.error('Error saat membuka form edit aset:', err);
    return res.status(500).send('Terjadi kesalahan pada server.');
  }
}

// Memperbarui data aset di database (khusus Admin)
async function update(req, res) {
  const { id } = req.params;
  const formData = req.body;
  try {
    await assetService.updateAsset(id, formData);
    req.session.flash = {
      type: 'success',
      message: `Data aset "${formData.asset_code.trim().toUpperCase()} - ${formData.asset_name.trim()}" berhasil diperbarui.`,
    };
    return res.redirect('/assets');
  } catch (err) {
    console.error('Error saat memperbarui aset:', err);
    const locations = await locationService.getSimpleLocations();
    const errorMsg = err.code === '23505'
      ? 'Kode aset sudah digunakan oleh perangkat lain.'
      : 'Gagal memperbarui data aset.';
    return res.status(400).render('assets/form', {
      title: 'Edit Aset TI - SI-INFA TI',
      mode: 'edit',
      asset: { id, ...formData },
      locations,
      error: errorMsg,
    });
  }
}

// Menghapus data aset (khusus Admin)
async function destroy(req, res) {
  try {
    const existing = await assetService.getAssetById(req.params.id);
    await assetService.deleteAsset(req.params.id);
    const label = existing ? `${existing.asset_code} - ${existing.asset_name}` : 'Aset TI';
    req.session.flash = {
      type: 'success',
      message: `Data aset "${label}" berhasil dihapus.`,
    };
    return res.redirect('/assets');
  } catch (err) {
    console.error('Error saat menghapus aset:', err);
    req.session.flash = {
      type: 'danger',
      message: 'Gagal menghapus data aset.',
    };
    return res.redirect('/assets');
  }
}

module.exports = {
  index,
  show,
  createForm,
  store,
  editForm,
  update,
  destroy,
};