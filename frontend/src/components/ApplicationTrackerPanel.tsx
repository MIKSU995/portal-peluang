'use client';

import React from 'react';
import {
  ClipboardList,
  Trash2,
  ExternalLink,
  Calendar,
  CheckCircle2,
  Clock,
  Send,
  MessageSquare,
  Award,
  ArrowLeft,
} from 'lucide-react';
import { OpportunityItem } from '@/app/page';

export type TrackerStatus = 'saved' | 'preparing' | 'applied' | 'interview' | 'accepted';

export interface TrackedApplication {
  opportunityId: string;
  status: TrackerStatus;
  notes?: string;
  updatedAt?: string;
}

export const TRACKER_STATUS_OPTIONS: {
  value: TrackerStatus;
  label: string;
  badgeClass: string;
  icon: React.ReactNode;
}[] = [
  {
    value: 'saved',
    label: 'Disimpan',
    badgeClass: 'bg-slate-800 text-slate-200 border-slate-700',
    icon: <Clock className="w-3.5 h-3.5 text-slate-300" />,
  },
  {
    value: 'preparing',
    label: 'Siapkan Berkas',
    badgeClass: 'bg-amber-950/70 text-amber-300 border-amber-700/70',
    icon: <ClipboardList className="w-3.5 h-3.5 text-amber-400" />,
  },
  {
    value: 'applied',
    label: 'Sudah Daftar',
    badgeClass: 'bg-blue-950/70 text-blue-300 border-blue-700/70',
    icon: <Send className="w-3.5 h-3.5 text-blue-400" />,
  },
  {
    value: 'interview',
    label: 'Wawancara / Seleksi',
    badgeClass: 'bg-purple-950/70 text-purple-300 border-purple-700/70',
    icon: <MessageSquare className="w-3.5 h-3.5 text-purple-400" />,
  },
  {
    value: 'accepted',
    label: 'Diterima',
    badgeClass: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/70',
    icon: <Award className="w-3.5 h-3.5 text-emerald-400" />,
  },
];

interface ApplicationTrackerPanelProps {
  opportunities: OpportunityItem[];
  applications: Record<string, TrackedApplication>;
  onUpdateStatus: (opportunityId: string, status: TrackerStatus, notes?: string) => void;
  onRemove: (opportunityId: string) => void;
  onOpenDetails: (opp: OpportunityItem) => void;
  onBackToAll: () => void;
}

export const ApplicationTrackerPanel: React.FC<ApplicationTrackerPanelProps> = ({
  opportunities,
  applications,
  onUpdateStatus,
  onRemove,
  onOpenDetails,
  onBackToAll,
}) => {
  const trackedEntries = Object.values(applications)
    .map((app) => ({
      app,
      opp: opportunities.find((o) => o.id === app.opportunityId),
    }))
    .filter((entry): entry is { app: TrackedApplication; opp: OpportunityItem } => Boolean(entry.opp));

  return (
    <div className="space-y-6">
      <div className="bg-[#111936] border border-blue-900/50 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold mb-1">
            <ClipboardList className="w-4 h-4" />
            <span>Pelacak Progres Pendaftaran</span>
          </div>
          <h2 className="text-lg font-bold text-white">
            Lamaran & Pendaftaran Saya ({trackedEntries.length})
          </h2>
          <p className="text-xs text-blue-200/75 mt-0.5">
            Pantau status persiapan berkas hingga tahap seleksi untuk setiap peluang yang Anda ikuti.
          </p>
        </div>

        <button
          onClick={onBackToAll}
          className="px-4 py-2 rounded-xl bg-[#0C1329] hover:bg-blue-900/40 border border-blue-900/60 text-xs font-semibold text-blue-200 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Semua Peluang
        </button>
      </div>

      {trackedEntries.length === 0 ? (
        <div className="bg-[#111936] border border-blue-900/50 rounded-3xl p-12 text-center max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#0C1329] border border-blue-900/60 text-amber-400 flex items-center justify-center mx-auto mb-3">
            <ClipboardList className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">
            Belum Ada Peluang yang Dilacak
          </h3>
          <p className="text-xs text-blue-200/70 mb-5 leading-relaxed">
            Buka detail peluang mana saja lalu pilih status pada bagian <strong>Lacak Pendaftaran</strong> untuk mulai memantau progres Anda.
          </p>
          <button
            onClick={onBackToAll}
            className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl transition-colors"
          >
            Jelajahi Peluang Aktif
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trackedEntries.map(({ app, opp }) => {
            const statusCfg =
              TRACKER_STATUS_OPTIONS.find((s) => s.value === app.status) ||
              TRACKER_STATUS_OPTIONS[0];

            return (
              <div
                key={opp.id}
                className="bg-[#111936] border border-blue-900/50 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-lg"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">
                        {opp.category} • {opp.organizer}
                      </span>
                      <h3
                        onClick={() => onOpenDetails(opp)}
                        className="text-base font-bold text-white hover:text-amber-300 cursor-pointer mt-1 leading-snug"
                      >
                        {opp.title}
                      </h3>
                    </div>

                    <button
                      onClick={() => onRemove(opp.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/40 transition-colors"
                      title="Hapus dari pelacak"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-blue-200/75">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-400" />
                      Batas: {opp.deadline}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusCfg.badgeClass}`}>
                      {statusCfg.icon}
                      {statusCfg.label}
                    </span>
                  </div>

                  {app.notes && (
                    <div className="p-3 rounded-xl bg-[#0C1329] border border-blue-900/40 text-xs text-slate-300">
                      <span className="text-[10px] font-semibold text-blue-300/70 uppercase block mb-0.5">
                        Catatan:
                      </span>
                      {app.notes}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-blue-900/40 flex flex-wrap items-center justify-between gap-3">
                  <select
                    value={app.status}
                    onChange={(e) =>
                      onUpdateStatus(opp.id, e.target.value as TrackerStatus, app.notes)
                    }
                    className="py-1.5 px-3 rounded-lg bg-[#0C1329] border border-blue-900/60 text-xs font-semibold text-white focus:outline-none focus:border-amber-400"
                  >
                    {TRACKER_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        Status: {opt.label}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenDetails(opp)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                    >
                      Detail
                    </button>
                    <a
                      href={opp.registrationUrl || opp.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
                    >
                      <span>Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ApplicationTrackerPanel;
