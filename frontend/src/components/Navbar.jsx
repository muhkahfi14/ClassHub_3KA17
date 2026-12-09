import { Moon, Sun, LogOut, ShieldCheck, LayoutDashboard } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Navbar({ user, activeTab, setActiveTab, onLogout }) {
  const { darkMode, toggleDarkMode } = useTheme();

  const statusColor = {
    Aktif: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    Cuti: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    'Non-Aktif': 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  };
  const currentStatus = user.status_mahasiswa || 'Aktif';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center">
            3K
          </div>
          <div>
            <h1 className="font-bold text-slate-900 dark:text-white leading-tight">CLASS HUB 3KA17</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Sistem Informasi • Gunadarma</p>
          </div>
        </div>

        <nav className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
              activeTab === 'dashboard'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </button>

          {user.peran === 'admin' && (
            <button
              onClick={() => setActiveTab('cms')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                activeTab === 'cms'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin CMS
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {user.nama_lengkap} {user.npm ? `(${user.npm})` : ''}
            </span>
            <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${statusColor[currentStatus] || statusColor.Aktif}`}>
              Status: {currentStatus} • {user.peran === 'admin' ? 'Admin CMS' : 'Anggota'}
            </span>
          </div>

          <button
            onClick={toggleDarkMode}
            title="Ganti Tema Gelap/Terang"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onLogout}
            title="Keluar"
            className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
