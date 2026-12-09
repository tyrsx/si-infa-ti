const bcrypt = require('bcrypt');
const pool = require('../config/db');

// Memverifikasi kecocokan username dan password dengan hash di PostgreSQL
async function verifyCredentials(username, password) {
  const result = await pool.query(
    'SELECT id, username, password_hash, full_name, role FROM users WHERE username = $1 LIMIT 1',
    [username]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const user = result.rows[0];
  const isPasswordMatch = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordMatch) {
    return null;
  }

  // Kembalikan data user tanpa menyertakan password_hash
  return {
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
  };
}

module.exports = {
  verifyCredentials,
};