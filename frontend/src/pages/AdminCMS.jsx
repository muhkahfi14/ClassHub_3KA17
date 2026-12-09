import { useCallback, useEffect, useRef, useState } from 'react';
import { UploadCloud, PlusCircle, Trash2, History, UserCheck, Megaphone, CheckCircle2, FolderOpen } from 'lucide-react';
import { API_BASE_URL, parseJsonResponse } from '../config/api';

export default function AdminCMS({ token, data, onRefresh }) {
  const [logs, setLogs] = useState([]);
  const [notif, setNotif] = useState(null);
  const fileInputRef = useRef(null);

  // Form Tugas
  const [mkTugas, setMkTugas] = useState(() => (data.mataKuliah[0]?.id ? String(data.mataKuliah[0].id) : ''));
  const [judulTugas, setJudulTugas] = useState('');
  const [deskripsiTugas, setDeskripsiTugas] = useState('');
  const [deadlineTugas, setDeadlineTugas] = useState('');

  // Form Pengumuman
  const [judulInfo, setJudulInfo] = useState('');
  const [isiInfo, setIsiInfo] = useState('');

  // Form Upload Materi Google Drive
  const [mkMateri, setMkMateri] = useState(() => (data.mataKuliah[0]?.id ? String(data.mataKuliah[0].id) : ''));
  const [modeMateri, setModeMateri] = useState('file');
  const [judulMateri, setJudulMateri] = useState('');
  const [fileMateri, setFileMateri] = useState(null);
  const [linkManual, setLinkManual] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (data.mataKuliah.length > 0) {
      const firstId = String(data.mataKuliah[0].id);
      if (!mkTugas || !data.mataKuliah.some((mk) => String(mk.id) === String(mkTugas))) {
        setMkTugas(firstId);
      }
      if (!mkMateri || !data.mataKuliah.some((mk) => String(mk.id) === String(mkMateri))) {
        setMkMateri(firstId);
      }
    }
  }, [data.mataKuliah, mkTugas, mkMateri]);

  const showNotif = (type, text) => setNotif({ type, text });

  const fetchLogs = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/logs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setLogs(await res.json());
      }
    } catch {
      // Abaikan kegagalan senyap saat refresh log
    }
  }, [token]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleTambahPengumuman = async (e) => {
    e.preventDefault();
    setNotif(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/pengumuman`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ judul: judulInfo, isi_pengumuman: isiInfo }),
      });
      const result = await parseJsonResponse(res);
      if (!res.ok) throw new Error(result.message || 'Gagal menyimpan pengumuman.');

      setJudulInfo('');
      setIsiInfo('');
      showNotif('success', 'Pengumuman berhasil dipublikasikan!');
      onRefresh();
      fetchLogs();
    } catch (err) {
      showNotif('error', err.message);
    }
  };

  const handleHapusPengumuman = async (id, judul) => {
    if (!window.confirm(`Yakin ingin menghapus pengumuman "${judul}"?`)) return;
    setNotif(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/pengumuman/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await parseJsonResponse(res);
      if (!res.ok) throw new Error(result.message || 'Gagal menghapus pengumuman.');

      showNotif('success', 'Pengumuman berhasil dihapus.');
      onRefresh();
      fetchLogs();
    } catch (err) {
      showNotif('error', err.message);
    }
  };

  const handleTambahTugas = async (e) => {
    e.preventDefault();
    setNotif(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/tugas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          mata_kuliah_id: Number(mkTugas),
          judul_tugas: judulTugas,
          deskripsi: deskripsiTugas,
          deadline: deadlineTugas,
        }),
      });
      const result = await parseJsonResponse(res);
      if (!res.ok) throw new Error(result.message || 'Gagal menyimpan tugas.');

      setJudulTugas('');
      setDeskripsiTugas('');
      setDeadlineTugas('');
      showNotif('success', 'Tugas baru berhasil disimpan!');
      onRefresh();
      fetchLogs();
    } catch (err) {
      showNotif('error', err.message);
    }
  };

  const handleToggleStatusTugas = async (tugas) => {
    const statusBaru = tugas.status === 'Selesai' ? 'Aktif' : 'Selesai';
    setNotif(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/tugas/${tugas.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: statusBaru }),
      });
      const result = await parseJsonResponse(res);
      if (!res.ok) throw new Error(result.message || 'Gagal mengubah status tugas.');

      showNotif('success', `Status tugas diubah menjadi ${statusBaru}.`);
      onRefresh();
      fetchLogs();
    } catch (err) {
      showNotif('error', err.message);
    }
  };

  const handleHapusTugas = async (id, judul) => {
    if (!window.confirm(`Yakin ingin menghapus tugas "${judul}"?`)) return;
    setNotif(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/tugas/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await parseJsonResponse(res);
      if (!res.ok) throw new Error(result.message || 'Gagal menghapus tugas.');

      showNotif('success', 'Tugas berhasil dihapus.');
      onRefresh();
      fetchLogs();
    } catch (err) {
      showNotif('error', err.message);
    }
  };

  const handleUbahStatus = async (id, statusBaru) => {
    setNotif(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/mahasiswa/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status_mahasiswa: statusBaru }),
      });
      const result = await parseJsonResponse(res);
      if (!res.ok) throw new Error(result.message || 'Gagal memperbarui status mahasiswa.');

      showNotif('success', 'Status mahasiswa diperbarui.');
      onRefresh();
      fetchLogs();
    } catch (err) {
      showNotif('error', err.message);
    }
  };

  const handleUploadMateri = async (e) => {
    e.preventDefault();
    setNotif(null);

    if (modeMateri === 'file' && !fileMateri) {
      showNotif('error', 'Pilih file yang ingin diunggah ke Google Drive terlebih dahulu.');
      return;
    }
    if (modeMateri === 'link' && !linkManual.trim()) {
      showNotif('error', 'Masukkan tautan Google Drive terlebih dahulu.');
      return;
    }

    setUploading(true);

    const formData = new FormData();
    formData.append('mata_kuliah_id', mkMateri);
    formData.append('judul_materi', judulMateri);
    if (modeMateri === 'file' && fileMateri) {
      formData.append('file_materi', fileMateri);
    } else if (modeMateri === 'link' && linkManual.trim()) {
      formData.append('gdrive_url_manual', linkManual.trim());
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/materi/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const result = await parseJsonResponse(res);
      if (!res.ok) {
        const detail = result.error ? ` (${result.error})` : '';
        throw new Error(`${result.message || 'Gagal mengunggah materi.'}${detail}`);
      }

      setJudulMateri('');
      setFileMateri(null);
      setLinkManual('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      showNotif('success', 'Materi berhasil diunggah & terhubung ke Google Drive!');
      onRefresh();
      fetchLogs();
    } catch (err) {
      showNotif('error', err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleHapusMateri = async (id, judul) => {
    if (!window.confirm(`Yakin ingin menghapus materi "${judul}"?`)) return;
    setNotif(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/cms/materi/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await parseJsonResponse(res);
      if (!res.ok) throw new Error(result.message || 'Gagal menghapus materi.');

      showNotif('success', 'Materi berhasil dihapus.');
      onRefresh();
      fetchLogs();
    } catch (err) {
      showNotif('error', err.message);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      {notif && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-medium ${
            notif.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {notif.text}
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
            required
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
          <button
            type="submit"
            disabled={!mkTugas}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:opacity-50"
          >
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
            required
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
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium">
            <button
              type="button"
              onClick={() => setModeMateri('file')}
              className={`py-1.5 rounded-lg transition ${
                modeMateri === 'file'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Upload File
            </button>
            <button
              type="button"
              onClick={() => {
                setModeMateri('link');
                setFileMateri(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className={`py-1.5 rounded-lg transition ${
                modeMateri === 'link'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Tautan Manual
            </button>
          </div>

          {modeMateri === 'file' ? (
            <div className="p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Upload File Langsung ke Folder GDrive (maks. 20 MB):
              </label>
              <input
                ref={fileInputRef}
                type="file"
                onChange={(e) => setFileMateri(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-700 dark:text-slate-300"
              />
              {fileMateri && (
                <button
                  type="button"
                  onClick={() => {
                    setFileMateri(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="text-xs text-rose-600 dark:text-rose-400 hover:underline"
                >
                  Hapus file terpilih
                </button>
              )}
            </div>
          ) : (
            <input
              type="text"
              placeholder="Tempel tautan Google Drive/Docs (mis. https://drive.google.com/...)"
              value={linkManual}
              onChange={(e) => setLinkManual(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
            />
          )}
          <button
            type="submit"
            disabled={uploading || !mkMateri}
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

      {/* Daftar Pengumuman & Materi */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <Megaphone className="w-5 h-5 text-indigo-600" />
            Kelola Pengumuman
          </h3>
          <div className="space-y-3">
            {data.pengumuman.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada pengumuman.</p>
            ) : (
              data.pengumuman.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{p.judul}</p>
                    <p className="text-xs text-slate-500 truncate">{p.isi_pengumuman}</p>
                  </div>
                  <button
                    onClick={() => handleHapusPengumuman(p.id, p.judul)}
                    title="Hapus pengumuman"
                    className="p-2 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950 rounded-lg shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <FolderOpen className="w-5 h-5 text-indigo-600" />
            Kelola Materi Kuliah
          </h3>
          <div className="space-y-3">
            {data.materi.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada materi diunggah.</p>
            ) : (
              data.materi.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{m.judul_materi}</p>
                    <p className="text-xs text-slate-500 truncate">{m.mata_kuliah}</p>
                  </div>
                  <button
                    onClick={() => handleHapusMateri(m.id, m.judul_materi)}
                    title="Hapus materi"
                    className="p-2 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950 rounded-lg shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Daftar Tugas & Log Aktivitas Admin */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4">Kelola Daftar Tugas</h3>
          <div className="space-y-3">
            {data.tugas.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada tugas.</p>
            ) : (
              data.tugas.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.judul_tugas}</p>
                    <p className="text-xs text-slate-500">
                      {t.mata_kuliah} • Status: {t.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleToggleStatusTugas(t)}
                      title={t.status === 'Selesai' ? 'Tandai Aktif' : 'Tandai Selesai'}
                      className={`p-2 rounded-lg ${
                        t.status === 'Selesai'
                          ? 'text-emerald-600 bg-emerald-100 dark:bg-emerald-950'
                          : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleHapusTugas(t.id, t.judul_tugas)}
                      title="Hapus tugas"
                      className="p-2 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-indigo-600" />
            Log Aktivitas Admin
          </h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto text-xs">
            {logs.length === 0 ? (
              <p className="text-slate-500">Belum ada log aktivitas.</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">{log.nama_lengkap}:</span> {log.aksi}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
