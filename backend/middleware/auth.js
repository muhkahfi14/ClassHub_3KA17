const jwt = require('jsonwebtoken');

function verifikasiToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(403).json({ message: 'Sesi telah berakhir atau token tidak valid.' });
  }
}

function khususAdmin(req, res, next) {
  if (req.user.peran !== 'admin') {
    return res.status(403).json({ message: 'Akses CMS ditolak. Fitur ini khusus Admin/Pengurus Kelas.' });
  }
  next();
}

module.exports = { verifikasiToken, khususAdmin };