'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight, MessageSquarePlus, X } from 'lucide-react';
import { AuthModal } from '@/components/AuthModal';
import { FeedbackModal } from '@/components/FeedbackModal';
import { OpportunityModal } from '@/components/OpportunityModal';
import { Tilt3D } from '@/components/Tilt3D';
import { useAuth } from '@/context/AuthContext';
import { usePortalData } from '@/lib/usePortalData';
import type { OpportunityItem } from '@/lib/opportunities';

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

  const upcomingDeadlines = useMemo(() => {
    return [...opportunities]
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
      .slice(0, 3);
  }, [opportunities]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/peluang?q=${encodeURIComponent(q)}` : '/peluang');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0C0D12] text-zinc-100 flex flex-col justify-between">
      {/* ─── Minimalist Hero ─── */}
      <section className="relative overflow-hidden flex-1 flex items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 h-72 bg-[radial-gradient(ellipse_at_top,_rgba(251,191,36,0.08),transparent_65%)]"
        />
        <div className="relative max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Kiri: Inti Pesan, Pencarian & Aksi Utama */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-mono-num text-zinc-400">
                <span className="text-amber-400 font-semibold">2027</span>
                <span>/</span>
                <span>{opportunities.length} PROGRAM TERVERIFIKASI</span>
              </div>

              <h1 className="text-2xl sm:text-5xl font-bold text-zinc-100 leading-[1.16] tracking-tight">
                Portal Peluang Resmi Pelajar &amp; Mahasiswa.
              </h1>

              <p className="text-xs sm:text-base text-zinc-400 max-w-lg leading-relaxed">
                Magang, beasiswa, kompetisi, dan MBKM terverifikasi anti-fishy langsung dari situs resmi penyelenggara.
              </p>

              {/* Search Bar */}
              <form onSubmit={handleHeroSearch} className="max-w-xl">
                <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 bg-[#11131A] border border-white/[0.1] rounded-xl surface-3d-recessed focus-within:border-amber-400/60 transition-colors">
                  <div className="relative flex-1 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari magang, beasiswa, PKM..."
                      className="w-full pl-9 pr-8 py-2 sm:py-2.5 bg-transparent text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="px-4 sm:px-5 py-2 sm:py-2.5 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs sm:text-sm rounded-lg btn-3d flex items-center gap-1.5 flex-shrink-0"
                  >
                    <span>Masuk Portal</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>
              </form>

              {/* Pintasan Kategori */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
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
                    className="px-3 py-1 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-[11px] font-medium text-zinc-300 hover:text-amber-300 transition-colors"
                  >
                    {q.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Kanan: 3 Tenggat Terdekat */}
            <div className="lg:col-span-5">
              <Tilt3D maxTilt={4} autoFloat>
                <div className="rounded-2xl card-3d border border-white/[0.09] overflow-hidden">
                  <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Tenggat Terdekat
                    </h2>
                    <Link
                      href="/peluang"
                      className="text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors"
                    >
                      Lihat semua →
                    </Link>
                  </div>

                  <div className="divide-y divide-white/[0.06]">
                    {upcomingDeadlines.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedOpportunity(item)}
                        className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-white/[0.03] transition-colors flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3.5 group"
                      >
                        <span className="font-mono-num text-[11px] font-medium text-amber-400 whitespace-nowrap sm:w-24 flex-shrink-0">
                          {formatDateId(item.deadline)}
                        </span>
                        <div className="min-w-0 flex-1 sm:border-l sm:border-white/[0.08] sm:pl-3.5">
                          <p className="text-xs font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                            {item.category} • {item.organizer}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </Tilt3D>
            </div>
          </div>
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

      {/* Footer Ringkas */}
      <footer className="border-t border-white/[0.07] py-4 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <span>© 2026 KesempatanKita</span>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <button
              type="button"
              onClick={() => setIsFeedbackOpen(true)}
              className="inline-flex items-center gap-1.5 text-amber-400 hover:text-amber-300 font-medium transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Masukan &amp; Saran</span>
            </button>
            <span className="text-zinc-700">•</span>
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
              @fahmixs_12
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
