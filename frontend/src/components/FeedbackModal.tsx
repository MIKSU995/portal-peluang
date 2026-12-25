'use client';

import React, { useState } from 'react';
import {
  X,
  MessageSquarePlus,
  MessageCircle,
  Mail,
  Instagram,
  Send,
} from 'lucide-react';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CONTACT = {
  whatsappDisplay: '085283905537',
  whatsappUrl: 'https://wa.me/6285283905537',
  instagramHandle: 'fahmixs_12',
  instagramUrl: 'https://instagram.com/fahmixs_12',
  email: 'fahmihartanto6@gmail.com',
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Tampilan / UI');
  const [message, setMessage] = useState('');

  if (!isOpen) return null;

  const buildFormattedBody = () => {
    const sender = name.trim() || 'Pengguna KesempatanKita';
    return [
      `Halo Admin KesempatanKita,`,
      ``,
      `Nama: ${sender}`,
      `Kategori: ${category}`,
      `Masukan / Saran:`,
      message.trim() || '(Belum diisi)',
    ].join('\n');
  };

  const handleSendWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const text = encodeURIComponent(buildFormattedBody());
    window.open(`${CONTACT.whatsappUrl}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleSendEmail = () => {
    const subject = encodeURIComponent(`[Masukan KesempatanKita] ${category}`);
    const body = encodeURIComponent(buildFormattedBody());
    window.location.href = `mailto:${CONTACT.email}?subject=${subject}&body=${body}`;
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in-up"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md card-3d border border-white/[0.1] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden text-zinc-100"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/[0.08] bg-[#161922]/60 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-400">
              <MessageSquarePlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-100">Masukan &amp; Saran</h3>
              <p className="text-[11px] text-zinc-400">
                Bantu kami tingkatkan KesempatanKita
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

        {/* Form */}
        <form onSubmit={handleSendWhatsApp} className="p-4 sm:p-5 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Nama / Jenjang (Opsional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi (Kuliah)"
                className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              >
                <option value="Tampilan / UI">Tampilan / UI</option>
                <option value="Kenyamanan di HP">Kenyamanan di HP</option>
                <option value="Usul Peluang Baru">Usul Peluang Baru</option>
                <option value="Laporan Bug / Error">Laporan Bug / Error</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
              Masukan atau Saran Anda
            </label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis saran, kendala saat membuka web, atau usulan fitur..."
              className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.1] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs inline-flex items-center justify-center gap-1.5 btn-3d"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim via WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleSendEmail}
              className="py-2.5 px-4 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-zinc-200 font-medium text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <span>Via Email</span>
            </button>
          </div>
        </form>

        {/* Narahubung Langsung */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-white/[0.07] bg-[#0C0D12]/60 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Narahubung Langsung
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-zinc-300">
            <a
              href={CONTACT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-emerald-400 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>{CONTACT.whatsappDisplay}</span>
            </a>
            <a
              href={CONTACT.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-amber-300 transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 text-amber-400" />
              <span>@{CONTACT.instagramHandle}</span>
            </a>
            <a
              href={`mailto:${CONTACT.email}`}
              className="inline-flex items-center gap-1.5 hover:text-amber-300 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-zinc-400" />
              <span>{CONTACT.email}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
