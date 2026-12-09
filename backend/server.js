const path = require('path');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const pool = require('./config/db');
const { uploadToGoogleDrive } = require('./config/gdrive');
const { verifikasiToken, khususAdmin } = require('./middleware/auth');

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

app.use(cors());
app.use(express.json());

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

async function catatLog(userId, aksi) {
  await pool.query('INSERT INTO log_aktivitas (user_id, aksi) VALUES ($1, $2)', [userId, aksi]);
}

// 1. LOGIN BERBASIS NPM (ATAU USERNAME UNTUK DEV NON-MAHASISWA)
app.post('/api/auth/login', async (req, res) => {
  const { npm, password } = req.body || {};
  if (!npm || !password || typeof npm !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'NPM/Username dan kata sandi wajib diisi.' });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'Konfigurasi JWT_SECRET belum diatur di server.' });
  }

  try {
    const identifier = npm.trim();
    const result = await pool.query(
      `SELECT u.*, COALESCE(m.status_mahasiswa, 'Aktif') AS status_mahasiswa
       FROM users u
       LEFT JOIN mahasiswa m ON u.npm = m.npm
       WHERE u.npm = $1 OR u.username = $1`,
      [identifier]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'NPM atau username tidak ditemukan.' });
    }

    const user = result.rows[0];
    if (user.status_mahasiswa !== 'Aktif') {
      return res.status(403).json({
        message: `Status mahasiswa "${user.status_mahasiswa}". Hubungi pengurus kelas untuk aktivasi.`,
      });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Kata sandi salah.' });
    }

    const token = jwt.sign(
      { id: user.id, npm: user.npm, username: user.username, peran: user.peran },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        npm: user.npm,
        nama_lengkap: user.nama_lengkap,
        peran: user.peran,
        status_mahasiswa: user.status_mahasiswa,
      },
    });
  } catch (err) {
    console.error('[LOGIN ERROR]', err);
    res.status(500).json({ message: 'Kesalahan server saat login.', error: err.message });
  }
});

// 2. ENDPOINT DASHBOARD (QUERY SESUAI SECTION 3 FILE 3KA17.sql)
app.get('/api/dashboard', verifikasiToken, async (req, res) => {
  try {
    const [jadwal, tugas, pengumuman, materi, mahasiswa, mataKuliah] = await Promise.all([
      pool.query(`
        SELECT j.id, j.hari, j.jam_mulai, j.jam_selesai, mk.nama AS mata_kuliah,
               j.dosen, j.ruangan, j.keterangan
        FROM jadwal_kuliah j
        JOIN mata_kuliah mk ON mk.id = j.mata_kuliah_id
        ORDER BY array_position(ARRAY['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'], j.hari),
                 j.jam_mulai
      `),
      pool.query(`
        SELECT t.id, mk.nama AS mata_kuliah, t.judul_tugas, t.deskripsi, t.deadline, t.status
        FROM tugas_kelas t
        JOIN mata_kuliah mk ON mk.id = t.mata_kuliah_id
        ORDER BY t.status ASC, t.deadline ASC
      `),
      pool.query(`
        SELECT p.id, p.judul, p.isi_pengumuman, p.tanggal_dibuat, u.nama_lengkap AS pembuat
        FROM pengumuman p
        LEFT JOIN users u ON p.dibuat_oleh = u.id
        ORDER BY p.tanggal_dibuat DESC
      `),
      pool.query(`
        SELECT mt.id, mk.nama AS mata_kuliah, mt.judul_materi, mt.gdrive_url, mt.diunggah_pada
        FROM materi_kuliah mt
        JOIN mata_kuliah mk ON mk.id = mt.mata_kuliah_id
        ORDER BY mt.diunggah_pada DESC
      `),
      pool.query(`
        SELECT m.id, m.npm, m.nama_lengkap, m.status_mahasiswa, COALESCE(u.peran, 'anggota') AS peran
        FROM mahasiswa m
        LEFT JOIN users u ON m.npm = u.npm
        ORDER BY m.npm ASC
      `),
      pool.query('SELECT id, nama FROM mata_kuliah ORDER BY nama ASC'),
    ]);

    res.json({
      user: req.user,
      jadwal: jadwal.rows,
      tugas: tugas.rows,
      pengumuman: pengumuman.rows,
      materi: materi.rows,
      mahasiswa: mahasiswa.rows,
      mataKuliah: mataKuliah.rows,
    });
  } catch (err) {
    console.error('[DASHBOARD ERROR]', err);
    res.status(500).json({ message: 'Gagal memuat data dashboard.', error: err.message });
  }
});

// 3. CMS: TAMBAH & HAPUS PENGUMUMAN
app.post('/api/cms/pengumuman', verifikasiToken, khususAdmin, async (req, res) => {
  const { judul, isi_pengumuman } = req.body || {};
  if (!judul || !isi_pengumuman || !judul.trim() || !isi_pengumuman.trim()) {
    return res.status(400).json({ message: 'Judul dan isi pengumuman wajib diisi.' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO pengumuman (judul, isi_pengumuman, dibuat_oleh) VALUES ($1, $2, $3) RETURNING *',
      [judul.trim(), isi_pengumuman.trim(), req.user.id]
    );
    await catatLog(req.user.id, `Membuat pengumuman: "${judul.trim()}"`);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Gagal menyimpan pengumuman.', error: err.message });
  }
});

app.delete('/api/cms/pengumuman/:id', verifikasiToken, khususAdmin, async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID pengumuman tidak valid.' });

  try {
    const deleted = await pool.query('DELETE FROM pengumuman WHERE id = $1 RETURNING judul', [id]);
    if (deleted.rows.length === 0) {
      return res.status(404).json({ message: 'Pengumuman tidak ditemukan.' });
    }
    await catatLog(req.user.id, `Menghapus pengumuman: "${deleted.rows[0].judul}"`);
    res.json({ message: 'Pengumuman berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menghapus pengumuman.', error: err.message });
  }
});

// 4. CMS: TAMBAH, UBAH STATUS, & HAPUS TUGAS KULIAH
app.post('/api/cms/tugas', verifikasiToken, khususAdmin, async (req, res) => {
  const { mata_kuliah_id, judul_tugas, deskripsi, deadline } = req.body || {};
  const mkId = parsePositiveInt(mata_kuliah_id);
  if (!mkId || !judul_tugas || !judul_tugas.trim() || !deadline) {
    return res.status(400).json({ message: 'Mata kuliah, judul tugas, dan deadline wajib diisi.' });
  }

  try {
    const mkCheck = await pool.query('SELECT id FROM mata_kuliah WHERE id = $1', [mkId]);
    if (mkCheck.rows.length === 0) {
      return res.status(400).json({ message: 'Mata kuliah tidak ditemukan.' });
    }

    const result = await pool.query(
      'INSERT INTO tugas_kelas (mata_kuliah_id, judul_tugas, deskripsi, deadline, dibuat_oleh) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [mkId, judul_tugas.trim(), (deskripsi || '').trim(), deadline, req.user.id]
    );
    await catatLog(req.user.id, `Menambahkan tugas baru: "${judul_tugas.trim()}"`);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Gagal menyimpan tugas.', error: err.message });
  }
});

app.patch('/api/cms/tugas/:id/status', verifikasiToken, khususAdmin, async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const { status } = req.body || {};
  if (!id) return res.status(400).json({ message: 'ID tugas tidak valid.' });
  if (!['Aktif', 'Selesai'].includes(status)) {
    return res.status(400).json({ message: 'Status tugas harus "Aktif" atau "Selesai".' });
  }

  try {
    const updated = await pool.query(
      'UPDATE tugas_kelas SET status = $1 WHERE id = $2 RETURNING id, judul_tugas, status',
      [status, id]
    );
    if (updated.rows.length === 0) {
      return res.status(404).json({ message: 'Tugas tidak ditemukan.' });
    }
    await catatLog(req.user.id, `Mengubah status tugas "${updated.rows[0].judul_tugas}" menjadi ${status}`);
    res.json(updated.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Gagal memperbarui status tugas.', error: err.message });
  }
});

app.delete('/api/cms/tugas/:id', verifikasiToken, khususAdmin, async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID tugas tidak valid.' });

  try {
    const deleted = await pool.query('DELETE FROM tugas_kelas WHERE id = $1 RETURNING judul_tugas', [id]);
    if (deleted.rows.length === 0) {
      return res.status(404).json({ message: 'Tugas tidak ditemukan.' });
    }
    await catatLog(req.user.id, `Menghapus tugas: "${deleted.rows[0].judul_tugas}"`);
    res.json({ message: 'Tugas berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menghapus tugas.', error: err.message });
  }
});

// 5. CMS: UBAH STATUS MAHASISWA
app.patch('/api/cms/mahasiswa/:id/status', verifikasiToken, khususAdmin, async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const { status_mahasiswa } = req.body || {};
  if (!id) return res.status(400).json({ message: 'ID mahasiswa tidak valid.' });
  if (!['Aktif', 'Cuti', 'Non-Aktif'].includes(status_mahasiswa)) {
    return res.status(400).json({ message: 'Status mahasiswa tidak valid.' });
  }

  try {
    const updated = await pool.query(
      'UPDATE mahasiswa SET status_mahasiswa = $1 WHERE id = $2 RETURNING id, nama_lengkap, npm, status_mahasiswa',
      [status_mahasiswa, id]
    );
    if (updated.rows.length === 0) {
      return res.status(404).json({ message: 'Mahasiswa tidak ditemukan.' });
    }
    const mhs = updated.rows[0];
    await catatLog(req.user.id, `Mengubah status ${mhs.nama_lengkap} (${mhs.npm}) menjadi ${status_mahasiswa}`);
    res.json(mhs);
  } catch (err) {
    res.status(500).json({ message: 'Gagal memperbarui status mahasiswa.', error: err.message });
  }
});

// 6. CMS: UPLOAD MATERI KE GOOGLE DRIVE ATAU SIMPAN TAUTAN, & HAPUS MATERI
app.post('/api/cms/materi/upload', verifikasiToken, khususAdmin, upload.single('file_materi'), async (req, res) => {
  const { mata_kuliah_id, judul_materi, gdrive_url_manual } = req.body || {};
  const mkId = parsePositiveInt(mata_kuliah_id);
  if (!mkId || !judul_materi || !judul_materi.trim()) {
    return res.status(400).json({ message: 'Mata kuliah dan judul materi wajib diisi.' });
  }

  try {
    const mkCheck = await pool.query('SELECT id FROM mata_kuliah WHERE id = $1', [mkId]);
    if (mkCheck.rows.length === 0) {
      return res.status(400).json({ message: 'Mata kuliah tidak ditemukan.' });
    }

    let finalUrl = (gdrive_url_manual || '').trim();
    let fileId = null;

    if (req.file) {
      const driveData = await uploadToGoogleDrive(req.file);
      finalUrl = driveData.webViewLink;
      fileId = driveData.id;
    } else {
      if (finalUrl && !/^https?:\/\//i.test(finalUrl)) {
        finalUrl = `https://${finalUrl}`;
      }
      const gdriveRegex = /^https?:\/\/((drive|docs|sheets|slides|drive\.usercontent)\.google\.com|forms\.gle)\/.+/i;
      if (!gdriveRegex.test(finalUrl)) {
        return res.status(400).json({
          message: 'Unggah file atau masukkan tautan Google Drive/Docs/Sheets/Slides yang valid.',
        });
      }
      finalUrl = finalUrl.replace(/^http:\/\//i, 'https://');
    }

    const result = await pool.query(
      'INSERT INTO materi_kuliah (mata_kuliah_id, judul_materi, gdrive_url, gdrive_file_id, diunggah_oleh) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [mkId, judul_materi.trim(), finalUrl, fileId, req.user.id]
    );

    await catatLog(req.user.id, `Mengunggah materi Google Drive: "${judul_materi.trim()}"`);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('[UPLOAD MATERI ERROR]', err);
    res.status(500).json({ message: 'Gagal mengunggah materi ke Google Drive.', error: err.message });
  }
});

app.delete('/api/cms/materi/:id', verifikasiToken, khususAdmin, async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID materi tidak valid.' });

  try {
    const deleted = await pool.query('DELETE FROM materi_kuliah WHERE id = $1 RETURNING judul_materi', [id]);
    if (deleted.rows.length === 0) {
      return res.status(404).json({ message: 'Materi tidak ditemukan.' });
    }
    await catatLog(req.user.id, `Menghapus materi: "${deleted.rows[0].judul_materi}"`);
    res.json({ message: 'Materi berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ message: 'Gagal menghapus materi.', error: err.message });
  }
});

// 7. CMS: AMBIL LOG AKTIVITAS
app.get('/api/cms/logs', verifikasiToken, khususAdmin, async (req, res) => {
  try {
    const logs = await pool.query(`
      SELECT l.id, l.aksi, l.waktu, COALESCE(u.nama_lengkap, 'System') AS nama_lengkap
      FROM log_aktivitas l
      LEFT JOIN users u ON l.user_id = u.id
      ORDER BY l.waktu DESC LIMIT 30
    `);
    res.json(logs.rows);
  } catch (err) {
    res.status(500).json({ message: 'Gagal memuat log aktivitas.', error: err.message });
  }
});

// Global error handler agar error Multer/JSON tetap mengembalikan JSON
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Ukuran file maksimal adalah 20 MB.' });
    }
    return res.status(400).json({ message: `Gagal memproses file: ${err.message}` });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Format JSON tidak valid.' });
  }
  return res.status(500).json({ message: 'Terjadi kesalahan internal server.', error: err.message });
});

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, async () => {
    console.log(`Server CLASS HUB 3KA17 berjalan di http://localhost:${PORT}`);
    try {
      await pool.query('SELECT 1 FROM users LIMIT 1');
      console.log(`Database PostgreSQL (${process.env.DB_NAME}) terhubung & siap.`);
    } catch (err) {
      console.error(`[DB WARNING] Koneksi / tabel PostgreSQL belum siap: ${err.message}`);
    }
  });
}

module.exports = app;
