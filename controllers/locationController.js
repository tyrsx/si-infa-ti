const locationService = require('../services/locationService');

// Menampilkan daftar semua lokasi/ruangan
async function index(req, res) {
  try {
    const locations = await locationService.getAllLocations();
    return res.render('locations/index', {
      title: 'Lokasi & Ruangan TI - SI-INFA TI',
      locations,
    });
  } catch (err) {
    console.error('Error saat memuat daftar lokasi:', err);
    return res.status(500).send('Terjadi kesalahan saat memuat data lokasi.');
  }
}

// Menampilkan form tambah lokasi (khusus Admin)
function createForm(req, res) {
  return res.render('locations/form', {
    title: 'Tambah Lokasi - SI-INFA TI',
    mode: 'create',
    location: {},
    error: null,
  });
}

// Menyimpan data lokasi baru ke database (khusus Admin)
async function store(req, res) {
  const { location_code, location_name, building, pic_name } = req.body;
  try {
    await locationService.createLocation({ location_code, location_name, building, pic_name });
    req.session.flash = {
      type: 'success',
      message: `Data lokasi "${location_code.trim().toUpperCase()} - ${location_name.trim()}" berhasil ditambahkan.`,
    };
    return req.session.save(() => res.redirect('/locations'));
  } catch (err) {
    console.error('Error saat menambah lokasi:', err);
    const errorMsg = err.code === '23505'
      ? 'Kode lokasi sudah terdaftar. Gunakan kode lain.'
      : 'Gagal menyimpan data lokasi.';
    return res.status(400).render('locations/form', {
      title: 'Tambah Lokasi - SI-INFA TI',
      mode: 'create',
      location: { location_code, location_name, building, pic_name },
      error: errorMsg,
    });
  }
}

// Menampilkan form edit lokasi berdasarkan ID (khusus Admin)
async function editForm(req, res) {
  try {
    const location = await locationService.getLocationById(req.params.id);
    if (!location) {
      return res.status(404).send('Data lokasi tidak ditemukan.');
    }
    return res.render('locations/form', {
      title: 'Edit Lokasi - SI-INFA TI',
      mode: 'edit',
      location,
      error: null,
    });
  } catch (err) {
    console.error('Error saat membuka form edit lokasi:', err);
    return res.status(500).send('Terjadi kesalahan pada server.');
  }
}

// Memperbarui data lokasi di database (khusus Admin)
async function update(req, res) {
  const { id } = req.params;
  const { location_code, location_name, building, pic_name } = req.body;
  try {
    await locationService.updateLocation(id, { location_code, location_name, building, pic_name });
    req.session.flash = {
      type: 'success',
      message: `Data lokasi "${location_code.trim().toUpperCase()} - ${location_name.trim()}" berhasil diperbarui.`,
    };
    return req.session.save(() => res.redirect('/locations'));
  } catch (err) {
    console.error('Error saat memperbarui lokasi:', err);
    const errorMsg = err.code === '23505'
      ? 'Kode lokasi sudah digunakan oleh ruangan lain.'
      : 'Gagal memperbarui data lokasi.';
    return res.status(400).render('locations/form', {
      title: 'Edit Lokasi - SI-INFA TI',
      mode: 'edit',
      location: { id, location_code, location_name, building, pic_name },
      error: errorMsg,
    });
  }
}

// Menghapus data lokasi (khusus Admin)
async function destroy(req, res) {
  try {
    const existing = await locationService.getLocationById(req.params.id);
    await locationService.deleteLocation(req.params.id);
    const label = existing ? `${existing.location_code} - ${existing.location_name}` : 'Lokasi';
    req.session.flash = {
      type: 'success',
      message: `Data lokasi "${label}" berhasil dihapus.`,
    };
    return req.session.save(() => res.redirect('/locations'));
  } catch (err) {
    console.error('Error saat menghapus lokasi:', err);
    req.session.flash = {
      type: 'danger',
      message: 'Gagal menghapus data lokasi.',
    };
    return req.session.save(() => res.redirect('/locations'));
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