'use client';

import React, { useState } from 'react';
import { X, PlusCircle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/lib/opportunities';
import type { EducationLevel } from '@/types';

interface UsulPeluangModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UsulPeluangModal: React.FC<UsulPeluangModalProps> = ({ isOpen, onClose }) => {
  const { token, openAuthModal } = useAuth();
  const [title, setTitle] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [category, setCategory] = useState<'MAGANG' | 'BEASISWA' | 'LOMBA' | 'MBKM'>('LOMBA');
  const [targetEducation, setTargetEducation] = useState<EducationLevel>('KULIAH');
  const [officialApplyUrl, setOfficialApplyUrl] = useState('');
  const [deadline, setDeadline] = useState('');
  const [location, setLocation] = useState('Nasional');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      onClose();
      openAuthModal();
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/opportunities/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          organizer: organizer.trim(),
          category,
          targetEducation,
          officialApplyUrl: officialApplyUrl.trim(),
          deadline,
          location: location.trim() || 'Nasional',
          description: description.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message || 'Gagal mengirim usulan peluang.');
      }

      setFeedback({
        type: 'ok',
        text: 'Terima kasih! Usulan peluang telah masuk antrean tinjauan Admin.',
      });
      setTitle('');
      setOrganizer('');
      setOfficialApplyUrl('');
      setDeadline('');
      setDescription('');
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err.message || 'Terjadi kesalahan saat mengirim usulan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in-up"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg card-3d border border-white/[0.1] rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-zinc-100"
      >
        <div className="p-4 sm:p-5 border-b border-white/[0.08] bg-[#161922]/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-400">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-100">Usul Peluang Resmi</h3>
              <p className="text-[11px] text-zinc-400">
                Akan disaring anti-fishy &amp; ditinjau Admin sebelum tayang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
          {feedback && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
              Nama Program / Peluang
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Lomba Karya Tulis Ilmiah Nasional 2027"
              className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Penyelenggara Resmi
              </label>
              <input
                type="text"
                required
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="Contoh: Universitas Indonesia / Kemendikdasmen"
                className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Batas Pendaftaran
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              >
                <option value="LOMBA">Kompetisi / Lomba</option>
                <option value="MAGANG">Magang</option>
                <option value="BEASISWA">Beasiswa</option>
                <option value="MBKM">MBKM</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Jenjang</label>
              <select
                value={targetEducation}
                onChange={(e) => setTargetEducation(e.target.value as EducationLevel)}
                className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              >
                <option value="KULIAH">Kuliah</option>
                <option value="SMA">SMA / MA</option>
                <option value="SMK">SMK</option>
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Lokasi</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Nasional / Jakarta"
                className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
              Link Pendaftaran Resmi (Wajib https://, bukan shortener)
            </label>
            <input
              type="url"
              required
              value={officialApplyUrl}
              onChange={(e) => setOfficialApplyUrl(e.target.value)}
              placeholder="https://kampus.ac.id/pendaftaran"
              className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
              Ringkasan &amp; Syarat Singkat
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan program dan syarat utamanya..."
              className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#161922] hover:bg-white/[0.06] text-xs font-medium text-zinc-300"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-semibold btn-3d disabled:opacity-50"
            >
              {submitting ? 'Mengirim...' : 'Kirim Usulan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
