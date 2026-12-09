import { useState } from 'react';
import { Lock, User, Moon, Sun, AlertCircle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { API_BASE_URL, parseJsonResponse } from '../config/api';

export default function LoginPage({ onLoginSuccess }) {
  const { darkMode, toggleDarkMode } = useTheme();
  const [npm, setNpm] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ npm: npm.trim(), password }),
      });
      const data = await parseJsonResponse(res);

      if (!res.ok) {
        const detail = data.error ? ` (${data.error})` : '';
        throw new Error(`${data.message || 'Gagal login'}${detail}`);
      }
      localStorage.setItem('classhub_token', data.token);
      localStorage.setItem('classhub_user', JSON.stringify(data.user));
      onLoginSuccess(data.user, data.token);
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Tidak dapat terhubung ke server. Pastikan backend berjalan di port 5000.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 transition-colors">
      <button
        type="button"
        onClick={toggleDarkMode}
        aria-label="Ganti tema gelap atau terang"
        className="fixed top-4 right-4 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 shadow-sm"
      >
        {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
      </button>

      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-lg">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center mx-auto mb-3">
            3K
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Masuk CLASS HUB 3KA17</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Gunakan NPM (8 digit) atau username terdaftar untuk mengakses portal kelas
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              NPM atau Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                maxLength={50}
                required
                value={npm}
                onChange={(e) => setNpm(e.target.value)}
                placeholder="Contoh: 10124898 atau admin"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition disabled:opacity-50"
          >
            {loading ? 'Memverifikasi...' : 'Masuk Sekarang'}
          </button>
        </form>

        {/* Tombol Isi Cepat untuk Demo Pengujian */}
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-center text-slate-500 dark:text-slate-400 mb-2.5">Isi Cepat Akun Demo:</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setNpm('10124898');
                setPassword('3ka17jaya');
              }}
              className="py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Mahasiswa (10124898)
            </button>
            <button
              type="button"
              onClick={() => {
                setNpm('10124672');
                setPassword('3ka17jaya');
              }}
              className="py-2 px-3 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/60"
            >
              Pengurus CMS (10124672)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
