'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Calendar,
  MapPin,
  ClipboardList,
  Users,
  Clock,
  MessageSquarePlus,
  X,
} from 'lucide-react';
import { AuthModal } from '@/components/AuthModal';
import { FeedbackModal } from '@/components/FeedbackModal';
import { OpportunityModal } from '@/components/OpportunityModal';
import { Tilt3D } from '@/components/Tilt3D';
import { useAuth } from '@/context/AuthContext';
import { usePortalData } from '@/lib/usePortalData';
import type { OpportunityItem, MajorItem } from '@/lib/opportunities';

export type { OpportunityItem, MajorItem };

const QUICK_CATEGORIES = ['Semua', 'Magang', 'Beasiswa', 'Kompetisi', 'MBKM'];

function formatDateId(dateStr: string) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function LandingPage() {
  const router = useRouter();
  const { isAuthModalOpen, closeAuthModal } = useAuth();
  const {
    opportunities,
    bookmarkedList,
    applications,
    handleToggleBookmark,
    handleUpdateApplication,
  } = usePortalData();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(
    null
  );
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Semua: opportunities.length };
    for (const o of opportunities) {
      counts[o.category] = (counts[o.category] || 0) + 1;
    }
    return counts;
  }, [opportunities]);

  const sortedOpportunities = useMemo(() => {
    return [...opportunities].sort(
      (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    );
  }, [opportunities]);

  const upcomingDeadlines = sortedOpportunities.slice(0, 3);

  const directoryPreview = useMemo(() => {
    const base =
      activeCategory === 'Semua'
        ? sortedOpportunities
        : sortedOpportunities.filter(
            (o) => o.category.toLowerCase() === activeCategory.toLowerCase()
          );
    return base.slice(0, 4);
  }, [sortedOpportunities, activeCategory]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/peluang?q=${encodeURIComponent(q)}` : '/peluang');
  };

  return (
    <div className="min-h-screen bg-[#0C0D12] text-zinc-100">
      {/* ─── Editorial Hero + Timeline Tenggat Terdekat ─── */}
      <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#0C0D12]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 h-80 bg-[radial-gradient(ellipse_at_top,_rgba(251,191,36,0.08),transparent_65%)]"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
            
            {/* Kiri: Tipografi Tajam & Pencarian */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-6 pt-1 sm:pt-2">
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono-num text-zinc-400">
                <span className="text-amber-400 font-semibold">2027</span>
                <span>/</span>
                <span>{opportunities.length} PROGRAM TERVERIFIKASI</span>
              </div>

              <h1 className="text-2xl sm:text-5xl font-bold text-zinc-100 leading-[1.18] tracking-tight">
                Direktori Peluang Karir &amp; Prestasi Pelajar &amp; Mahasiswa.
              </h1>

              <p className="text-xs sm:text-base text-zinc-400 max-w-xl leading-relaxed">
                Temukan magang, beasiswa, kompetisi, dan MBKM dari sumber resmi yang sudah disaring anti-tautan mencurigakan.
              </p>

              {/* Search Bar 3D Tactile + Shortcut / */}
              <form onSubmit={handleHeroSearch} className="max-w-xl pt-1">
                <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 bg-[#11131A] border border-white/[0.1] rounded-xl surface-3d-recessed focus-within:border-amber-400/60 transition-colors">
                  <div className="relative flex-1 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari magang, beasiswa, PKM..."
                      className="w-full pl-9 pr-8 sm:pr-14 py-2 sm:py-2.5 bg-transparent text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono-num text-zinc-500 bg-[#161922] border border-white/[0.08] rounded absolute right-2.5 top-1/2 -translate-y-1/2 pill-3d">
                        /
                      </kbd>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs sm:text-sm rounded-lg btn-3d flex items-center gap-1.5 group flex-shrink-0"
                  >
                    <span>Cari</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] text-zinc-500 mr-1">Mulai cepat:</span>
                {[
                  { label: 'Magang', href: '/peluang?category=Magang' },
                  { label: 'Beasiswa', href: '/peluang?category=Beasiswa' },
                  { label: 'Kompetisi', href: '/peluang?category=Kompetisi' },
                  { label: 'MBKM', href: '/peluang?category=MBKM' },
                  { label: 'SMA / SMK', href: '/peluang?level=SMA' },
                ].map((q) => (
                  <Link
                    key={q.label}
                    href={q.href}
                    className="px-2.5 py-1 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-[11px] font-medium text-zinc-300 hover:text-amber-300 transition-colors pill-3d"
                  >
                    {q.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Kanan: Timeline Tenggat Terdekat 3D (Bergerak Halus & Interaktif) */}
            <div className="lg:col-span-5">
              <Tilt3D maxTilt={4} autoFloat>
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute inset-0 rounded-2xl bg-[#161922]/70 border border-white/[0.06]"
                    style={{ transform: 'translateZ(-24px) translateY(10px) scale(0.97)' }}
                  />
                  <div className="relative rounded-2xl card-3d border border-white/[0.09] overflow-hidden">
                    <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/[0.07] flex items-center justify-between">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Timeline Tenggat Terdekat
                      </h2>
                      <Link
                        href="/peluang"
                        className="text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors"
                      >
                        Lihat semua
                      </Link>
                    </div>

                    <div className="divide-y divide-white/[0.06]">
                      {upcomingDeadlines.map((item) => {
                        const days = Math.ceil(
                          (new Date(item.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                        );
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedOpportunity(item)}
                            className="w-full text-left px-4 sm:px-5 py-3 sm:py-3.5 hover:bg-white/[0.03] transition-all flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-3.5 group"
                          >
                            <div className="flex items-center sm:flex-col sm:items-start gap-2 sm:gap-0 sm:w-24 flex-shrink-0 pt-0.5">
                              <span className="font-mono-num text-[11px] font-medium text-amber-400 whitespace-nowrap">
                                {formatDateId(item.deadline)}
                              </span>
                              {days > 0 && (
                                <span className="font-mono-num text-[10px] text-zinc-500 sm:mt-0.5">
                                  ({days}h lagi)
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1 sm:border-l sm:border-white/[0.08] sm:pl-3.5 group-hover:border-amber-400/50 transition-colors">
                              <p className="text-xs font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors leading-snug">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-zinc-500 mt-1 truncate">
                                {item.category} • {item.organizer}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </Tilt3D>
            </div>

          </div>
        </div>
      </section>

      {/* ─── Panduan Singkat Pengguna Baru (Desktop) ─── */}
      <section className="hidden sm:block border-b border-white/[0.06] bg-[#0E1017]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="grid grid-cols-3 gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full bg-amber-400/15 text-amber-400 font-mono-num font-bold text-[11px] flex items-center justify-center flex-shrink-0">
                1
              </span>
              <span>Pilih peluang resmi yang lolos filter anti-fishy.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full bg-amber-400/15 text-amber-400 font-mono-num font-bold text-[11px] flex items-center justify-center flex-shrink-0">
                2
              </span>
              <span>Cek syarat &amp; daftar lewat domain resmi penyelenggara.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full bg-amber-400/15 text-amber-400 font-mono-num font-bold text-[11px] flex items-center justify-center flex-shrink-0">
                3
              </span>
              <span>Simpan lamaran &amp; pasang pengingat deadline otomatis.</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Direktori Peluang Pilihan ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 sm:space-y-10">
        
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-zinc-100">
                Direktori Peluang Aktif
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Klik baris program untuk melihat persyaratan lengkap atau langsung menuju portal resmi.
              </p>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {QUICK_CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                const count = categoryCounts[cat] || 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap pill-3d inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-zinc-100 text-zinc-950 font-semibold border border-white'
                        : 'bg-[#11131A] text-zinc-400 border border-white/[0.08] hover:text-zinc-100'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`font-mono-num text-[10px] ${
                        active ? 'text-zinc-600' : 'text-zinc-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {directoryPreview.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedOpportunity(item)}
                className="p-5 rounded-2xl card-3d border border-white/[0.09] hover:border-amber-400/35 transition-all cursor-pointer flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-num uppercase tracking-wider px-2 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/20 font-semibold">
                      {item.category}
                    </span>
                    {item.isVerified && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        Resmi
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-xs text-zinc-400">{item.organizer}</p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
                  <span className="font-mono-num text-xs text-zinc-300 inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    {formatDateId(item.deadline)}
                  </span>

                  <span className="text-xs font-semibold text-amber-400 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                    <span>Lihat Detail</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center pt-1">
            <Link
              href={
                activeCategory === 'Semua'
                  ? '/peluang'
                  : `/peluang?category=${encodeURIComponent(activeCategory)}`
              }
              className="px-5 py-2.5 rounded-xl bg-[#161922] hover:bg-[#1D212D] border border-white/[0.1] text-xs font-semibold text-zinc-100 hover:text-amber-300 inline-flex items-center gap-2 pill-3d"
            >
              <span>Jelajahi Semua Peluang ({opportunities.length} program)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* ─── Fitur Workspace Mahasiswa (Kartu 3D Ringkas 3 Kolom) ─── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <Tilt3D maxTilt={3.5}>
            <Link
              href="/lamaran"
              className="p-5 rounded-2xl card-3d border border-white/[0.09] hover:border-amber-400/40 flex items-center justify-between gap-4 transition-colors group block h-full"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#161922] border border-white/[0.08] pill-3d flex items-center justify-center flex-shrink-0 mt-0.5">
                  <ClipboardList className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
                    Lamaran Saya <span className="font-mono-num text-zinc-400">({Object.keys(applications).length})</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Pantau progres pendaftaranmu di satu tempat.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </Link>
          </Tilt3D>

          <Tilt3D maxTilt={3.5}>
            <Link
              href="/pengingat"
              className="p-5 rounded-2xl card-3d border border-white/[0.09] hover:border-amber-400/40 flex items-center justify-between gap-4 transition-colors group block h-full"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#161922] border border-white/[0.08] pill-3d flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
                    Pengingat Deadline
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Atur pengingat tugas kuliah &amp; tenggat peluang.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </Link>
          </Tilt3D>

          <Tilt3D maxTilt={3.5}>
            <Link
              href="/tim"
              className="p-5 rounded-2xl card-3d border border-white/[0.09] hover:border-amber-400/40 flex items-center justify-between gap-4 transition-colors group block h-full"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#161922] border border-white/[0.08] pill-3d flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Users className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
                    Cari Tim Lomba
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Temukan rekan satu tim lintas jurusan untuk PKM, GEMASTIK, dan proyek lainnya.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </Link>
          </Tilt3D>
        </div>

      </section>

      {selectedOpportunity && (
        <OpportunityModal
          opportunity={selectedOpportunity}
          onClose={() => setSelectedOpportunity(null)}
          isBookmarked={bookmarkedList.some((b) => b.id === selectedOpportunity.id)}
          onToggleBookmark={handleToggleBookmark}
          trackedApplication={applications[selectedOpportunity.id]}
          onUpdateApplication={handleUpdateApplication}
          onFindTeam={(oppId) => router.push(`/tim?opportunityId=${encodeURIComponent(oppId)}`)}
        />
      )}

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={closeAuthModal}
          onSuccess={closeAuthModal}
        />
      )}

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
      />

      <footer className="border-t border-white/[0.08] py-7 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© 2026 KesempatanKita — Portal Peluang Pelajar &amp; Mahasiswa</span>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <button
              type="button"
              onClick={() => setIsFeedbackOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-amber-400 font-medium transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Masukan &amp; Saran</span>
            </button>
            <a
              href="https://wa.me/6285283905537"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-200 transition-colors"
            >
              WA: 085283905537
            </a>
            <span className="text-zinc-700">•</span>
            <a
              href="https://instagram.com/fahmixs_12"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-200 transition-colors"
            >
              IG: @fahmixs_12
            </a>
            <span className="text-zinc-700">•</span>
            <a
              href="mailto:fahmihartanto6@gmail.com"
              className="hover:text-zinc-200 transition-colors"
            >
              fahmihartanto6@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
