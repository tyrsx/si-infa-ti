const authService = require('../services/authService');

// Menampilkan halaman form login
function showLogin(req, res) {
  // Jika sudah login, langsung arahkan ke dashboard
  if (req.session && req.session.user) {
    return res.redirect('/dashboard');
  }
  return res.render('auth/login', {
    title: 'Login - SI-INFA TI',
    error: null,
  });
}

// Memproses permintaan login dari form
async function login(req, res) {
  const { username, password } = req.body;

  try {
    const user = await authService.verifyCredentials(username, password);

    if (!user) {
      return res.status(401).render('auth/login', {
        title: 'Login - SI-INFA TI',
        error: 'Username atau password tidak valid.',
      });
    }

    // Menyimpan data pengguna ke dalam sesi
    req.session.user = user;
    return res.redirect('/dashboard');
  } catch (err) {
    console.error('Error saat proses login:', err);
    return res.status(500).render('auth/login', {
      title: 'Login - SI-INFA TI',
      error: 'Terjadi kesalahan pada server. Silakan coba lagi.',
    });
  }
}

// Menghapus sesi pengguna dan mengarahkan kembali ke halaman login
function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error saat logout:', err);
    }
    res.clearCookie('connect.sid');
    return res.redirect('/login');
  });
}

module.exports = {
  showLogin,
  login,
  logout,
};