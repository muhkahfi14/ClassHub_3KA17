import { Clock, ExternalLink, Share2, Users, FolderOpen, Calendar, Megaphone } from 'lucide-react';

const wibFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatWIB(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '-';
  const parts = Object.fromEntries(wibFormatter.formatToParts(d).map((p) => [p.type, p.value]));
  return `${parts.day}-${parts.month}-${parts.year} ${parts.hour}:${parts.minute} WIB`;
}

function getBadgeDeadline(deadlineStr, status) {
  if (status === 'Selesai') {
    return { label: 'Selesai', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' };
  }
  const diffHours = (new Date(deadlineStr) - new Date()) / (1000 * 60 * 60);
  if (diffHours < 0) return { label: 'Lewat Tenggat', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400' };
  if (diffHours <= 24) return { label: `${Math.ceil(diffHours)} Jam Lagi`, cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' };
  if (diffHours <= 72) return { label: `${Math.ceil(diffHours / 24)} Hari Lagi`, cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' };
  return { label: `${Math.ceil(diffHours / 24)} Hari Lagi`, cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' };
}

export default function DashboardMahasiswa({ data }) {
  const shareWhatsApp = (tugas) => {
    const pesan = `*INFO TUGAS 3KA17*\nMata Kuliah: ${tugas.mata_kuliah}\nTugas: ${tugas.judul_tugas}\nDeadline: ${formatWIB(tugas.deadline)}\nCek detail di CLASS HUB 3KA17!`;
    window.open(`https://wa.me/?text=${encodeURIComponent(pesan)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      {/* 1. Pengumuman Terbaru */}
      <section>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <Megaphone className="w-5 h-5 text-indigo-600" />
          Pengumuman Kelas
        </h2>
        {data.pengumuman.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Belum ada pengumuman kelas.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {data.pengumuman.map((p) => (
              <div key={p.id} className="p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/60">
                <div className="flex items-center justify-between text-xs text-indigo-600 dark:text-indigo-400 mb-1">
                  <span>Oleh: {p.pembuat || 'Pengurus'}</span>
                  <span>{formatWIB(p.tanggal_dibuat)}</span>
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white">{p.judul}</h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{p.isi_pengumuman}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Tugas Kuliah (Urut Deadline Terdekat) */}
      <section>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-indigo-600" />
          Daftar Tugas (Urut Deadline Terdekat)
        </h2>
        {data.tugas.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Belum ada daftar tugas kuliah.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {data.tugas.map((t) => {
              const badge = getBadgeDeadline(t.deadline, t.status);
              return (
                <div
                  key={t.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{t.mata_kuliah}</span>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${badge.cls}`}>{badge.label}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{t.judul_tugas}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.deskripsi}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Deadline: {formatWIB(t.deadline)}</span>
                    <button
                      onClick={() => shareWhatsApp(t)}
                      className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share WA
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Jadwal Perkuliahan 3KA17 */}
      <section>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <Calendar className="w-5 h-5 text-indigo-600" />
          Jadwal Perkuliahan Kelas 3KA17
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Hari</th>
                <th className="px-4 py-3">Jam</th>
                <th className="px-4 py-3">Mata Kuliah</th>
                <th className="px-4 py-3">Dosen</th>
                <th className="px-4 py-3">Ruang</th>
                <th className="px-4 py-3">Ket.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.jadwal.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500 dark:text-slate-400">
                    Belum ada jadwal perkuliahan.
                  </td>
                </tr>
              ) : (
                data.jadwal.map((j) => (
                  <tr key={j.id} className="text-slate-800 dark:text-slate-200">
                    <td className="px-4 py-3 font-semibold">{j.hari}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {j.jam_mulai?.slice(0, 5)} - {j.jam_selesai?.slice(0, 5)}
                    </td>
                    <td className="px-4 py-3 font-medium">{j.mata_kuliah}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{j.dosen || 'Tim Asisten / TBD'}</td>
                    <td className="px-4 py-3 font-mono text-xs">{j.ruangan || '-'}</td>
                    <td className="px-4 py-3">
                      {j.keterangan && (
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {j.keterangan}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Repositori Materi Kuliah (Google Drive) */}
      <section>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <FolderOpen className="w-5 h-5 text-indigo-600" />
          Repositori Materi Kuliah (Google Drive)
        </h2>
        {data.materi.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Belum ada tautan materi yang diunggah.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.materi.map((m) => (
              <a
                key={m.id}
                href={m.gdrive_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 transition flex items-start justify-between gap-3"
              >
                <div>
                  <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">{m.mata_kuliah}</span>
                  <h3 className="font-semibold text-slate-900 dark:text-white mt-0.5">{m.judul_materi}</h3>
                  <p className="text-xs text-slate-400 mt-1">{formatWIB(m.diunggah_pada)}</p>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
              </a>
            ))}
          </div>
        )}
      </section>

      {/* 5. Direktori Anggota Kelas & Status Mahasiswa */}
      <section>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <Users className="w-5 h-5 text-indigo-600" />
          Direktori Warga Kelas & Status Mahasiswa
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">NPM</th>
                <th className="px-4 py-3">Nama Lengkap</th>
                <th className="px-4 py-3">Peran</th>
                <th className="px-4 py-3">Status Mahasiswa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.mahasiswa.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500 dark:text-slate-400">
                    Belum ada data mahasiswa.
                  </td>
                </tr>
              ) : (
                data.mahasiswa.map((mhs) => (
                  <tr key={mhs.id} className="text-slate-800 dark:text-slate-200">
                    <td className="px-4 py-3 font-mono">{mhs.npm}</td>
                    <td className="px-4 py-3 font-medium">{mhs.nama_lengkap}</td>
                    <td className="px-4 py-3 capitalize">{mhs.peran}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          mhs.status_mahasiswa === 'Aktif'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : mhs.status_mahasiswa === 'Cuti'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {mhs.status_mahasiswa}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
