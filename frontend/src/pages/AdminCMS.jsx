import { useEffect, useState } from 'react';
import { UploadCloud, PlusCircle, Trash2, History, UserCheck, Megaphone } from 'lucide-react';

export default function AdminCMS({ token, data, onRefresh }) {
  const [logs, setLogs] = useState([]);
  const [notif, setNotif] = useState('');

  // Form Tugas
  const [mkTugas, setMkTugas] = useState(data.mataKuliah[0]?.id || 1);
  const [judulTugas, setJudulTugas] = useState('');
  const [deskripsiTugas, setDeskripsiTugas] = useState('');
  const [deadlineTugas, setDeadlineTugas] = useState('');

  // Form Pengumuman
  const [judulInfo, setJudulInfo] = useState('');
  const [isiInfo, setIsiInfo] = useState('');

  // Form Upload Materi Google Drive
  const [mkMateri, setMkMateri] = useState(data.mataKuliah[0]?.id || 1);
  const [judulMateri, setJudulMateri] = useState('');
  const [fileMateri, setFileMateri] = useState(null);
  const [linkManual, setLinkManual] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchLogs = async () => {
    const res = await fetch('http://localhost:5000/api/cms/logs', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setLogs(await res.json());
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleTambahPengumuman = async (e) => {
    e.preventDefault();
    const res = await fetch('http://localhost:5000/api/cms/pengumuman', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ judul: judulInfo, isi_pengumuman: isiInfo }),
    });
    if (res.ok) {
      setJudulInfo('');
      setIsiInfo('');
      setNotif('Pengumuman berhasil dipublikasikan!');
      onRefresh();
      fetchLogs();
    }
  };

  const handleTambahTugas = async (e) => {
    e.preventDefault();
    const res = await fetch('http://localhost:5000/api/cms/tugas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        mata_kuliah_id: mkTugas,
        judul_tugas: judulTugas,
        deskripsi: deskripsiTugas,
        deadline: deadlineTugas,
      }),
    });
    if (res.ok) {
      setJudulTugas('');
      setDeskripsiTugas('');
      setDeadlineTugas('');
      setNotif('Tugas baru berhasil disimpan!');
      onRefresh();
      fetchLogs();
    }
  };

  const handleHapusTugas = async (id, judul) => {
    if (!window.confirm(`Yakin ingin menghapus tugas "${judul}"?`)) return;
    const res = await fetch(`http://localhost:5000/api/cms/tugas/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setNotif('Tugas berhasil dihapus.');
      onRefresh();
      fetchLogs();
    }
  };

  const handleUbahStatus = async (id, statusBaru) => {
    const res = await fetch(`http://localhost:5000/api/cms/mahasiswa/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status_mahasiswa: statusBaru }),
    });
    if (res.ok) {
      setNotif('Status mahasiswa diperbarui.');
      onRefresh();
      fetchLogs();
    }
  };

  const handleUploadMateri = async (e) => {
    e.preventDefault();
    setUploading(true);
    const formData = new FormData();
    formData.append('mata_kuliah_id', mkMateri);
    formData.append('judul_materi', judulMateri);
    if (fileMateri) formData.append('file_materi', fileMateri);
    if (linkManual) formData.append('gdrive_url_manual', linkManual);

    try {
      const res = await fetch('http://localhost:5000/api/cms/materi/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message);

      setJudulMateri('');
      setFileMateri(null);
      setLinkManual('');
      setNotif('Materi berhasil diunggah & terhubung ke Google Drive!');
      onRefresh();
      fetchLogs();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      {notif && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          {notif}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Form Tambah Pengumuman */}
        <form
          onSubmit={handleTambahPengumuman}
          className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-indigo-600" />
            Buat Pengumuman
          </h3>
          <input
            type="text"
            required
            placeholder="Judul Pengumuman"
            value={judulInfo}
            onChange={(e) => setJudulInfo(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          />
          <textarea
            required
            rows={4}
            placeholder="Isi pengumuman untuk kelas 3KA17..."
            value={isiInfo}
            onChange={(e) => setIsiInfo(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm">
            Terbitkan Pengumuman
          </button>
        </form>

        {/* Form Tambah Tugas */}
        <form
          onSubmit={handleTambahTugas}
          className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-indigo-600" />
            Tambah Tugas Kuliah
          </h3>
          <select
            value={mkTugas}
            onChange={(e) => setMkTugas(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          >
            {data.mataKuliah.map((mk) => (
              <option key={mk.id} value={mk.id}>{mk.nama}</option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Judul Tugas"
            value={judulTugas}
            onChange={(e) => setJudulTugas(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          />
          <textarea
            placeholder="Deskripsi / Ketentuan Pengumpulan"
            value={deskripsiTugas}
            onChange={(e) => setDeskripsiTugas(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          />
          <input
            type="datetime-local"
            required
            value={deadlineTugas}
            onChange={(e) => setDeadlineTugas(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm">
            Simpan Tugas
          </button>
        </form>

        {/* Form Upload Materi ke Google Drive */}
        <form
          onSubmit={handleUploadMateri}
          className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-indigo-600" />
            Upload Materi Google Drive
          </h3>
          <select
            value={mkMateri}
            onChange={(e) => setMkMateri(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          >
            {data.mataKuliah.map((mk) => (
              <option key={mk.id} value={mk.id}>{mk.nama}</option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Judul Materi (mis. Modul Python)"
            value={judulMateri}
            onChange={(e) => setJudulMateri(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          />
          <div className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Upload File Langsung ke Folder GDrive:
            </label>
            <input
              type="file"
              onChange={(e) => setFileMateri(e.target.files[0])}
              className="text-xs text-slate-700 dark:text-slate-300"
            />
          </div>
          <input
            type="url"
            placeholder="Atau tempel tautan Google Drive manual"
            value={linkManual}
            onChange={(e) => setLinkManual(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
          />
          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm disabled:opacity-50"
          >
            {uploading ? 'Mengunggah ke GDrive...' : 'Publikasikan Materi'}
          </button>
        </form>
      </div>

      {/* Kelola Status Mahasiswa */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <UserCheck className="w-5 h-5 text-indigo-600" />
          Kelola Status Keaktifan Mahasiswa
        </h3>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {data.mahasiswa.map((mhs) => (
            <div key={mhs.id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-slate-900 dark:text-white text-sm">{mhs.nama_lengkap}</p>
                <p className="text-xs text-slate-500 font-mono">{mhs.npm}</p>
              </div>
              <select
                value={mhs.status_mahasiswa}
                onChange={(e) => handleUbahStatus(mhs.id, e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium"
              >
                <option value="Aktif">Aktif</option>
                <option value="Cuti">Cuti</option>
                <option value="Non-Aktif">Non-Aktif</option>
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Daftar Tugas & Log Aktivitas Admin */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4">Kelola Daftar Tugas</h3>
          <div className="space-y-3">
            {data.tugas.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.judul_tugas}</p>
                  <p className="text-xs text-slate-500">{t.mata_kuliah}</p>
                </div>
                <button
                  onClick={() => handleHapusTugas(t.id, t.judul_tugas)}
                  className="p-2 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-indigo-600" />
            Log Aktivitas Admin (FR-50)
          </h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto text-xs">
            {logs.map((log) => (
              <div key={log.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">{log.nama_lengkap}:</span> {log.aksi}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}