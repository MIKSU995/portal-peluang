'use client';

import React, { Suspense, useState, useMemo, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  Bookmark,
  CheckCircle2,
  X,
  ExternalLink,
  Calendar,
  MapPin,
  Building2,
  Award,
  CalendarPlus,
  Share2,
  Check,
  ClipboardList,
  Users,
  FileText,
  CheckSquare,
  BellPlus,
  SlidersHorizontal,
  ChevronDown,
  PlusCircle,
} from 'lucide-react';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { AuthModal } from '@/components/AuthModal';
import { LocationTrackerCard } from '@/components/LocationTrackerCard';
import { OpportunityModal } from '@/components/OpportunityModal';
import { UsulPeluangModal } from '@/components/UsulPeluangModal';
import {
  TRACKER_STATUS_OPTIONS,
  TrackerStatus,
} from '@/components/ApplicationTrackerPanel';
import { useAuth } from '@/context/AuthContext';
import { usePortalData } from '@/lib/usePortalData';
import { triggerNotificationsRefresh } from '@/lib/notifications';
import type { EducationLevel } from '@/types';
import {
  API_BASE_URL,
  EDUCATION_LEVEL_OPTIONS,
  MajorItem,
  OPPORTUNITY_CATEGORIES,
  OpportunityItem,
  getEducationLevelLabel,
  getOfficialDomainLabel,
  getOpportunityApplyUrl,
  getTrustStatusMeta,
} from '@/lib/opportunities';

function formatDateId(dateStr: string) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function PeluangContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, token, isAuthModalOpen, openAuthModal, closeAuthModal } = useAuth();
  const {
    opportunities,
    majors,
    bookmarkedList,
    applications,
    handleToggleBookmark,
    handleUpdateApplication,
  } = usePortalData();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'Semua'
  );
  const [selectedLevel, setSelectedLevel] = useState<EducationLevel>('ALL');
  const [levelMajors, setLevelMajors] = useState<MajorItem[]>([]);
  const [selectedMajorId, setSelectedMajorId] = useState('ALL');
  const [selectedSort, setSelectedSort] = useState<'deadline_asc' | 'popular' | 'newest'>(
    'deadline_asc'
  );
  const [isVerifiedOnly, setIsVerifiedOnly] = useState(false);
  const [isBookmarkOnly, setIsBookmarkOnly] = useState(
    searchParams.get('bookmarks') === '1'
  );

  // Active item for Desktop Split-View & Mobile Modal
  const [activeOpportunityId, setActiveOpportunityId] = useState<string>('');
  const [mobileModalOpp, setMobileModalOpp] = useState<OpportunityItem | null>(null);
  const [copied, setCopied] = useState(false);
  const [trackerStatus, setTrackerStatus] = useState<TrackerStatus>('saved');
  const [trackerNotes, setTrackerNotes] = useState('');
  const [trackerSavedToast, setTrackerSavedToast] = useState(false);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [showTracker, setShowTracker] = useState(false);
  const [isUsulOpen, setIsUsulOpen] = useState(false);
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [remindedIds, setRemindedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/v1/opportunities/majors?level=${encodeURIComponent(selectedLevel)}`, {
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && Array.isArray(json?.data)) {
          setLevelMajors(json.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedLevel]);

  const activeMajors = levelMajors.length > 0 ? levelMajors : majors;

  useEffect(() => {
    const qParam = searchParams.get('q');
    const catParam = searchParams.get('category');
    const lvlParam = searchParams.get('level');
    const bmParam = searchParams.get('bookmarks');
    if (qParam !== null) setSearchQuery(qParam);
    setSelectedCategory(catParam || 'Semua');
    if (lvlParam && ['ALL', 'SMA', 'SMK', 'KULIAH'].includes(lvlParam.toUpperCase())) {
      setSelectedLevel(lvlParam.toUpperCase() as EducationLevel);
    }
    setIsBookmarkOnly(bmParam === '1');
  }, [searchParams]);

  const filteredOpportunities = useMemo(() => {
    return opportunities
      .filter((item) => {
        if (isBookmarkOnly && !bookmarkedList.some((b) => b.id === item.id)) return false;
        if (isVerifiedOnly && !item.verified && !item.isVerified) return false;
        if (selectedCategory !== 'Semua') {
          if (item.category.toLowerCase() !== selectedCategory.toLowerCase()) return false;
        }
        if (selectedLevel !== 'ALL') {
          const oppLevel = item.targetEducation || 'KULIAH';
          const supportsBothSmaSmk =
            (selectedLevel === 'SMA' || selectedLevel === 'SMK') &&
            /sma\s*\/\s*smk/i.test(item.title);
          if (oppLevel !== 'ALL' && oppLevel !== selectedLevel && !supportsBothSmaSmk) {
            return false;
          }
        }
        if (selectedMajorId !== 'ALL' && item.majors && item.majors.length > 0) {
          const matchesMajor = item.majors.some(
            (m) => m.id === selectedMajorId || m.name.includes('Semua Jurusan')
          );
          if (!matchesMajor) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchCompany = (item.company || item.organizer).toLowerCase().includes(q);
          const matchDesc = item.description.toLowerCase().includes(q);
          if (!matchTitle && !matchCompany && !matchDesc) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (selectedSort === 'deadline_asc') {
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        }
        return a.title.localeCompare(b.title);
      });
  }, [
    opportunities,
    searchQuery,
    selectedCategory,
    selectedLevel,
    selectedMajorId,
    selectedSort,
    isVerifiedOnly,
    isBookmarkOnly,
    bookmarkedList,
  ]);

  const selectedOpp = useMemo(() => {
    return (
      filteredOpportunities.find((o) => o.id === activeOpportunityId) ||
      filteredOpportunities[0] ||
      null
    );
  }, [filteredOpportunities, activeOpportunityId]);

  useEffect(() => {
    if (!selectedOpp) return;
    const tracked = applications[selectedOpp.id];
    setTrackerStatus(tracked?.status || 'saved');
    setTrackerNotes(tracked?.notes || '');
    setTrackerSavedToast(false);
  }, [selectedOpp?.id, applications]);

  const resetFilters = () => {
    setSelectedCategory('Semua');
    setSelectedLevel('ALL');
    setSelectedMajorId('ALL');
    setSearchQuery('');
    setIsVerifiedOnly(false);
    setIsBookmarkOnly(false);
    router.replace('/peluang');
  };

  const handleQuickRemind = async (opp: OpportunityItem) => {
    if (!token || !user) {
      openAuthModal();
      return;
    }
    setRemindingId(opp.id);
    try {
      const parsedDeadline = new Date(opp.deadline);
      const dueAt = Number.isNaN(parsedDeadline.getTime())
        ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
        : parsedDeadline.toISOString();
      const res = await fetch(`${API_BASE_URL}/api/v1/reminders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: opp.title,
          type: 'OPPORTUNITY',
          opportunityId: opp.id,
          dueAt,
          remindBeforeHours: 24,
        }),
      });
      if (res.ok) {
        setRemindedIds((prev) => ({ ...prev, [opp.id]: true }));
        triggerNotificationsRefresh();
      }
    } catch {
      // Ignore network errors silently
    } finally {
      setRemindingId(null);
    }
  };

  const generateGoogleCalendarUrl = (opp: OpportunityItem) => {
    const targetDate = new Date(opp.deadline);
    const title = encodeURIComponent(`[KesempatanKita] Tenggat: ${opp.title}`);
    const details = encodeURIComponent(
      `Penyelenggara: ${opp.organizer}\nKategori: ${opp.category}\nPortal Resmi: ${opp.registrationUrl || opp.link}`
    );
    const location = encodeURIComponent(opp.location);
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    const dateFormatted = `${year}${month}${day}`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${dateFormatted}/${dateFormatted}`;
  };

  const activeFilterCount =
    (selectedLevel !== 'ALL' ? 1 : 0) +
    (selectedMajorId !== 'ALL' ? 1 : 0) +
    (isVerifiedOnly ? 1 : 0);

  return (
    <WorkspaceShell
      bookmarkCount={bookmarkedList.length}
      trackerCount={Object.keys(applications).length}
      activeCategory={selectedCategory}
      isBookmarkView={isBookmarkOnly}
      pageTitle={isBookmarkOnly ? 'Peluang Tersimpan' : 'Eksplorasi Peluang'}
      pageSubtitle={`${filteredOpportunities.length} program terverifikasi • Pilih salah satu untuk melihat syarat & link resmi`}
    >
      <div className="space-y-4">
        {/* Toolbar Filter Minimalis */}
        <div className="p-3 sm:p-3.5 rounded-xl card-3d border border-white/[0.08] space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari program atau penyelenggara..."
                className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.08] surface-3d-recessed text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedFilter((prev) => !prev)}
              className={`py-2 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors flex-shrink-0 ${
                showAdvancedFilter || activeFilterCount > 0
                  ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                  : 'bg-[#0C0D12] border-white/[0.08] text-zinc-300 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Filter</span>
              {activeFilterCount > 0 && (
                <span className="font-mono-num px-1.5 py-0.2 rounded bg-amber-400 text-zinc-950 text-[10px] font-bold">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  showAdvancedFilter ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!token) {
                  openAuthModal();
                  return;
                }
                setIsUsulOpen(true);
              }}
              className="py-2 px-3 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-amber-300 inline-flex items-center gap-1.5 flex-shrink-0"
              title="Usulkan peluang resmi baru"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Usul Peluang</span>
            </button>

            {(selectedCategory !== 'Semua' ||
              selectedLevel !== 'ALL' ||
              selectedMajorId !== 'ALL' ||
              searchQuery ||
              isVerifiedOnly ||
              isBookmarkOnly) && (
              <button
                type="button"
                onClick={resetFilters}
                className="py-2 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs text-zinc-300 font-medium"
              >
                Reset
              </button>
            )}
          </div>

          {showAdvancedFilter && (
            <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center gap-2.5">
              <select
                value={selectedLevel}
                onChange={(e) => {
                  setSelectedLevel(e.target.value as EducationLevel);
                  setSelectedMajorId('ALL');
                }}
                className="py-2 px-3 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-amber-400/60"
              >
                {EDUCATION_LEVEL_OPTIONS.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.label}
                  </option>
                ))}
              </select>

              {activeMajors.length > 0 && (
                <select
                  value={selectedMajorId}
                  onChange={(e) => setSelectedMajorId(e.target.value)}
                  className="py-2 px-3 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-amber-400/60 max-w-[220px]"
                >
                  <option value="ALL">Semua Jurusan</option>
                  {activeMajors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value as any)}
                className="py-2 px-3 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-amber-400/60"
              >
                <option value="deadline_asc">Tenggat Terdekat</option>
                <option value="newest">Terbaru</option>
                <option value="popular">Populer</option>
              </select>

              <button
                type="button"
                onClick={() => setIsVerifiedOnly((prev) => !prev)}
                className={`py-2 px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  isVerifiedOnly
                    ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                    : 'bg-[#0C0D12] border-white/[0.08] text-zinc-300 hover:text-white'
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 ${
                    isVerifiedOnly ? 'text-amber-400' : 'text-zinc-500'
                  }`}
                />
                <span>Sumber Resmi</span>
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {OPPORTUNITY_CATEGORIES.map((cat) => {
              const active = selectedCategory.toLowerCase() === cat.id.toLowerCase();
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-zinc-100 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Konten Split-View (Master-Detail) */}
        {filteredOpportunities.length === 0 ? (
          <div className="p-12 rounded-2xl bg-[#11131A] border border-white/[0.08] text-center space-y-3">
            <p className="text-sm font-semibold text-zinc-200">
              Tidak ada peluang yang sesuai dengan filter Anda.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-semibold"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Kiri: Daftar Peluang (Tanpa Potongan "...") */}
            <div className="lg:col-span-5 rounded-2xl bg-[#11131A] border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
              {filteredOpportunities.map((item) => {
                const isSelected = selectedOpp?.id === item.id;
                const isSaved = bookmarkedList.some((b) => b.id === item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setActiveOpportunityId(item.id);
                      if (window.innerWidth < 1024) {
                        setMobileModalOpp(item);
                      }
                    }}
                    className={`p-4 cursor-pointer transition-colors border-l-2 ${
                      isSelected
                        ? 'bg-[#161922] border-l-amber-400'
                        : 'border-l-transparent hover:bg-white/[0.025]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
                      <span className="font-mono-num uppercase tracking-wider text-amber-400 font-semibold">
                        {item.category}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-zinc-400">
                          {formatDateId(item.deadline)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleBookmark(item);
                          }}
                          className={`p-1 rounded transition-colors ${
                            isSaved
                              ? 'text-amber-400'
                              : 'text-zinc-600 hover:text-zinc-300'
                          }`}
                          title={isSaved ? 'Hapus Bookmark' : 'Simpan'}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-400' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-sm font-semibold text-zinc-100 leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-xs text-zinc-400 mt-1">
                      {item.organizer} • {item.location}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Kanan: Panel Detail Lengkap 3D (Desktop) */}
            {selectedOpp && (
              <div className="hidden lg:block lg:col-span-7 sticky top-20 rounded-2xl card-3d border border-white/[0.09] overflow-hidden">
                <div className="p-6 border-b border-white/[0.07] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-num uppercase tracking-wider px-2.5 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/25 font-semibold">
                        {selectedOpp.category}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/[0.06] text-zinc-300 border border-white/[0.08] text-[11px] font-medium">
                        {getEducationLevelLabel(selectedOpp.targetEducation)}
                      </span>
                      {(() => {
                        const trust = getTrustStatusMeta(
                          selectedOpp.trustStatus,
                          selectedOpp.isVerified
                        );
                        return (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium ${trust.badgeClass}`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {trust.label}
                          </span>
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(selectedOpp)}
                        className={`p-2 rounded-lg border text-xs transition-colors ${
                          bookmarkedList.some((b) => b.id === selectedOpp.id)
                            ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                            : 'bg-[#161922] border-white/[0.08] text-zinc-400 hover:text-white'
                        }`}
                        title="Simpan Bookmark"
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            bookmarkedList.some((b) => b.id === selectedOpp.id)
                              ? 'fill-amber-400 text-amber-400'
                              : ''
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/peluang/${selectedOpp.slug}`;
                          navigator.clipboard?.writeText(url);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="px-3 py-2 rounded-lg bg-[#161922] border border-white/[0.08] text-xs font-medium text-zinc-300 hover:text-white inline-flex items-center gap-1.5"
                      >
                        {copied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                        <span>{copied ? 'Link Disalin' : 'Bagikan'}</span>
                      </button>

                      <a
                        href={`/peluang/${selectedOpp.slug}`}
                        className="px-3 py-2 rounded-lg bg-[#161922] border border-white/[0.08] text-xs font-medium text-zinc-300 hover:text-white inline-flex items-center gap-1"
                      >
                        <span>Halaman Penuh</span>
                      </a>
                    </div>
                  </div>

                  <h2 className="text-xl font-bold text-zinc-100 leading-snug">
                    {selectedOpp.title}
                  </h2>

                  <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-zinc-500" />
                    <span>{selectedOpp.organizer}</span>
                  </p>
                </div>

                <div className="p-6 space-y-6">
                  {/* Metadata Grid 3D */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                        Batas Daftar
                      </span>
                      <span className="font-mono-num text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-amber-400" />
                        {formatDateId(selectedOpp.deadline)}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                        Lokasi
                      </span>
                      <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                        <span className="truncate">{selectedOpp.location}</span>
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                        Benefit
                      </span>
                      <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                        <span className="truncate">
                          {selectedOpp.stipend || 'Sertifikat & Pengalaman'}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Deskripsi */}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-zinc-400" />
                      Ringkasan Program
                    </h4>
                    <p className="text-sm text-zinc-300 leading-relaxed">
                      {selectedOpp.description}
                    </p>
                  </div>

                  {/* Persyaratan */}
                  {selectedOpp.requirements && selectedOpp.requirements.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5 flex items-center gap-1.5">
                        <CheckSquare className="w-3.5 h-3.5 text-zinc-400" />
                        Kualifikasi &amp; Persyaratan
                      </h4>
                      <ul className="space-y-2">
                        {selectedOpp.requirements.map((req, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs text-zinc-300"
                          >
                            <span className="text-amber-400 font-bold mt-0.5">•</span>
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Pelacak Lokasi Tujuan (Collapsible) */}
                  <LocationTrackerCard
                    opportunityId={selectedOpp.id}
                    organizer={selectedOpp.organizer}
                    location={selectedOpp.location}
                    compact
                  />

                  {/* Tracker Status Lamaran (Ringkas & Collapsible) */}
                  <div className="rounded-xl bg-[#161922] border border-white/[0.08] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowTracker((prev) => !prev)}
                      className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-white/[0.02] transition-colors"
                    >
                      <span className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-amber-400" />
                        <span>Catat Status Lamaran</span>
                        {applications[selectedOpp.id] && (
                          <span className="px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 text-[10px] font-medium uppercase">
                            {applications[selectedOpp.id].status}
                          </span>
                        )}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-400 transition-transform ${
                          showTracker ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {showTracker && (
                      <div className="px-4 pb-4 pt-2 border-t border-white/[0.06] space-y-3">
                        {trackerSavedToast && (
                          <span className="text-[11px] font-medium text-emerald-400 block">
                            Status tersimpan!
                          </span>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          {TRACKER_STATUS_OPTIONS.map((opt) => {
                            const active = trackerStatus === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setTrackerStatus(opt.value)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors flex items-center gap-1.5 ${
                                  active
                                    ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                                    : 'bg-[#0C0D12] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                                }`}
                              >
                                {opt.icon}
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Catatan pribadi (opsional)..."
                            value={trackerNotes}
                            onChange={(e) => setTrackerNotes(e.target.value)}
                            className="flex-1 px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              handleUpdateApplication(
                                selectedOpp.id,
                                trackerStatus,
                                trackerNotes
                              );
                              setTrackerSavedToast(true);
                              setTimeout(() => setTrackerSavedToast(false), 2000);
                            }}
                            className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            Simpan
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Aksi Footer Detail */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickRemind(selectedOpp)}
                        disabled={remindingId === selectedOpp.id}
                        className={`px-3.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                          remindedIds[selectedOpp.id]
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                            : 'bg-[#161922] hover:bg-[#1D212D] border-white/[0.08] text-zinc-200'
                        }`}
                      >
                        <BellPlus className="w-3.5 h-3.5 text-amber-400" />
                        <span>
                          {remindedIds[selectedOpp.id]
                            ? 'Pengingat Aktif'
                            : remindingId === selectedOpp.id
                            ? 'Menyimpan...'
                            : 'Ingatkan Deadline'}
                        </span>
                      </button>

                      <a
                        href={generateGoogleCalendarUrl(selectedOpp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-amber-400" />
                        <span>Kalender</span>
                      </a>

                      {(selectedOpp.category.toLowerCase() === 'kompetisi' ||
                        selectedOpp.category.toLowerCase() === 'mbkm') && (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(
                              `/tim?opportunityId=${encodeURIComponent(selectedOpp.id)}`
                            )
                          }
                          className="px-3.5 py-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5"
                        >
                          <Users className="w-3.5 h-3.5 text-amber-400" />
                          <span>Cari Tim</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <a
                        href={getOpportunityApplyUrl(selectedOpp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs inline-flex items-center gap-2 btn-3d"
                      >
                        <span>Daftar di Situs Resmi</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <span className="text-[10px] font-mono-num text-zinc-500">
                        Domain: {getOfficialDomainLabel(getOpportunityApplyUrl(selectedOpp))}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {mobileModalOpp && (
        <OpportunityModal
          opportunity={mobileModalOpp}
          onClose={() => setMobileModalOpp(null)}
          isBookmarked={bookmarkedList.some((b) => b.id === mobileModalOpp.id)}
          onToggleBookmark={handleToggleBookmark}
          trackedApplication={applications[mobileModalOpp.id]}
          onUpdateApplication={handleUpdateApplication}
          onFindTeam={(oppId) => router.push(`/tim?opportunityId=${encodeURIComponent(oppId)}`)}
        />
      )}

      <UsulPeluangModal
        isOpen={isUsulOpen}
        onClose={() => setIsUsulOpen(false)}
      />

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

export default function PeluangPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0C0D12] text-zinc-400 flex items-center justify-center text-xs">
          Memuat workspace peluang...
        </div>
      }
    >
      <PeluangContent />
    </Suspense>
  );
}
