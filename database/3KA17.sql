-- Bersihkan tabel lama jika ada (dipindah ke atas agar tidak menghapus tabel setelah dibuat)
DROP TABLE IF EXISTS log_aktivitas, materi_kuliah, pengumuman, tugas_kelas, jadwal_kuliah, users, mahasiswa, mata_kuliah CASCADE;

-- ==========================================
-- 1. PEMBUATAN TABEL
-- ==========================================

-- A. Master mata kuliah (satu nama = satu baris, jadi tidak ada salah ketik)
CREATE TABLE mata_kuliah (
    id   SERIAL PRIMARY KEY,
    nama VARCHAR(100) UNIQUE NOT NULL
);

-- B. Warga kelas
CREATE TABLE mahasiswa (
    id               SERIAL PRIMARY KEY,
    npm              VARCHAR(8) UNIQUE NOT NULL,
    nama_lengkap     VARCHAR(100) NOT NULL,
    status_mahasiswa VARCHAR(20) NOT NULL DEFAULT 'Aktif'
                     CHECK (status_mahasiswa IN ('Aktif', 'Cuti', 'Non-Aktif'))
);

-- C. Akun login (npm boleh NULL untuk developer non-mahasiswa)
CREATE TABLE users (
    id           SERIAL PRIMARY KEY,
    username     VARCHAR(50) UNIQUE NOT NULL,
    password     VARCHAR(255) NOT NULL,            -- simpan hash bcrypt, bukan teks asli
    nama_lengkap VARCHAR(100) NOT NULL,
    npm          VARCHAR(8) UNIQUE
                 REFERENCES mahasiswa(npm) ON UPDATE CASCADE ON DELETE SET NULL,
    peran        VARCHAR(20) NOT NULL DEFAULT 'anggota'
                 CHECK (peran IN ('admin', 'anggota')),
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- D. Jadwal kuliah
CREATE TABLE jadwal_kuliah (
    id             SERIAL PRIMARY KEY,
    mata_kuliah_id INT NOT NULL REFERENCES mata_kuliah(id) ON DELETE CASCADE,
    hari           VARCHAR(10) NOT NULL
                   CHECK (hari IN ('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu')),
    jam_mulai      TIME NOT NULL,
    jam_selesai    TIME NOT NULL,
    dosen          VARCHAR(100),                   -- NULL jika belum diketahui
    ruangan        VARCHAR(50),
    keterangan     VARCHAR(100),                   -- penanda (*, **) atau materi (PHP, Figma, Python)
    CHECK (jam_selesai > jam_mulai)
);

-- E. Tugas kelas
CREATE TABLE tugas_kelas (
    id             SERIAL PRIMARY KEY,
    mata_kuliah_id INT NOT NULL REFERENCES mata_kuliah(id) ON DELETE CASCADE,
    judul_tugas    VARCHAR(150) NOT NULL,
    deskripsi      TEXT,
    deadline       TIMESTAMP NOT NULL,
    status         VARCHAR(20) NOT NULL DEFAULT 'Aktif'
                   CHECK (status IN ('Aktif', 'Selesai')),
    dibuat_oleh    INT REFERENCES users(id) ON DELETE SET NULL
);

-- F. Pengumuman
CREATE TABLE pengumuman (
    id             SERIAL PRIMARY KEY,
    judul          VARCHAR(150) NOT NULL,
    isi_pengumuman TEXT NOT NULL,
    tanggal_dibuat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    dibuat_oleh    INT REFERENCES users(id) ON DELETE SET NULL
);

-- G. Repositori materi kuliah (Google Drive)
CREATE TABLE materi_kuliah (
    id             SERIAL PRIMARY KEY,
    mata_kuliah_id INT NOT NULL REFERENCES mata_kuliah(id) ON DELETE CASCADE,
    judul_materi   VARCHAR(150) NOT NULL,
    gdrive_url     TEXT NOT NULL,
    gdrive_file_id VARCHAR(255),
    diunggah_pada  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    diunggah_oleh  INT REFERENCES users(id) ON DELETE SET NULL
);

-- H. Log aktivitas admin
CREATE TABLE log_aktivitas (
    id      SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    aksi    TEXT NOT NULL,
    waktu   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index untuk query yang sering dipakai website
CREATE INDEX idx_jadwal_hari      ON jadwal_kuliah(hari, jam_mulai);
CREATE INDEX idx_tugas_deadline   ON tugas_kelas(deadline);
CREATE INDEX idx_pengumuman_tgl   ON pengumuman(tanggal_dibuat DESC);
CREATE INDEX idx_materi_tgl       ON materi_kuliah(diunggah_pada DESC);
CREATE INDEX idx_log_waktu        ON log_aktivitas(waktu DESC);

-- ==========================================
-- 2. DUMMY DATA
-- ==========================================

INSERT INTO mata_kuliah (nama) VALUES
('Pemrograman Berbasis Web'),
('Metode Penelitian'),
('Pengantar Sains Data'),
('Interaksi Manusia Komputer'),
('Sistem Keamanan Teknologi Informasi'),
('Graf dan Analisis Algoritma'),
('Konsep Data Mining'),
('Jejaring Sosial dan Konten Kreatif');

INSERT INTO mahasiswa (npm, nama_lengkap, status_mahasiswa) VALUES
('10124007', 'Abi Najwan Nikantio', 'Aktif'),
('10124461', 'Fathan Arrizky Casillas', 'Aktif'),
('12345680', 'Haikal Budi Putra', 'Aktif'),
('10124672', 'Lauren Hanifah Almutawaqilah', 'Aktif'),
('10124898', 'Muhammad Kahfi', 'Aktif'),
('11124080', 'Ombun Abinaya Hutagalung', 'Aktif');

-- Akun demo sesuai tombol "Isi Cepat Akun Demo" di LoginPage.jsx (password: 3ka17jaya)
INSERT INTO users (username, password, nama_lengkap, npm, peran) VALUES
('10124898', '$2b$10$7A6s30bl0lEgO68nr0MU1ePZPL7JlvU6FAg5n1a2LMcfiz/lOXbD.', 'Muhammad Kahfi', '10124898', 'anggota'),
('10124672', '$2b$10$7A6s30bl0lEgO68nr0MU1ePZPL7JlvU6FAg5n1a2LMcfiz/lOXbD.', 'Lauren Hanifah Almutawaqilah', '10124672', 'admin');

INSERT INTO jadwal_kuliah (mata_kuliah_id, hari, jam_mulai, jam_selesai, dosen, ruangan, keterangan)
SELECT mk.id, v.hari, v.jam_mulai::time, v.jam_selesai::time, v.dosen, v.ruangan, v.keterangan
FROM (VALUES
    ('Pemrograman Berbasis Web',            'Senin',  '09:30', '11:30', 'Rheza Andika',             'E335',   '**'),
    ('Metode Penelitian',                   'Senin',  '11:30', '12:30', 'Puji Rahayu Setyaningsih', 'E335',   NULL),
    ('Pengantar Sains Data',                'Senin',  '15:30', '17:30', NULL,                       'F8-531', 'Python'),
    ('Interaksi Manusia Komputer',          'Rabu',   '07:30', '10:30', 'Febriani',                 'E212',   '*/**'),
    ('Sistem Keamanan Teknologi Informasi', 'Rabu',   '10:30', '13:30', 'Rodiah',                   'E212',   '*'),
    ('Graf dan Analisis Algoritma',         'Rabu',   '14:30', '17:30', 'Ricky Agus Tjiptanata',    'E448',   NULL),
    ('Pemrograman Berbasis Web',            'Kamis',  '09:30', '11:30', NULL,                       'H404',   'PHP'),
    ('Interaksi Manusia Komputer',          'Kamis',  '13:30', '15:30', NULL,                       'F8-423', 'Figma'),
    ('Pengantar Sains Data',                'Sabtu',  '11:30', '13:30', 'I Made Wiryana',           'E347',   '**'),
    ('Konsep Data Mining',                  'Sabtu',  '13:30', '15:30', 'Silvia Harlena',           'E347',   NULL),
    ('Jejaring Sosial dan Konten Kreatif',  'Sabtu',  '15:30', '17:30', 'Novia Fatimah',            'E317',   NULL)
) AS v(mata_kuliah, hari, jam_mulai, jam_selesai, dosen, ruangan, keterangan)
JOIN mata_kuliah mk ON mk.nama = v.mata_kuliah;

-- Deadline dibuat relatif terhadap hari ini supaya tidak langsung kedaluwarsa
INSERT INTO tugas_kelas (mata_kuliah_id, judul_tugas, deskripsi, deadline)
SELECT mk.id, v.judul, v.deskripsi, v.deadline
FROM (VALUES
    ('Pemrograman Berbasis Web', 'Tugas 1 HTML & CSS',  'Bikin tampilan profil kelas sederhana', (CURRENT_DATE + 7)  + TIME '23:59'),
    ('Pengantar Sains Data',     'Latihan Pandas',      'Kerjakan latihan sesuai petunjuk di LMS', (CURRENT_DATE + 12) + TIME '23:59')
) AS v(mata_kuliah, judul, deskripsi, deadline)
JOIN mata_kuliah mk ON mk.nama = v.mata_kuliah;

INSERT INTO pengumuman (judul, isi_pengumuman) VALUES
('Matkul Pemrograman Web Minggu Depan Libur',
 'Dosen bersangkutan sedang dinas luar kota, tugas dikumpul via email.');

-- ==========================================
-- 3. QUERY UNTUK WEBSITE
-- ==========================================

-- Jadwal urut hari lalu jam
SELECT j.hari, j.jam_mulai, j.jam_selesai, mk.nama AS mata_kuliah,
       j.dosen, j.ruangan, j.keterangan
FROM jadwal_kuliah j
JOIN mata_kuliah mk ON mk.id = j.mata_kuliah_id
ORDER BY array_position(ARRAY['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'], j.hari),
         j.jam_mulai;

-- Tugas aktif, deadline terdekat dulu
SELECT t.id, mk.nama AS mata_kuliah, t.judul_tugas, t.deskripsi, t.deadline
FROM tugas_kelas t
JOIN mata_kuliah mk ON mk.id = t.mata_kuliah_id
WHERE t.status = 'Aktif'
ORDER BY t.deadline;

-- Pengumuman terbaru
SELECT id, judul, isi_pengumuman, tanggal_dibuat
FROM pengumuman
ORDER BY tanggal_dibuat DESC;
