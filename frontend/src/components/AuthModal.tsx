'use client';

import React, { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { X, Mail, Lock, User as UserIcon, Building2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialMode?: 'login' | 'register';
}

export function AuthModal({
  isOpen,
  onClose,
  onSuccess = () => {},
  initialMode = 'login',
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [educationLevel, setEducationLevel] = useState<'SMA' | 'SMK' | 'KULIAH'>('KULIAH');
  const [university, setUniversity] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  if (!isOpen) return null;

  const navigateAfterAuth = () => {
    const inWorkspace =
      pathname?.startsWith('/peluang') ||
      pathname?.startsWith('/lamaran') ||
      pathname?.startsWith('/pengingat') ||
      pathname?.startsWith('/tim') ||
      pathname?.startsWith('/profil');
    if (!inWorkspace) {
      router.push('/peluang');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/api/v1/auth/login' : '/api/v1/auth/register';
      const bodyData =
        mode === 'login'
          ? { email, password }
          : { email, password, name, educationLevel, university };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Terjadi kesalahan saat autentikasi');
      }

      if (data.data?.token && data.data?.user) {
        login(data.data.token, data.data.user);
        onSuccess();
        onClose();
        navigateAfterAuth();
      } else if (data.token && data.user) {
        login(data.token, data.user);
        onSuccess();
        onClose();
        navigateAfterAuth();
      } else {
        throw new Error('Response server tidak valid');
      }
    } catch (err: any) {
      setError(err.message || 'Gagal terhubung ke server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md card-3d border border-white/[0.1] rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8 animate-in zoom-in-95 duration-150 text-zinc-100"
      >
        {/* Tombol Tutup */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-blue-200/70 hover:text-white hover:bg-blue-900/40 rounded-xl transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Modal */}
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-white">
            {mode === 'login' ? 'Masuk ke KesempatanKita' : 'Daftar Akun Mahasiswa'}
          </h2>
          <p className="text-xs text-blue-200/70 mt-1.5">
            {mode === 'login'
              ? 'Akses peluang karir, simpan bookmark, dan pantau tenggat waktu'
              : 'Daftar gratis untuk mulai melacak magang, beasiswa, dan MBKM'}
          </p>
        </div>

        {/* Pesan Error */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800 text-red-300 text-xs font-medium text-center">
            {error}
          </div>
        )}

        {/* Form Auth */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-blue-100/90 mb-1">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300/60" />
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Budi Santoso"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blue-900/60 bg-[#0C1329] text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400/70 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-blue-100/90 mb-1">
                  Jenjang Pendidikan
                </label>
                <select
                  value={educationLevel}
                  onChange={(e) =>
                    setEducationLevel(e.target.value as 'SMA' | 'SMK' | 'KULIAH')
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blue-900/60 bg-[#0C1329] text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400/70 transition-all"
                >
                  <option value="SMA">SMA / MA</option>
                  <option value="SMK">SMK</option>
                  <option value="KULIAH">Kuliah / Mahasiswa</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-blue-100/90 mb-1">
                  Sekolah / Universitas
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300/60" />
                  <input
                    type="text"
                    placeholder="Contoh: Universitas Indonesia"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blue-900/60 bg-[#0C1329] text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400/70 transition-all"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-blue-100/90 mb-1">
              Alamat Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300/60" />
              <input
                type="email"
                required
                placeholder="nama@mahasiswa.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blue-900/60 bg-[#0C1329] text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400/70 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-blue-100/90 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300/60" />
              <input
                type="password"
                required
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blue-900/60 bg-[#0C1329] text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400/70 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all disabled:opacity-50"
          >
            {loading ? 'Memproses...' : mode === 'login' ? 'Masuk Sekarang' : 'Daftar Akun'}
          </button>
        </form>

        {/* Switch Mode */}
        <div className="mt-6 text-center text-xs text-blue-200/70">
          {mode === 'login' ? (
            <p>
              Belum punya akun?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className="font-bold text-amber-400 hover:text-amber-300 hover:underline"
              >
                Daftar sekarang
              </button>
            </p>
          ) : (
            <p>
              Sudah punya akun?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="font-bold text-amber-400 hover:text-amber-300 hover:underline"
              >
                Masuk di sini
              </button>
            </p>
          )}
        </div>

      </div>
    </div>
  );
}

export default AuthModal;
