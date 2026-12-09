const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function verifikasiToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'Konfigurasi JWT_SECRET belum diatur di server.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await pool.query(
      `SELECT u.id, u.npm, u.username, u.nama_lengkap, u.peran,
              COALESCE(m.status_mahasiswa, 'Aktif') AS status_mahasiswa
       FROM users u
       LEFT JOIN mahasiswa m ON u.npm = m.npm
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Akun tidak ditemukan. Silakan login kembali.' });
    }

    const user = result.rows[0];
    if (user.status_mahasiswa !== 'Aktif') {
      return res.status(403).json({
        message: `Status mahasiswa "${user.status_mahasiswa}". Hubungi pengurus kelas untuk aktivasi.`,
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Sesi telah berakhir atau token tidak valid.' });
    }
    return res.status(500).json({ message: 'Gagal memverifikasi sesi pengguna.', error: err.message });
  }
}

function khususAdmin(req, res, next) {
  if (!req.user || req.user.peran !== 'admin') {
    return res.status(403).json({ message: 'Akses CMS ditolak. Fitur ini khusus Admin/Pengurus Kelas.' });
  }
  next();
}

module.exports = { verifikasiToken, khususAdmin };
