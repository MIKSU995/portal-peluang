'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  MessageCircle,
  Mail,
  Send,
  Trophy,
  ArrowLeft,
  CheckCircle2,
  X,
  Lock,
  Search,
} from 'lucide-react';
import { OpportunityItem } from '@/lib/opportunities';
import { useAuth } from '@/context/AuthContext';
import { Tilt3D } from '@/components/Tilt3D';
const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

const ROLE_FILTER_CHIPS = [
  'Semua Role',
  'Frontend',
  'Backend',
  'UI/UX',
  'Data',
  'Bisnis',
  'Riset',
];

export interface TeamPostItem {
  id: string;
  opportunityId: string;
  opportunityTitle?: string;
  leaderName: string;
  leaderMajor: string;
  neededRoles: string[];
  description?: string;
  contactChannel: string;
  contactValue: string;
  createdAt: string;
}

interface TeamFinderPanelProps {
  opportunities: OpportunityItem[];
  initialOpportunityId?: string;
  onBackToAll?: () => void;
}

export const TeamFinderPanel: React.FC<TeamFinderPanelProps> = ({
  opportunities,
  initialOpportunityId = 'ALL',
  onBackToAll,
}) => {
  const { user, openAuthModal } = useAuth();
  const [posts, setPosts] = useState<TeamPostItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterOppId, setFilterOppId] = useState(initialOpportunityId);
  const [roleFilter, setRoleFilter] = useState('Semua Role');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Form states
  const competitionOpps = opportunities.filter(
    (o) =>
      o.category.toLowerCase() === 'kompetisi' ||
      o.category.toLowerCase() === 'lomba' ||
      o.category.toLowerCase() === 'mbkm'
  );
  const [opportunityId, setOpportunityId] = useState(
    initialOpportunityId !== 'ALL'
      ? initialOpportunityId
      : competitionOpps[0]?.id || opportunities[0]?.id || ''
  );
  const [leaderName, setLeaderName] = useState('');
  const [leaderMajor, setLeaderMajor] = useState('');
  const [rolesInput, setRolesInput] = useState('');
  const [description, setDescription] = useState('');
  const [contactChannel, setContactChannel] = useState<'whatsapp' | 'email' | 'telegram'>('whatsapp');
  const [contactValue, setContactValue] = useState('');

  const fetchPosts = async (oppId: string) => {
    if (!user?.id) {
      setPosts([]);
      setShowForm(false);
      return;
    }
    setLoading(true);
    try {
      const q = oppId && oppId !== 'ALL' ? `?opportunityId=${encodeURIComponent(oppId)}` : '';
      const res = await fetch(`${API_URL}/api/v1/teams${q}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setPosts(data);
      }
    } catch (err) {
      console.error('Gagal mengambil daftar tim:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.name && !leaderName) setLeaderName(user.name);
    if (user?.major?.name && !leaderMajor) setLeaderMajor(user.major.name);
  }, [user?.name, user?.major?.name]);

  useEffect(() => {
    if (!user?.id) {
      setPosts([]);
      setShowForm(false);
      setFeedback('');
      return;
    }
    fetchPosts(filterOppId);
  }, [filterOppId, user?.id]);

  const filteredPosts = posts.filter((post) => {
    if (roleFilter !== 'Semua Role') {
      const roleKey = roleFilter.toLowerCase();
      const matchesRole = post.neededRoles.some((r) => r.toLowerCase().includes(roleKey));
      if (!matchesRole) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const inTitle = (post.opportunityTitle || '').toLowerCase().includes(q);
      const inLeader = post.leaderName.toLowerCase().includes(q);
      const inMajor = post.leaderMajor.toLowerCase().includes(q);
      const inRoles = post.neededRoles.some((r) => r.toLowerCase().includes(q));
      const inDesc = (post.description || '').toLowerCase().includes(q);
      if (!inTitle && !inLeader && !inMajor && !inRoles && !inDesc) return false;
    }
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opportunityId || !leaderName.trim() || !rolesInput.trim() || !contactValue.trim()) {
      return;
    }

    setSubmitting(true);
    setFeedback('');
    try {
      const neededRoles = rolesInput
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean);

     const res = await fetch(`${API_URL}/api/v1/teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          opportunityId,
          leaderName: leaderName.trim(),
          leaderMajor: leaderMajor.trim() || 'Mahasiswa',
          neededRoles,
          description: description.trim(),
          contactChannel,
          contactValue: contactValue.trim(),
        }),
      });

      if (res.ok) {
        setLeaderName('');
        setLeaderMajor('');
        setRolesInput('');
        setDescription('');
        setContactValue('');
        setShowForm(false);
        setFeedback('Postingan pencarian tim berhasil diterbitkan!');
        fetchPosts(filterOppId);
      } else {
        const errData = await res.json().catch(() => ({}));
        setFeedback(errData.message || 'Gagal menerbitkan postingan tim.');
      }
    } catch (err) {
      setFeedback('Tidak dapat terhubung ke server backend.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatContactHref = (channel: string, value: string) => {
    if (value.startsWith('http://') || value.startsWith('https://')) return value;
    if (channel === 'email') return `mailto:${value}`;
    if (channel === 'whatsapp') {
      const digits = value.replace(/[^0-9]/g, '');
      const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
      return `https://wa.me/${normalized}`;
    }
    return `https://t.me/${value.replace(/^@/, '')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono-num text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
            KOLABORASI TIM
          </span>
          <h2 className="text-lg font-bold text-zinc-100 mt-1">
            Papan Cari Tim Lomba &amp; Proyek ({posts.length})
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Temukan rekan satu tim lintas jurusan untuk mengikuti PKM, GEMASTIK, atau kompetisi lainnya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onBackToAll && (
            <button
              onClick={onBackToAll}
              className="px-4 py-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Semua Peluang
            </button>
          )}
          <button
            onClick={() => {
              if (!user?.id) {
                openAuthModal();
                return;
              }
              setShowForm(!showForm);
            }}
            className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 btn-3d"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showForm ? 'Tutup Form' : 'Buat Ajakan Tim'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-700/70 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Form Buat Ajakan Tim */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#11131A] border border-amber-400/30 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl animate-fade-in-up"
        >
          <h3 className="text-sm font-bold text-zinc-100">Posting Kebutuhan Anggota Tim</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Pilih Kompetisi / Program
              </label>
              <select
                value={opportunityId}
                onChange={(e) => setOpportunityId(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              >
                {(competitionOpps.length > 0 ? competitionOpps : opportunities).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Role yang Dicari (pisahkan dengan koma)
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: UI/UX Designer, Backend Dev"
                value={rolesInput}
                onChange={(e) => setRolesInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {['Frontend Dev', 'Backend Dev', 'UI/UX Designer', 'Bisnis / Pitching', 'Riset & Penulisan'].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        const current = rolesInput
                          .split(',')
                          .map((r) => r.trim())
                          .filter(Boolean);
                        if (!current.includes(preset)) {
                          setRolesInput([...current, preset].join(', '));
                        }
                      }}
                      className="px-2 py-0.5 rounded bg-white/[0.05] hover:bg-amber-400/15 text-[10px] text-zinc-300 hover:text-amber-300 border border-white/[0.07]"
                    >
                      + {preset}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Nama Ketua / Pengirim
              </label>
              <input
                type="text"
                required
                placeholder="Nama lengkap Anda"
                value={leaderName}
                onChange={(e) => setLeaderName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Jurusan / Program Studi
              </label>
              <input
                type="text"
                placeholder="Contoh: Teknik Informatika"
                value={leaderMajor}
                onChange={(e) => setLeaderMajor(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Kanal Kontak
              </label>
              <select
                value={contactChannel}
                onChange={(e) => setContactChannel(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
                <option value="telegram">Telegram</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Nomor WA / Email / Username
              </label>
              <input
                type="text"
                required
                placeholder="0812xxxx atau nama@email.com"
                value={contactValue}
                onChange={(e) => setContactValue(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Deskripsi Ide / Rencana Tim
            </label>
            <textarea
              rows={2}
              placeholder="Jelaskan singkat topik lomba, target divisi, atau kriteria anggota yang dicari..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Mengirim...' : 'Terbitkan Ajakan Tim'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Kompetisi, Pencarian & Role */}
      <div className="p-3.5 rounded-xl bg-[#11131A] border border-white/[0.08] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari role, jurusan, nama ketua, atau ide proyek..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          <select
            value={filterOppId}
            onChange={(e) => setFilterOppId(e.target.value)}
            className="py-2 px-3 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs font-medium text-zinc-200 focus:outline-none focus:border-amber-400 sm:max-w-[240px]"
          >
            <option value="ALL">Semua Kompetisi</option>
            {(competitionOpps.length > 0 ? competitionOpps : opportunities).map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {ROLE_FILTER_CHIPS.map((role) => {
            const active = roleFilter === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-zinc-100 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                {role}
              </button>
            );
          })}
        </div>
      </div>

      {/* List Postingan Tim */}
      {!user?.id ? (
        <div className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-10 text-center max-w-lg mx-auto">
          <div className="w-11 h-11 rounded-xl bg-[#161922] border border-white/[0.08] text-amber-400 flex items-center justify-center mx-auto mb-3">
            <Lock className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-zinc-100">Masuk untuk Melihat &amp; Mencari Tim Lomba</p>
          <p className="text-xs text-zinc-400 mt-1.5 mb-5 leading-relaxed">
            Demi privasi kontak mahasiswa, daftar ajakan tim hanya ditampilkan saat Anda masuk ke akun KesempatanKita.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs transition-colors"
          >
            Masuk / Daftar Sekarang
          </button>
        </div>
      ) : loading ? (
        <div className="text-center py-10 text-xs text-blue-200/70">
          Memuat daftar pencarian tim...
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-10 text-center">
          <Users className="w-8 h-8 text-amber-400 mx-auto mb-2" />
          <p className="text-sm font-bold text-zinc-100">Belum Ada Ajakan Tim yang Cocok</p>
          <p className="text-xs text-zinc-400 mt-1">
            Coba ubah filter role/pencarian atau buat ajakan tim baru dengan klik &ldquo;Buat Ajakan Tim&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPosts.map((post) => (
            <Tilt3D key={post.id} maxTilt={3}>
            <div
              className="card-3d border border-white/[0.09] hover:border-amber-400/35 rounded-2xl p-5 flex flex-col justify-between gap-4 h-full"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-amber-400/10 text-amber-300 border border-amber-400/25">
                    <Trophy className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                    <span className="line-clamp-1">{post.opportunityTitle || 'Kompetisi Mahasiswa'}</span>
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#161922] border border-white/[0.08] text-amber-400 font-bold text-xs flex items-center justify-center flex-shrink-0">
                    {post.leaderName ? post.leaderName[0].toUpperCase() : 'M'}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-zinc-100 leading-none">
                      {post.leaderName}
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-1">{post.leaderMajor}</p>
                  </div>
                </div>

                {post.description && (
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {post.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {post.neededRoles.map((role, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#161922] text-zinc-200 border border-white/[0.07]"
                    >
                      Butuh: {role}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                <span className="font-mono-num text-[10px] text-zinc-500 uppercase font-semibold">
                  Via {post.contactChannel}
                </span>
                <a
                  href={formatContactHref(post.contactChannel, post.contactValue)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs btn-3d"
                >
                  {post.contactChannel === 'email' ? (
                    <Mail className="w-3.5 h-3.5" />
                  ) : (
                    <MessageCircle className="w-3.5 h-3.5" />
                  )}
                  <span>Hubungi Ketua Tim</span>
                </a>
              </div>
            </div>
            </Tilt3D>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamFinderPanel;
