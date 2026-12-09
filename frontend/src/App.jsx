import { useCallback, useEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import DashboardMahasiswa from './pages/DashboardMahasiswa';
import AdminCMS from './pages/AdminCMS';
import { API_BASE_URL, parseJsonResponse } from './config/api';

function readSavedUser() {
  try {
    const saved = localStorage.getItem('classhub_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem('classhub_user');
    return null;
  }
}

function MainApp() {
  const [token, setToken] = useState(() => localStorage.getItem('classhub_token'));
  const [user, setUser] = useState(readSavedUser);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [data, setData] = useState({
    jadwal: [],
    tugas: [],
    pengumuman: [],
    materi: [],
    mahasiswa: [],
    mataKuliah: [],
  });

  const handleLogout = useCallback(() => {
    localStorage.removeItem('classhub_token');
    localStorage.removeItem('classhub_user');
    setToken(null);
    setUser(null);
    setActiveTab('dashboard');
    setDashboardError('');
  }, []);

  const loadDashboard = useCallback(
    async (activeToken) => {
      setLoading(true);
      setDashboardError('');
      try {
        const res = await fetch(`${API_BASE_URL}/api/dashboard`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        const payload = await parseJsonResponse(res);

        if (res.status === 401 || res.status === 403) {
          handleLogout();
          return;
        }
        if (!res.ok) {
          const detail = payload.error ? ` (${payload.error})` : '';
          throw new Error(`${payload.message || 'Gagal memuat data dashboard.'}${detail}`);
        }

        if (payload.user) {
          setUser(payload.user);
          localStorage.setItem('classhub_user', JSON.stringify(payload.user));
        }
        setData({
          jadwal: payload.jadwal || [],
          tugas: payload.tugas || [],
          pengumuman: payload.pengumuman || [],
          materi: payload.materi || [],
          mahasiswa: payload.mahasiswa || [],
          mataKuliah: payload.mataKuliah || [],
        });
      } catch (err) {
        setDashboardError(
          err.message === 'Failed to fetch'
            ? 'Tidak dapat terhubung ke server backend. Pastikan server sedang berjalan.'
            : err.message
        );
      } finally {
        setLoading(false);
      }
    },
    [handleLogout]
  );

  useEffect(() => {
    if (token) loadDashboard(token);
  }, [token, loadDashboard]);

  if (!token || !user) {
    return (
      <LoginPage
        onLoginSuccess={(loggedUser, loggedToken) => {
          setUser(loggedUser);
          setToken(loggedToken);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar user={user} activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} />

      {dashboardError && (
        <div className="max-w-6xl mx-auto px-4 pt-6">
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm flex items-center justify-between gap-4">
            <span>{dashboardError}</span>
            <button
              onClick={() => loadDashboard(token)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      {loading && data.jadwal.length === 0 && !dashboardError ? (
        <div className="max-w-6xl mx-auto px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Memuat data CLASS HUB 3KA17...
        </div>
      ) : activeTab === 'cms' && user.peran === 'admin' ? (
        <AdminCMS token={token} data={data} onRefresh={() => loadDashboard(token)} />
      ) : (
        <DashboardMahasiswa data={data} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}
