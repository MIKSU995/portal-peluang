'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  User as UserIcon,
  Building2,
  GraduationCap,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Lock,
  Save,
  Camera,
  Trash2,
} from 'lucide-react';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { AuthModal } from '@/components/AuthModal';
import { Tilt3D } from '@/components/Tilt3D';
import { useAuth } from '@/context/AuthContext';
import { usePortalData } from '@/lib/usePortalData';
import {
  API_BASE_URL,
  OpportunityItem,
  mapBackendOpportunity,
} from '@/lib/opportunities';

function compressImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal memproses gambar'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Format gambar tidak didukung'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file foto'));
    reader.readAsDataURL(file);
  });
}

export default function ProfilPage() {
  const { user, token, updateUser, isAuthModalOpen, openAuthModal, closeAuthModal } =
    useAuth();
  const { majors, bookmarkedList, applications, opportunities } = usePortalData();

  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [majorId, setMajorId] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [recommended, setRecommended] = useState<OpportunityItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setUniversity(user.university || '');
      setMajorId(user.majorId || '');
      setAvatarUrl(user.avatarUrl || null);
    }
  }, [user]);

  useEffect(() => {
    let isMounted = true;
    async function loadRecommended() {
      try {
        const query = majorId ? `?majorId=${encodeURIComponent(majorId)}` : '';
        const res = await fetch(`${API_BASE_URL}/api/v1/opportunities/recommended${query}`);
        if (res.ok) {
          const json = await res.json();
          if (isMounted && Array.isArray(json.data) && json.data.length > 0) {
            setRecommended(json.data.map(mapBackendOpportunity));
            return;
          }
        }
      } catch {}
      if (isMounted) {
        setRecommended(opportunities.slice(0, 4));
      }
    }
    loadRecommended();
    return () => {
      isMounted = false;
    };
  }, [majorId, opportunities]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Harap pilih file gambar (JPG, PNG, atau WebP).' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'Ukuran file foto maksimal 5 MB.' });
      return;
    }

    try {
      const compressed = await compressImageToDataUrl(file, 256);
      setAvatarUrl(compressed);
      setFeedback({
        type: 'ok',
        text: 'Foto siap digunakan! Klik "Simpan Profil" untuk menyimpan perubahan.',
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal memproses foto.' });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      openAuthModal();
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          university: university.trim(),
          majorId: majorId || null,
          avatarUrl,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Gagal memperbarui profil');
      }

      if (json.data) {
        updateUser(json.data);
      }
      setFeedback({
        type: 'ok',
        text: 'Profil dan foto mahasiswa berhasil disimpan!',
      });
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err.message || 'Terjadi kesalahan saat menyimpan profil.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkspaceShell
      bookmarkCount={bookmarkedList.length}
      trackerCount={Object.keys(applications).length}
      pageTitle="Profil Mahasiswa"
      pageSubtitle="Atur foto, universitas, dan jurusan untuk rekomendasi peluang yang lebih relevan"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {!user ? (
          <div className="card-3d border border-white/[0.09] rounded-2xl p-10 text-center max-w-lg mx-auto">
            <div className="w-11 h-11 rounded-xl bg-[#161922] border border-white/[0.08] text-amber-400 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-zinc-100">
              Masuk untuk Mengatur Profil Mahasiswa
            </h2>
            <p className="text-xs text-zinc-400 mt-1.5 mb-5 leading-relaxed">
              Simpan foto, nama, asal universitas, dan jurusan Anda agar rekomendasi magang, beasiswa, dan kompetisi lebih akurat.
            </p>
            <button
              type="button"
              onClick={openAuthModal}
              className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs btn-3d"
            >
              Masuk / Daftar Sekarang
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Form Profil & Foto */}
            <div className="lg:col-span-6">
              <form
                onSubmit={handleSaveProfile}
                className="card-3d border border-white/[0.09] rounded-2xl p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="relative w-14 h-14 rounded-xl bg-amber-400 text-zinc-950 font-bold text-xl flex items-center justify-center pill-3d overflow-hidden flex-shrink-0 group"
                      title="Ubah Foto Profil"
                    >
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={name || 'Foto Profil'}
                          className="w-full h-full object-cover"
                        />
                      ) : name ? (
                        name[0].toUpperCase()
                      ) : (
                        'M'
                      )}
                      <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Camera className="w-4 h-4 text-white" />
                      </span>
                    </button>

                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-zinc-100 truncate">
                        {name || user.name}
                      </h2>
                      <p className="text-xs text-zinc-400 truncate">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 pill-3d"
                    >
                      <Camera className="w-3.5 h-3.5 text-amber-400" />
                      <span>{avatarUrl ? 'Ganti Foto' : 'Unggah Foto'}</span>
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarUrl(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-1.5 rounded-lg bg-[#161922] hover:bg-red-500/10 border border-white/[0.08] text-zinc-400 hover:text-red-400 transition-colors"
                        title="Hapus Foto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {feedback && (
                  <div
                    className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                      feedback.type === 'ok'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-red-500/10 border-red-500/30 text-red-300'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    <span>{feedback.text}</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Nama Lengkap
                    </label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nama lengkap mahasiswa"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] surface-3d-recessed text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Universitas / Perguruan Tinggi
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        type="text"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        placeholder="Contoh: Universitas Esa Unggul"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] surface-3d-recessed text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Jurusan / Program Studi
                    </label>
                    <div className="relative">
                      <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <select
                        value={majorId}
                        onChange={(e) => setMajorId(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] surface-3d-recessed text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-amber-400"
                      >
                        <option value="">Semua Jurusan / Belum Dipilih</option>
                        {majors.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs sm:text-sm btn-3d inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Profil'}</span>
                </button>
              </form>
            </div>

            {/* Rekomendasi Personal */}
            <div className="lg:col-span-6 space-y-4">
              <div className="card-3d border border-white/[0.09] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      REKOMENDASI PERSONAL
                    </span>
                    <h3 className="text-sm font-bold text-zinc-100 mt-1">
                      Peluang Cocok untuk Jurusan Anda
                    </h3>
                  </div>
                  <Link
                    href="/peluang"
                    className="text-xs font-medium text-amber-400 hover:text-amber-300"
                  >
                    Semua
                  </Link>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {recommended.slice(0, 4).map((item) => (
                    <Tilt3D key={item.id} maxTilt={2}>
                      <Link
                        href={`/peluang/${item.slug}`}
                        className="py-3.5 px-2 -mx-2 rounded-xl hover:bg-white/[0.03] flex items-center justify-between gap-3 transition-colors group"
                      >
                        <div className="min-w-0">
                          <span className="font-mono-num text-[10px] uppercase text-amber-400 font-semibold">
                            {item.category}
                          </span>
                          <p className="text-xs font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors leading-snug mt-0.5">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            {item.organizer} • {item.deadline}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-400 flex-shrink-0" />
                      </Link>
                    </Tilt3D>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={closeAuthModal}
          onSuccess={closeAuthModal}
        />
      )}
    </WorkspaceShell>
  );
}
