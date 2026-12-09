// Mengecek apakah pengguna sudah memiliki sesi login yang aktif
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  return res.redirect('/login');
}

// Mengecek apakah pengguna yang login memiliki peran 'admin'
function isAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  return res.status(403).render('auth/forbidden', {
    title: 'Akses Ditolak',
    message: 'Halaman atau tindakan ini hanya dapat diakses oleh Admin.',
  });
}

// Meneruskan data user dari session ke seluruh template EJS (via res.locals)
function attachUserToViews(req, res, next) {
  res.locals.currentUser = req.session ? req.session.user : null;
  next();
}

module.exports = {
  isAuthenticated,
  isAdmin,
  attachUserToViews,
};