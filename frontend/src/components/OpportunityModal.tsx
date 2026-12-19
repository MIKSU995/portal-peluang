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

  const rewardText = opp.stipend || 'Tersedia Sertifikat & Pengalaman Industri';

  // Perhitungan H-x batas waktu
  const targetDate = new Date(opp.deadline);
  const now = new Date();
  const diffDays = Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  // Pembuat Link Google Calendar Otomatis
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

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(opp.registrationUrl || opp.link || window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#131B2E] border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 text-slate-100"
      >
        {/* Header Modal */}
        <div className="p-6 border-b border-slate-800 flex items-start justify-between gap-4 bg-slate-900/80">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-lg text-xs font-bold bg-slate-800 text-slate-200 border border-slate-700">
                {opp.category}
              </span>
              {(opp.verified || opp.isVerified) && (
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-950/70 text-emerald-400 border border-emerald-800/60 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Sumber Resmi Terverifikasi
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">
              {opp.title}
            </h2>
            <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mt-1.5">
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span>{opp.organizer || opp.company}</span>
              <span className="text-slate-600">•</span>
              <span>{opp.type || 'Peluang Mahasiswa'}</span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm text-slate-300">
          
          {/* Quick Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Batas Pendaftaran
              </span>
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-400" />
                {diffDays > 0 ? `H-${diffDays} (${opp.deadline})` : opp.deadline}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Lokasi / Penempatan
              </span>
              <span className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                <MapPin className="w-4 h-4 text-blue-400" />
                {opp.location}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Benefit / Uang Saku
              </span>
              <span className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                <Award className="w-4 h-4 text-amber-400" />
                {rewardText}
              </span>
            </div>
          </div>

          {/* Deskripsi */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-emerald-400" />
              Tentang Program
            </h4>
            <div className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-slate-900/80 border border-slate-800 p-4 rounded-2xl whitespace-pre-line">
              {opp.description}
            </div>
          </div>

          {/* Persyaratan */}
          {opp.requirements && opp.requirements.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-emerald-400" />
                Kualifikasi & Persyaratan
              </h4>
              <ul className="space-y-2">
                {opp.requirements.map((req, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
                    <span className="w-4 h-4 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800/80 flex items-center justify-center flex-shrink-0 mt-0.5 text-[10px] font-bold">
                      ✓
                    </span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Pelacak Progres & Cari Tim */}
          {onUpdateApplication && (
            <div className="p-4 rounded-2xl bg-[#0C1329] border border-blue-900/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4" />
                  Lacak Progres Pendaftaran Saya
                </h4>
                {trackerSavedToast && (
                  <span className="text-[11px] font-semibold text-emerald-400">
                    ✓ Tersimpan
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={trackerStatus}
                  onChange={(e) => setTrackerStatus(e.target.value as TrackerStatus)}
                  className="px-3 py-2 rounded-xl bg-[#111936] border border-blue-900/60 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
                >
                  {TRACKER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateApplication(opp.id, trackerStatus, trackerNotes);
                    setTrackerSavedToast(true);
                    setTimeout(() => setTrackerSavedToast(false), 2000);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors"
                >
                  {trackedApplication ? 'Perbarui Status Tracker' : 'Simpan ke Lamaran Saya'}
                </button>
              </div>

              <input
                type="text"
                placeholder="Catatan pribadi (misal: deadline upload CV, nama dosen pembimbing)..."
                value={trackerNotes}
                onChange={(e) => setTrackerNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#111936] border border-blue-900/60 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          )}

          {onFindTeam &&
            (opp.category.toLowerCase() === 'kompetisi' ||
              opp.category.toLowerCase() === 'lomba' ||
              opp.category.toLowerCase() === 'mbkm') && (
              <div className="p-4 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-amber-400" />
                    Butuh Rekan Satu Tim?
                  </p>
                  <p className="text-[11px] text-blue-100/80 mt-0.5">
                    Lihat daftar mahasiswa yang mencari anggota tim atau buat ajakan tim untuk program ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onFindTeam(opp.id);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex-shrink-0"
                >
                  Buka Cari Tim
                </button>
              </div>
            )}
         </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {/* Google Calendar */}
            <a
              href={generateGoogleCalendarUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors shadow-sm"
            >
              <CalendarPlus className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Simpan ke Kalender</span>
            </a>

            {/* Bagikan */}
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors shadow-sm"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-slate-400" />}
              <span>{copied ? 'Tersalin!' : 'Bagikan'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Bookmark */}
            {onToggleBookmark && (
              <button
                onClick={() => onToggleBookmark(opp)}
                className={`p-2.5 rounded-xl border transition-colors ${
                  isBookmarked
                    ? 'bg-emerald-950/80 text-emerald-400 border-emerald-700'
                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                }`}
                title={isBookmarked ? 'Hapus Bookmark' : 'Simpan Bookmark'}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-emerald-400 text-emerald-400' : ''}`} />
              </button>
            )}

            {/* Link Pendaftaran Resmi */}
            <a
              href={opp.registrationUrl || opp.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md transition-all hover:scale-[1.01]"
            >
              <span>Kunjungi Portal Resmi</span>
              <ExternalLink className="w-4 h-4 text-slate-950" />
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};

export default OpportunityModal;
