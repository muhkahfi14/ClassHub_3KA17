import { useEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import DashboardMahasiswa from './pages/DashboardMahasiswa';
import AdminCMS from './pages/AdminCMS';

function MainApp() {
  const [token, setToken] = useState(() => localStorage.getItem('classhub_token'));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('classhub_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [data, setData] = useState({
    jadwal: [],
    tugas: [],
    pengumuman: [],
    materi: [],
    mahasiswa: [],
    mataKuliah: [],
  });

  const loadDashboard = async (activeToken) => {
    const res = await fetch('http://localhost:5000/api/dashboard', {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    if (res.ok) {
      setData(await res.json());
    } else {
      handleLogout();
    }
  };

  useEffect(() => {
    if (token) loadDashboard(token);
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('classhub_token');
    localStorage.removeItem('classhub_user');
    setToken(null);
    setUser(null);
  };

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
      {activeTab === 'cms' && user.peran === 'admin' ? (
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