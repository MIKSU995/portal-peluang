'use client';

import React from 'react';
import {
  Calendar, Bookmark, CheckCircle2,
  Award, Briefcase, BookOpen,
  Flame, ChevronRight, Trophy, MapPin, Building2
} from 'lucide-react';
import { OpportunityItem } from '@/app/page';

interface OpportunityCardProps {
  opportunity: OpportunityItem;
  onBookmarkToggle?: (item: OpportunityItem) => void;
  onOpenDetails?: (opportunity: OpportunityItem) => void;
  isBookmarked?: boolean;
}

function getDaysLeft(deadline: string) {
  const target = new Date(deadline).getTime();
  const now = Date.now();
  if (isNaN(target)) return 0;
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

interface CategoryStyle {
  badge: string;
  icon: React.ReactNode;
  label: string;
}

const CATEGORY_CONFIG: Record<string, CategoryStyle> = {
  MAGANG: {
    badge: 'bg-blue-950/70 text-blue-300 border-blue-800/60',
    icon: <Briefcase className="w-3.5 h-3.5 mr-1 text-blue-400" />,
    label: 'Magang',
  },
  BEASISWA: {
    badge: 'bg-purple-950/70 text-purple-300 border-purple-800/60',
    icon: <Award className="w-3.5 h-3.5 mr-1 text-purple-400" />,
    label: 'Beasiswa',
  },
  LOMBA: {
    badge: 'bg-amber-950/70 text-amber-300 border-amber-800/60',
    icon: <Trophy className="w-3.5 h-3.5 mr-1 text-amber-400" />,
    label: 'Kompetisi',
  },
  KOMPETISI: {
    badge: 'bg-amber-950/70 text-amber-300 border-amber-800/60',
    icon: <Trophy className="w-3.5 h-3.5 mr-1 text-amber-400" />,
    label: 'Kompetisi',
  },
  MBKM: {
    badge: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60',
    icon: <BookOpen className="w-3.5 h-3.5 mr-1 text-emerald-400" />,
    label: 'MBKM',
  },
};

export const OpportunityCard: React.FC<OpportunityCardProps> = ({
  opportunity: opp,
  onBookmarkToggle,
  onOpenDetails,
  isBookmarked = false,
}) => {
  const daysLeft = getDaysLeft(opp.deadline);
  
  const normalizedCategory = (opp.category || '').toString().toUpperCase();
  const catCfg: CategoryStyle = CATEGORY_CONFIG[normalizedCategory] || CATEGORY_CONFIG.MAGANG;
  
  const rewardText = opp.stipend || '';
  const isOfficialVerified = opp.verified || opp.isVerified;

  const deadlineBadge = (() => {
    if (daysLeft < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900 text-slate-500 border border-slate-800">
          <Calendar className="w-3 h-3" />
          Ditutup
        </span>
      );
    }
    if (daysLeft <= 3) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-950/80 text-red-300 border border-red-800 animate-pulse">
          <Flame className="w-3 h-3 fill-red-400 text-red-400" />
          H-{daysLeft} (Mendesak)
        </span>
      );
    }
    if (daysLeft <= 7) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-950/70 text-amber-300 border border-amber-800/70">
          <Calendar className="w-3 h-3" />
          H-{daysLeft} Tersisa
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-900 text-slate-400 border border-slate-800">
        <Calendar className="w-3 h-3" />
        H-{daysLeft}
      </span>
    );
  })();

  return (
    <div
      onClick={() => onOpenDetails && onOpenDetails(opp)}
      className="bg-[#111936] rounded-2xl border border-blue-900/50 hover:border-amber-400/50 shadow-lg hover:shadow-2xl transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer group hover:-translate-y-0.5"
    >
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Header Badges + Bookmark Button */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${catCfg.badge}`}>
                {catCfg.icon}
                {catCfg.label}
              </span>

              {isOfficialVerified && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-medium bg-emerald-950/70 text-emerald-400 border border-emerald-800/60">
                  <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-400" />
                  Resmi
                </span>
              )}
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onBookmarkToggle && onBookmarkToggle(opp);
              }}
              className={`p-2 rounded-xl transition-colors ${
                isBookmarked
                  ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-700'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
              }`}
              title={isBookmarked ? 'Hapus Bookmark' : 'Simpan Peluang'}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-emerald-400 text-emerald-400' : ''}`} />
            </button>
          </div>

          {/* Title & Organizer */}
          <h3 className="text-base font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-2 leading-snug mb-1.5">
            {opp.title}
          </h3>
          <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mb-3">
            <Building2 className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
            <span className="truncate">{opp.organizer || opp.company}</span>
            <span className="text-slate-700">•</span>
            <MapPin className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
            <span className="truncate">{opp.location}</span>
          </p>

          {/* Short Description */}
          <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed mb-4">
            {opp.description}
          </p>
        </div>

        {/* Benefit pill if available */}
        {rewardText && (
          <div className="mb-4 py-1.5 px-3 rounded-xl bg-slate-900/80 border border-slate-800/90 flex items-center gap-2">
            <Award className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <span className="text-xs font-semibold text-slate-200 truncate">
              {rewardText}
            </span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-5 py-3.5 bg-[#0C1329] border-t border-blue-900/40 flex items-center justify-between text-xs">
        <div>{deadlineBadge}</div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetails && onOpenDetails(opp);
          }}
          className="inline-flex items-center gap-1 font-semibold text-blue-200 group-hover:text-amber-400 transition-colors text-xs"
        >
          <span>Detail</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default OpportunityCard;
