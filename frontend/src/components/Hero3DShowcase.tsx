'use client';

import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Calendar,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { OpportunityItem } from '@/lib/opportunities';

interface Hero3DShowcaseProps {
  opportunities: OpportunityItem[];
  onSelectOpportunity: (opp: OpportunityItem) => void;
}

export const Hero3DShowcase: React.FC<Hero3DShowcaseProps> = ({
  opportunities,
  onSelectOpportunity,
}) => {
  const spotlights = opportunities.slice(0, 4);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (spotlights.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % spotlights.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [spotlights.length, isPaused]);

  const activeOpp = spotlights[activeIndex] || opportunities[0];
  if (!activeOpp) return null;

  return (
    <div
      className="relative perspective-stage py-4 sm:py-6 flex items-center justify-center"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Cincin Orbit 3D Halus di Latar Belakang */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="w-[340px] h-[340px] sm:w-[400px] sm:h-[400px] rounded-full border border-amber-400/20 animate-orbit-3d" />
      </div>

      {/* Panggung 3D Bergerak Otomatis */}
      <div className="relative w-full max-w-md preserve-3d animate-hero-3d">
        
        {/* Lapisan Kedalaman 3D Belakang (Depth Card 2) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-3xl bg-[#0D1633]/60 border border-blue-800/30"
          style={{ transform: 'translateZ(-60px) translateY(18px) scale(0.92)' }}
        />

        {/* Lapisan Kedalaman 3D Tengah (Depth Card 1) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-3xl bg-[#101B3D]/80 border border-blue-700/40 shadow-xl"
          style={{ transform: 'translateZ(-30px) translateY(9px) scale(0.96)' }}
        />

        {/* Kartu Utama 3D */}
        <div className="relative rounded-3xl bg-gradient-to-br from-[#142047] via-[#111936] to-[#0C1329] border border-blue-700/50 p-6 sm:p-7 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.7)] preserve-3d">
          
          {/* Floating 3D Badge di Sudut Atas */}
          <div className="flex items-center justify-between gap-2 mb-5 preserve-3d">
            <span className="px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/35 text-[11px] font-semibold inline-flex items-center gap-1.5 animate-badge-3d">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>{activeOpp.category}</span>
            </span>

            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Terverifikasi</span>
            </span>
          </div>

          {/* Konten Kartu */}
          <div
            key={activeOpp.id}
            className="space-y-3 min-h-[124px] animate-fade-in-up"
          >
            <p className="text-[11px] font-medium text-blue-200/65 truncate">
              {activeOpp.organizer}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-white leading-snug line-clamp-2">
              {activeOpp.title}
            </h2>
            <p className="text-xs text-blue-100/70 line-clamp-2 leading-relaxed">
              {activeOpp.description}
            </p>
          </div>

          {/* Info Ringkas */}
          <div className="mt-5 pt-4 border-t border-blue-900/50 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-200/75">
            <span className="inline-flex items-center gap-1.5 truncate max-w-[180px]">
              <MapPin className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              <span className="truncate">{activeOpp.location}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              <span>{activeOpp.deadline}</span>
            </span>
          </div>

          {/* Navigasi Slide & Tombol Detail */}
          <div className="mt-5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {spotlights.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Lihat sorotan ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? 'w-6 bg-amber-400'
                      : 'w-1.5 bg-blue-700/60 hover:bg-blue-500'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => onSelectOpportunity(activeOpp)}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md transition-colors"
            >
              <span>Buka Peluang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero3DShowcase;
