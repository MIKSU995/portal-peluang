'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ExternalLink,
  Calendar,
  MapPin,
  Building2,
  CheckCircle2,
  Award,
  Bookmark,
  Share2,
  Check,
  CalendarPlus,
  FileText,
  CheckSquare,
  ClipboardList,
  Users,
  MessageCircle,
  BellPlus,
} from 'lucide-react';
import { WorkspaceShell } from '@/components/WorkspaceShell';
import { AuthModal } from '@/components/AuthModal';
import { LocationTrackerCard } from '@/components/LocationTrackerCard';
import { OpportunityReviewsCard } from '@/components/OpportunityReviewsCard';
import {
  TRACKER_STATUS_OPTIONS,
  TrackerStatus,
} from '@/components/ApplicationTrackerPanel';
import { useAuth } from '@/context/AuthContext';
import { usePortalData } from '@/lib/usePortalData';
import { triggerNotificationsRefresh } from '@/lib/notifications';
import {
  API_BASE_URL,
  OpportunityItem,
  SAMPLE_OPPORTUNITIES,
  getEducationLevelLabel,
  getOfficialDomainLabel,
  getOpportunityApplyUrl,
  getTrustStatusMeta,
  mapBackendOpportunity,
} from '@/lib/opportunities';

function formatDateId(dateStr: string) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export default function OpportunityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = typeof params?.slug === 'string' ? params.slug : '';
  const { user, token, isAuthModalOpen, openAuthModal, closeAuthModal } = useAuth();
  const {
    opportunities,
    bookmarkedList,
    applications,
    handleToggleBookmark,
    handleUpdateApplication,
  } = usePortalData();

  const [opp, setOpp] = useState<OpportunityItem | null>(() => {
    return (
      SAMPLE_OPPORTUNITIES.find((o) => o.slug === slug || o.id === slug) || null
    );
  });
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [trackerStatus, setTrackerStatus] = useState<TrackerStatus>('saved');
  const [trackerNotes, setTrackerNotes] = useState('');
  const [trackerSavedToast, setTrackerSavedToast] = useState(false);
  const [reminding, setReminding] = useState(false);
  const [reminded, setReminded] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let isMounted = true;
    async function fetchDetail() {
      setLoading(true);
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/v1/opportunities/${encodeURIComponent(slug)}`,
          { headers: { Accept: 'application/json' } }
        );
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json.data) {
            setOpp(mapBackendOpportunity(json.data));
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fallback ke daftar lokal
      }
      if (isMounted) {
        const localMatch =
          opportunities.find((o) => o.slug === slug || o.id === slug) ||
          SAMPLE_OPPORTUNITIES.find((o) => o.slug === slug || o.id === slug) ||
          null;
        if (localMatch) setOpp(localMatch);
        setLoading(false);
      }
    }
    fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [slug, opportunities]);

  useEffect(() => {
    if (!opp) return;
    const tracked = applications[opp.id];
    setTrackerStatus(tracked?.status || 'saved');
    setTrackerNotes(tracked?.notes || '');
  }, [opp, applications]);

  const shareUrl =
    typeof window !== 'undefined' && opp
      ? `${window.location.origin}/peluang/${opp.slug}`
      : '';

  const handleCopyShareLink = () => {
    if (!shareUrl || !navigator.clipboard) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappShareUrl = opp
    ? `https://wa.me/?text=${encodeURIComponent(
        `Cek peluang ini di KesempatanKita: ${opp.title} (${opp.organizer})\n${shareUrl}`
      )}`
    : '#';

  const generateGoogleCalendarUrl = (item: OpportunityItem) => {
    const targetDate = new Date(item.deadline);
    const title = encodeURIComponent(`[KesempatanKita] Tenggat: ${item.title}`);
    const details = encodeURIComponent(
      `Penyelenggara: ${item.organizer}\nKategori: ${item.category}\nTautan Portal: ${shareUrl}\nSumber Resmi: ${item.registrationUrl || item.link}`
    );
    const location = encodeURIComponent(item.location);
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    const dateFormatted = `${year}${month}${day}`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${dateFormatted}/${dateFormatted}`;
  };

  return (
    <WorkspaceShell
      bookmarkCount={bookmarkedList.length}
      trackerCount={Object.keys(applications).length}
      activeCategory={opp?.category}
      pageTitle={opp ? opp.title : 'Detail Peluang'}
      pageSubtitle={opp ? `${opp.category} • ${opp.organizer}` : 'Memuat informasi program'}
    >
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/peluang"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Direktori</span>
          </Link>

          {opp && (
            <div className="flex items-center gap-2">
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-emerald-400 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Bagikan ke WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200 pill-3d"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{copied ? 'Link Disalin!' : 'Salin Link'}</span>
              </button>
            </div>
          )}
        </div>

        {loading && !opp ? (
          <div className="card-3d border border-white/[0.08] rounded-2xl p-12 text-center text-xs text-zinc-400">
            Memuat detail peluang...
          </div>
        ) : !opp ? (
          <div className="card-3d border border-white/[0.08] rounded-2xl p-12 text-center space-y-4">
            <h2 className="text-lg font-bold text-zinc-100">Peluang Tidak Ditemukan</h2>
            <p className="text-xs text-zinc-400">
              Tautan peluang mungkin sudah kedaluwarsa atau tidak tersedia.
            </p>
            <Link
              href="/peluang"
              className="inline-block px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs btn-3d"
            >
              Jelajahi Peluang Aktif
            </Link>
          </div>
        ) : (
          <div className="card-3d border border-white/[0.09] rounded-2xl overflow-hidden">
            {/* Header Detail */}
            <div className="p-6 sm:p-8 border-b border-white/[0.08] bg-[#161922]/50 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-mono-num uppercase tracking-wider px-2.5 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/25 font-semibold">
                    {opp.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-white/[0.06] text-zinc-300 border border-white/[0.08] font-medium">
                    {getEducationLevelLabel(opp.targetEducation)}
                  </span>
                  {(() => {
                    const trust = getTrustStatusMeta(opp.trustStatus, opp.isVerified);
                    return (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded border font-medium ${trust.badgeClass}`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {trust.label}
                      </span>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleBookmark(opp)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 pill-3d ${
                    bookmarkedList.some((b) => b.id === opp.id)
                      ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                      : 'bg-[#11131A] border-white/[0.08] text-zinc-300 hover:text-white'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      bookmarkedList.some((b) => b.id === opp.id)
                        ? 'fill-amber-400 text-amber-400'
                        : ''
                    }`}
                  />
                  <span>
                    {bookmarkedList.some((b) => b.id === opp.id) ? 'Tersimpan' : 'Simpan'}
                  </span>
                </button>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-zinc-100 leading-snug">
                {opp.title}
              </h1>

              <p className="text-sm text-zinc-400 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-zinc-500" />
                <span>{opp.organizer}</span>
              </p>
            </div>

            {/* Body Detail */}
            <div className="p-6 sm:p-8 space-y-7">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                    Batas Pendaftaran
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    {formatDateId(opp.deadline)}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                    Lokasi
                  </span>
                  <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                    <span>{opp.location}</span>
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 block mb-1">
                    Benefit
                  </span>
                  <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                    <span>{opp.stipend || 'Sertifikat & Pengalaman'}</span>
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                  Ringkasan Program
                </h2>
                <div className="p-4 rounded-xl bg-[#161922] border border-white/[0.07] text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                  {opp.description}
                </div>
              </div>

              {opp.requirements && opp.requirements.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5 flex items-center gap-1.5">
                    <CheckSquare className="w-3.5 h-3.5 text-zinc-400" />
                    Kualifikasi &amp; Persyaratan
                  </h2>
                  <ul className="space-y-2">
                    {opp.requirements.map((req, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-zinc-300"
                      >
                        <span className="text-amber-400 font-bold mt-0.5">•</span>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pelacak Lokasi Tujuan */}
              <LocationTrackerCard
                opportunityId={opp.id}
                organizer={opp.organizer}
                location={opp.location}
              />

              {/* Pelacak Progres */}
              <div className="p-4 rounded-xl bg-[#161922] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                    <ClipboardList className="w-4 h-4 text-amber-400" />
                    Lacak Progres Pendaftaran
                  </h3>
                  {trackerSavedToast && (
                    <span className="text-[11px] font-medium text-emerald-400">
                      Tersimpan
                    </span>
                  )}
                </div>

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

                <div className="flex flex-col sm:flex-row gap-2">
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
                      handleUpdateApplication(opp.id, trackerStatus, trackerNotes);
                      setTrackerSavedToast(true);
                      setTimeout(() => setTrackerSavedToast(false), 2000);
                    }}
                    className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    {applications[opp.id] ? 'Perbarui Status' : 'Simpan ke Lamaran'}
                  </button>
                </div>
              </div>

              {/* Aksi Bawah */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={reminding}
                    onClick={async () => {
                      if (!token || !user) {
                        openAuthModal();
                        return;
                      }
                      setReminding(true);
                      try {
                        const parsed = new Date(opp.deadline);
                        const dueAt = Number.isNaN(parsed.getTime())
                          ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
                          : parsed.toISOString();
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
                          setReminded(true);
                          triggerNotificationsRefresh();
                        }
                      } catch {
                        // Ignore network error
                      } finally {
                        setReminding(false);
                      }
                    }}
                    className={`px-3.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      reminded
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                        : 'bg-[#161922] hover:bg-[#1D212D] border-white/[0.08] text-zinc-200'
                    }`}
                  >
                    <BellPlus className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {reminded
                        ? 'Pengingat Aktif'
                        : reminding
                        ? 'Menyimpan...'
                        : 'Ingatkan Deadline'}
                    </span>
                  </button>

                  <a
                    href={generateGoogleCalendarUrl(opp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-amber-400" />
                    <span>Simpan ke Kalender</span>
                  </a>

                  {(opp.category.toLowerCase() === 'kompetisi' ||
                    opp.category.toLowerCase() === 'mbkm') && (
                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/tim?opportunityId=${encodeURIComponent(opp.id)}`)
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
                    href={getOpportunityApplyUrl(opp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs inline-flex items-center gap-2 btn-3d"
                  >
                    <span>Daftar di Situs Resmi</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <span className="text-[10px] font-mono-num text-zinc-500">
                    Domain: {getOfficialDomainLabel(getOpportunityApplyUrl(opp))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {opp && <OpportunityReviewsCard slug={opp.slug || slug} />}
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
