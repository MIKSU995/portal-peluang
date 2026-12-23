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
  X,
} from 'lucide-react';
import { AuthModal } from '@/components/AuthModal';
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

  const upcomingDeadlines = sortedOpportunities.slice(0, 4);

  const directoryPreview = useMemo(() => {
    const base =
      activeCategory === 'Semua'
        ? sortedOpportunities
        : sortedOpportunities.filter(
            (o) => o.category.toLowerCase() === activeCategory.toLowerCase()
          );
    return base.slice(0, 5);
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
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            
            {/* Kiri: Tipografi Tajam & Pencarian */}
            <div className="lg:col-span-7 space-y-6 pt-2">
              <div className="flex items-center gap-2 text-xs font-mono-num text-zinc-400">
                <span className="text-amber-400 font-semibold">2027</span>
                <span>/</span>
                <span>{opportunities.length} PROGRAM TERVERIFIKASI</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold text-zinc-100 leading-[1.14] tracking-tight">
                Direktori Peluang Karir &amp; Prestasi Mahasiswa Indonesia.
              </h1>

              <p className="text-sm sm:text-base text-zinc-400 max-w-xl leading-relaxed">
                Ruang informasi terstruktur untuk menelusuri magang industri, beasiswa, kompetisi nasional, dan program MBKM langsung dari portal resmi penyelenggara.
              </p>

              {/* Search Bar 3D Tactile + Shortcut / */}
              <form onSubmit={handleHeroSearch} className="max-w-xl pt-1">
                <div className="flex items-center gap-2 p-1.5 bg-[#11131A] border border-white/[0.1] rounded-xl surface-3d-recessed focus-within:border-amber-400/60 transition-colors">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari magang GoTo, beasiswa Columbia, PKM, MBKM..."
                      className="w-full pl-10 pr-14 py-2.5 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200"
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
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs sm:text-sm rounded-lg btn-3d flex items-center gap-1.5 group"
                  >
                    <span>Telusuri</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                <Link
                  href="/peluang"
                  className="text-zinc-200 hover:text-amber-400 font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <span>Buka Workspace Peluang</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
                <span className="text-zinc-700">|</span>
                <span className="text-zinc-500">
                  Magang • Beasiswa • Kompetisi • MBKM
                </span>
              </div>
            </div>

            {/* Kanan: Timeline Tenggat Terdekat 3D (Bergerak Halus & Interaktif) */}
            <div className="lg:col-span-5">
              <Tilt3D maxTilt={4} autoFloat>
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 rounded-2xl bg-[#161922]/70 border border-white/[0.06]"
                    style={{ transform: 'translateZ(-24px) translateY(10px) scale(0.97)' }}
                  />
                  <div className="relative rounded-2xl card-3d border border-white/[0.09] overflow-hidden">
                    <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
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
                            className="w-full text-left px-5 py-3.5 hover:bg-white/[0.03] transition-all flex items-start gap-3.5 group"
                          >
                            <div className="flex flex-col items-start w-24 flex-shrink-0 pt-0.5">
                              <span className="font-mono-num text-[11px] font-medium text-amber-400 whitespace-nowrap">
                                {formatDateId(item.deadline)}
                              </span>
                              {days > 0 && (
                                <span className="font-mono-num text-[10px] text-zinc-500 mt-0.5">
                                  {days}h lagi
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1 border-l border-white/[0.08] pl-3.5 group-hover:border-amber-400/50 transition-colors">
                              <p className="text-xs font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors leading-snug">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-zinc-500 mt-1">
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

      {/* ─── Direktori Peluang Pilihan (Format Daftar Utuh, Tanpa Potongan "...") ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        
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

          <div className="rounded-2xl card-3d border border-white/[0.09] divide-y divide-white/[0.06] overflow-hidden">
            {directoryPreview.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedOpportunity(item)}
                className="p-5 hover:bg-white/[0.025] transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                    <span className="font-mono-num uppercase tracking-wider text-amber-400 font-semibold">
                      {item.category}
                    </span>
                    <span className="text-zinc-700">•</span>
                    <span className="text-zinc-400 font-medium">{item.organizer}</span>
                    {item.isVerified && (
                      <>
                        <span className="text-zinc-700">•</span>
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" />
                          Resmi
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="text-sm sm:text-base font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors leading-snug">
                    {item.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location}
                    </span>
                    {item.stipend && <span>{item.stipend}</span>}
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-4 flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-white/[0.05]">
                  <div className="text-left md:text-right">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                      Batas Daftar
                    </span>
                    <span className="font-mono-num text-xs text-zinc-200 font-medium inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-zinc-500" />
                      {formatDateId(item.deadline)}
                    </span>
                  </div>

                  <span className="px-3 py-1.5 rounded-lg bg-[#161922] group-hover:bg-amber-400 text-zinc-200 group-hover:text-zinc-950 border border-white/[0.08] group-hover:border-amber-400 text-xs font-semibold transition-colors inline-flex items-center gap-1">
                    <span>Detail</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <Link
              href={
                activeCategory === 'Semua'
                  ? '/peluang'
                  : `/peluang?category=${encodeURIComponent(activeCategory)}`
              }
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1.5"
            >
              <span>Masuk ke Workspace untuk Filter Jurusan &amp; Split-View ({opportunities.length} program)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* ─── Fitur Workspace Mahasiswa (Kartu 3D Interaktif) ─── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <Tilt3D maxTilt={3.5}>
            <Link
              href="/lamaran"
              className="p-5 rounded-2xl card-3d border border-white/[0.09] hover:border-amber-400/40 flex items-center justify-between gap-4 transition-colors group block"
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
                    Kelola status pendaftaran dan catatan pribadi secara terpisah per akun.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </Link>
          </Tilt3D>

          <Tilt3D maxTilt={3.5}>
            <Link
              href="/tim"
              className="p-5 rounded-2xl card-3d border border-white/[0.09] hover:border-amber-400/40 flex items-center justify-between gap-4 transition-colors group block"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#161922] border border-white/[0.08] pill-3d flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Users className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
                    Papan Cari Tim Lomba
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

      <footer className="border-t border-white/[0.08] py-7 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 KesempatanKita — Portal Peluang Mahasiswa Indonesia</span>
          <span className="font-mono-num text-[11px]">
            Sumber Resmi: Magang • Beasiswa • Kompetisi • MBKM
          </span>
        </div>
      </footer>
    </div>
  );
}
