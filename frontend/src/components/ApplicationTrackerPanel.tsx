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
  CheckSquare,
  Square,
  ChevronDown,
} from 'lucide-react';
import { OpportunityItem, getOpportunityApplyUrl } from '@/lib/opportunities';
import { useAuth } from '@/context/AuthContext';
import { Tilt3D } from '@/components/Tilt3D';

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
  const { user } = useAuth();
  const [expandedChecklists, setExpandedChecklists] = React.useState<Record<string, boolean>>({});
  const [checkedMap, setCheckedMap] = React.useState<Record<string, Record<number, boolean>>>({});

  const trackedEntries = Object.values(applications)
    .map((app) => ({
      app,
      opp: opportunities.find((o) => o.id === app.opportunityId),
    }))
    .filter((entry): entry is { app: TrackedApplication; opp: OpportunityItem } => Boolean(entry.opp));

  React.useEffect(() => {
    if (!user?.id || typeof window === 'undefined') {
      setCheckedMap({});
      return;
    }
    const next: Record<string, Record<number, boolean>> = {};
    for (const { opp } of trackedEntries) {
      const raw = localStorage.getItem(`kesempatankita_checklist_${user.id}_${opp.id}`);
      if (raw) {
        try {
          next[opp.id] = JSON.parse(raw);
        } catch {}
      }
    }
    setCheckedMap(next);
  }, [user?.id, trackedEntries.length]);

  const toggleChecklistItem = (oppId: string, idx: number) => {
    if (!user?.id) return;
    setCheckedMap((prev) => {
      const oppChecks = { ...(prev[oppId] || {}), [idx]: !prev[oppId]?.[idx] };
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          `kesempatankita_checklist_${user.id}_${oppId}`,
          JSON.stringify(oppChecks)
        );
      }
      return { ...prev, [oppId]: oppChecks };
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono-num text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
            TRACKER LAMARAN
          </span>
          <h2 className="text-lg font-bold text-zinc-100 mt-1">
            Lamaran &amp; Pendaftaran Saya ({trackedEntries.length})
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Klik tahap progres pada kartu untuk memperbarui status pendaftaran Anda secara instan.
          </p>
        </div>

        <button
          onClick={onBackToAll}
          className="px-4 py-2 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200 flex items-center gap-1.5 self-start sm:self-auto transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Eksplorasi Peluang
        </button>
      </div>

      {/* Ringkasan Tahap Progres */}
      {trackedEntries.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {TRACKER_STATUS_OPTIONS.map((stage) => {
            const count = trackedEntries.filter((e) => e.app.status === stage.value).length;
            return (
              <div
                key={stage.value}
                className="p-3 rounded-xl card-3d border border-white/[0.08] flex items-center justify-between"
              >
                <span className="text-[11px] font-medium text-zinc-400 flex items-center gap-1.5 truncate">
                  {stage.icon}
                  <span className="truncate">{stage.label}</span>
                </span>
                <span className="font-mono-num text-xs font-bold text-zinc-100">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {trackedEntries.length === 0 ? (
        <div className="bg-[#11131A] border border-white/[0.08] rounded-2xl p-12 text-center max-w-lg mx-auto">
          <div className="w-11 h-11 rounded-xl bg-[#161922] border border-white/[0.08] text-amber-400 flex items-center justify-center mx-auto mb-3">
            <ClipboardList className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-zinc-100 mb-1">
            Belum Ada Peluang yang Dilacak
          </h3>
          <p className="text-xs text-zinc-400 mb-5 leading-relaxed">
            Buka peluang di workspace lalu simpan status pada bagian <strong>Lacak Progres Pendaftaran</strong> untuk memantau progres Anda.
          </p>
          <button
            onClick={onBackToAll}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs rounded-lg transition-colors"
          >
            Jelajahi Peluang Aktif
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trackedEntries.map(({ app, opp }) => {
            const statusCfg =
              TRACKER_STATUS_OPTIONS.find((s) => s.value === app.status) ||
              TRACKER_STATUS_OPTIONS[0];

            return (
              <Tilt3D key={opp.id} maxTilt={3}>
              <div
                className="bg-[#11131A] card-3d border border-white/[0.09] rounded-2xl p-5 flex flex-col justify-between gap-4 h-full"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono-num text-[11px] font-semibold text-amber-400 uppercase tracking-wider">
                        {opp.category} • {opp.organizer}
                      </span>
                      <h3
                        onClick={() => onOpenDetails(opp)}
                        className="text-sm font-bold text-zinc-100 hover:text-amber-300 cursor-pointer mt-1 leading-snug"
                      >
                        {opp.title}
                      </h3>
                    </div>

                    <button
                      onClick={() => onRemove(opp.id)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Hapus dari pelacak"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-400">
                    <span className="font-mono-num inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                      {opp.deadline}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${statusCfg.badgeClass}`}>
                      {statusCfg.icon}
                      {statusCfg.label}
                    </span>
                  </div>

                  {app.notes && (
                    <div className="p-3 rounded-xl bg-[#161922] border border-white/[0.06] text-xs text-zinc-300">
                      <span className="text-[10px] font-semibold text-zinc-500 uppercase block mb-0.5">
                        Catatan:
                      </span>
                      {app.notes}
                    </div>
                  )}

                  {/* Checklist Persiapan Berkas Interaktif */}
                  {(() => {
                    const checklistItems =
                      opp.requirements && opp.requirements.length > 0
                        ? opp.requirements
                        : [
                            'CV / Resume Terbaru',
                            'Transkrip Nilai / Rapor Terakhir',
                            'Surat Pengantar / Rekomendasi Resmi',
                          ];
                    const oppChecks = checkedMap[opp.id] || {};
                    const doneCount = checklistItems.filter((_, i) => oppChecks[i]).length;
                    const isExpanded = Boolean(expandedChecklists[opp.id]);

                    return (
                      <div className="rounded-xl bg-[#161922] border border-white/[0.07] overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedChecklists((prev) => ({
                              ...prev,
                              [opp.id]: !prev[opp.id],
                            }))
                          }
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.02] transition-colors"
                        >
                          <span className="text-xs font-medium text-zinc-200 flex items-center gap-2">
                            <CheckCircle2
                              className={`w-3.5 h-3.5 ${
                                doneCount === checklistItems.length
                                  ? 'text-emerald-400'
                                  : 'text-amber-400'
                              }`}
                            />
                            <span>Checklist Berkas</span>
                            <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300">
                              {doneCount}/{checklistItems.length}
                            </span>
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {isExpanded && (
                          <div className="px-3.5 pb-3 pt-1.5 border-t border-white/[0.06] space-y-2">
                            {checklistItems.map((req, idx) => {
                              const checked = Boolean(oppChecks[idx]);
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => toggleChecklistItem(opp.id, idx)}
                                  className="w-full flex items-start gap-2 text-left text-xs group"
                                >
                                  {checked ? (
                                    <CheckSquare className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                                  ) : (
                                    <Square className="w-4 h-4 text-zinc-500 group-hover:text-amber-400 flex-shrink-0 mt-0.5" />
                                  )}
                                  <span
                                    className={`leading-relaxed ${
                                      checked
                                        ? 'line-through text-zinc-500'
                                        : 'text-zinc-300 group-hover:text-zinc-100'
                                    }`}
                                  >
                                    {req}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="pt-3 border-t border-white/[0.06] space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {TRACKER_STATUS_OPTIONS.map((opt) => {
                      const active = app.status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onUpdateStatus(opp.id, opt.value, app.notes)}
                          className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                            active
                              ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                              : 'bg-[#0C0D12] border-white/[0.06] text-zinc-500 hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={() => onOpenDetails(opp)}
                      className="px-3 py-1.5 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] text-xs font-medium text-zinc-200"
                    >
                      Detail
                    </button>
                    <a
                      href={getOpportunityApplyUrl(opp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-semibold btn-3d"
                    >
                      <span>Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
              </Tilt3D>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ApplicationTrackerPanel;
