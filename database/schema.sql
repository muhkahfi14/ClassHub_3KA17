-- ==========================================
-- SKEMA DATABASE CLASS HUB 3KA17 (PostgreSQL)
-- ==========================================

-- A. Master mata kuliah
CREATE TABLE IF NOT EXISTS mata_kuliah (
    id   SERIAL PRIMARY KEY,
    nama VARCHAR(100) UNIQUE NOT NULL
);

-- B. Warga kelas
CREATE TABLE IF NOT EXISTS mahasiswa (
    id               SERIAL PRIMARY KEY,
    npm              VARCHAR(8) UNIQUE NOT NULL,
    nama_lengkap     VARCHAR(100) NOT NULL,
    status_mahasiswa VARCHAR(20) NOT NULL DEFAULT 'Aktif'
                     CHECK (status_mahasiswa IN ('Aktif', 'Cuti', 'Non-Aktif'))
);

-- C. Akun login (npm boleh NULL untuk developer non-mahasiswa)
CREATE TABLE IF NOT EXISTS users (
    id           SERIAL PRIMARY KEY,
    username     VARCHAR(50) UNIQUE NOT NULL,
    password     VARCHAR(255) NOT NULL,
    nama_lengkap VARCHAR(100) NOT NULL,
    npm          VARCHAR(8) UNIQUE
                 REFERENCES mahasiswa(npm) ON UPDATE CASCADE ON DELETE SET NULL,
    peran        VARCHAR(20) NOT NULL DEFAULT 'anggota'
                 CHECK (peran IN ('admin', 'anggota')),
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- D. Jadwal kuliah
CREATE TABLE IF NOT EXISTS jadwal_kuliah (
    id             SERIAL PRIMARY KEY,
    mata_kuliah_id INT NOT NULL REFERENCES mata_kuliah(id) ON DELETE CASCADE,
    hari           VARCHAR(10) NOT NULL
                   CHECK (hari IN ('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu')),
    jam_mulai      TIME NOT NULL,
    jam_selesai    TIME NOT NULL,
    dosen          VARCHAR(100),
    ruangan        VARCHAR(50),
    keterangan     VARCHAR(100),
    CHECK (jam_selesai > jam_mulai)
);

-- E. Tugas kelas
CREATE TABLE IF NOT EXISTS tugas_kelas (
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
CREATE TABLE IF NOT EXISTS pengumuman (
    id             SERIAL PRIMARY KEY,
    judul          VARCHAR(150) NOT NULL,
    isi_pengumuman TEXT NOT NULL,
    tanggal_dibuat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    dibuat_oleh    INT REFERENCES users(id) ON DELETE SET NULL
);

-- G. Repositori materi kuliah (Google Drive)
CREATE TABLE IF NOT EXISTS materi_kuliah (
    id             SERIAL PRIMARY KEY,
    mata_kuliah_id INT NOT NULL REFERENCES mata_kuliah(id) ON DELETE CASCADE,
    judul_materi   VARCHAR(150) NOT NULL,
    gdrive_url     TEXT NOT NULL,
    gdrive_file_id VARCHAR(255),
    diunggah_pada  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    diunggah_oleh  INT REFERENCES users(id) ON DELETE SET NULL
);

-- H. Log aktivitas admin
CREATE TABLE IF NOT EXISTS log_aktivitas (
    id      SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    aksi    TEXT NOT NULL,
    waktu   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index untuk query yang sering dipakai website
CREATE INDEX IF NOT EXISTS idx_jadwal_hari    ON jadwal_kuliah(hari, jam_mulai);
CREATE INDEX IF NOT EXISTS idx_tugas_deadline ON tugas_kelas(deadline);
CREATE INDEX IF NOT EXISTS idx_pengumuman_tgl ON pengumuman(tanggal_dibuat DESC);
CREATE INDEX IF NOT EXISTS idx_materi_tgl     ON materi_kuliah(diunggah_pada DESC);
CREATE INDEX IF NOT EXISTS idx_log_waktu      ON log_aktivitas(waktu DESC);
