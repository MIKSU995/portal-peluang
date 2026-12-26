'use client';

import React, { useState, useEffect } from 'react';
import {
  X, ExternalLink, Calendar, MapPin, Building2,
  CheckCircle2, Award, Bookmark, Share2, Check,
  CalendarPlus, FileText, CheckSquare, ClipboardList, Users
} from 'lucide-react';
import { OpportunityItem } from '@/app/page';
import {
  TRACKER_STATUS_OPTIONS,
  TrackedApplication,
  TrackerStatus,
} from '@/components/ApplicationTrackerPanel';
import { LocationTrackerCard } from '@/components/LocationTrackerCard';
import { getOfficialDomainLabel, getOpportunityApplyUrl } from '@/lib/opportunities';

interface OpportunityModalProps {
  opportunity: OpportunityItem | null;
  onClose: () => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (item: OpportunityItem) => void;
  trackedApplication?: TrackedApplication;
  onUpdateApplication?: (opportunityId: string, status: TrackerStatus, notes?: string) => void;
  onFindTeam?: (opportunityId: string) => void;
}

export const OpportunityModal: React.FC<OpportunityModalProps> = ({
  opportunity: opp,
  onClose,
  isBookmarked,
  onToggleBookmark,
  trackedApplication,
  onUpdateApplication,
  onFindTeam,
}) => {
  const [copied, setCopied] = useState(false);
  const [trackerStatus, setTrackerStatus] = useState<TrackerStatus>(
    trackedApplication?.status || 'saved'
  );
  const [trackerNotes, setTrackerNotes] = useState(trackedApplication?.notes || '');
  const [trackerSavedToast, setTrackerSavedToast] = useState(false);

  useEffect(() => {
    setTrackerStatus(trackedApplication?.status || 'saved');
    setTrackerNotes(trackedApplication?.notes || '');
    setTrackerSavedToast(false);
  }, [opp?.id, trackedApplication]);

  if (!opp) return null;

  const rewardText = opp.stipend || 'Sertifikat & Pengalaman Industri';
  const targetDate = new Date(opp.deadline);
  const diffDays = Math.ceil((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  const generateGoogleCalendarUrl = () => {
    const title = encodeURIComponent(`[KesempatanKita] Tenggat: ${opp.title}`);
    const details = encodeURIComponent(
      `Penyelenggara: ${opp.organizer || opp.company}\nKategori: ${opp.category}\nTautan Resmi: ${opp.registrationUrl || opp.link}\n\nDeskripsi:\n${opp.description}`
    );
    const location = encodeURIComponent(opp.location);
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    const dateFormatted = `${year}${month}${day}`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${dateFormatted}/${dateFormatted}`;
  };

  const shareUrl =
    typeof window !== 'undefined' && opp.slug
      ? `${window.location.origin}/peluang/${opp.slug}`
      : opp.registrationUrl || opp.link;

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in-up"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card-3d border border-white/[0.1] rounded-t-2xl sm:rounded-2xl w-full max-w-2xl max-h-[88vh] sm:max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-zinc-100"
      >
        {/* Header Modal */}
        <div className="p-4 sm:p-6 border-b border-white/[0.08] flex items-start justify-between gap-3 bg-[#161922]/60">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2 text-xs">
              <span className="font-mono-num uppercase tracking-wider px-2.5 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/25 font-semibold">
                {opp.category}
              </span>
              {(opp.verified || opp.isVerified) && (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Sumber Resmi Terverifikasi
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-zinc-100 leading-snug">
              {opp.title}
            </h2>
            <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-1.5">
              <Building2 className="w-3.5 h-3.5 text-zinc-500" />
              <span>{opp.organizer || opp.company}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm text-zinc-300">
          {/* Quick Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                Batas Pendaftaran
              </span>
              <span className="font-mono-num text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                {diffDays > 0 ? `${opp.deadline} (${diffDays}h)` : opp.deadline}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                Lokasi
              </span>
              <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                <span className="truncate">{opp.location}</span>
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#161922] border border-white/[0.07] pill-3d">
              <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block mb-1">
                Benefit
              </span>
              <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5 truncate">
                <Award className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span className="truncate">{rewardText}</span>
              </span>
            </div>
          </div>

          {/* Deskripsi */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-zinc-400" />
              Ringkasan Program
            </h4>
            <div className="text-xs sm:text-sm text-zinc-300 leading-relaxed bg-[#161922] border border-white/[0.07] p-4 rounded-xl whitespace-pre-line">
              {opp.description}
            </div>
          </div>

          {/* Persyaratan */}
          {opp.requirements && opp.requirements.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-zinc-400" />
                Kualifikasi &amp; Persyaratan
              </h4>
              <ul className="space-y-2">
                {opp.requirements.map((req, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-zinc-300">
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
            organizer={opp.organizer || opp.company}
            location={opp.location}
            compact
          />

          {/* Pelacak Progres dengan Pill Interaktif */}
          {onUpdateApplication && (
            <div className="p-4 rounded-xl bg-[#161922] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-amber-400" />
                  Lacak Progres Pendaftaran
                </h4>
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
                    onUpdateApplication(opp.id, trackerStatus, trackerNotes);
                    setTrackerSavedToast(true);
                    setTimeout(() => setTrackerSavedToast(false), 2000);
                  }}
                  className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {trackedApplication ? 'Perbarui Status' : 'Simpan ke Lamaran'}
                </button>
              </div>
            </div>
          )}

          {onFindTeam &&
            (opp.category.toLowerCase() === 'kompetisi' ||
              opp.category.toLowerCase() === 'lomba' ||
              opp.category.toLowerCase() === 'mbkm') && (
              <div className="p-4 rounded-xl bg-[#161922] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-amber-400" />
                    Butuh Rekan Satu Tim?
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Cari rekan lintas jurusan atau buat ajakan tim untuk program ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onFindTeam(opp.id);
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-zinc-100 font-semibold text-xs flex-shrink-0 transition-colors"
                >
                  Buka Cari Tim
                </button>
              </div>
            )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-white/[0.08] bg-[#161922]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <a
              href={generateGoogleCalendarUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#11131A] hover:bg-white/[0.06] text-zinc-200 border border-white/[0.08] transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Kalender</span>
            </a>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#11131A] hover:bg-white/[0.06] text-zinc-200 border border-white/[0.08] transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5 text-zinc-400" />}
              <span>{copied ? 'Disalin' : 'Bagikan'}</span>
            </button>

            <a
              href={`/peluang/${opp.slug}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#11131A] hover:bg-white/[0.06] text-zinc-200 border border-white/[0.08] transition-colors"
            >
              <span>Halaman Penuh</span>
            </a>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onToggleBookmark && (
              <button
                type="button"
                onClick={() => onToggleBookmark(opp)}
                className={`p-2.5 sm:p-2 rounded-lg border transition-colors ${
                  isBookmarked
                    ? 'bg-amber-400/15 text-amber-300 border-amber-400/40'
                    : 'bg-[#11131A] text-zinc-400 border-white/[0.08] hover:text-white'
                }`}
                title={isBookmarked ? 'Hapus Bookmark' : 'Simpan Bookmark'}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
              </button>
            )}

            <a
              href={getOpportunityApplyUrl(opp)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial justify-center inline-flex items-center gap-2 px-4 py-2.5 sm:py-2 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-zinc-950 btn-3d"
            >
              <span>Daftar ({getOfficialDomainLabel(getOpportunityApplyUrl(opp))})</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OpportunityModal;
