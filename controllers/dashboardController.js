const dashboardService = require('../services/dashboardService');

// Menampilkan halaman Dashboard dengan statistik nyata dari database
async function index(req, res) {
  try {
    const summary = await dashboardService.getDashboardSummary();
    return res.render('dashboard/index', {
      title: 'Dashboard - SI-INFA TI',
      summary,
    });
  } catch (err) {
    console.error('Error saat memuat dashboard:', err);
    return res.status(500).send('Terjadi kesalahan saat memuat data dashboard.');
  }
}

module.exports = {
  index,
};