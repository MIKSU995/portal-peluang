'use client';

import React from 'react';
import Link from 'next/link';
import {
  Briefcase,
  GraduationCap,
  Trophy,
  BookOpen,
  ClipboardList,
  Users,
  Bookmark,
  ShieldCheck,
  CalendarPlus,
} from 'lucide-react';

const TICKER_ITEMS = [
  {
    label: 'Portal Peluang Magang Industri & BUMN 2027',
    href: '/peluang?category=Magang',
    icon: Briefcase,
  },
  {
    label: 'Informasi Beasiswa Dalam & Luar Negeri',
    href: '/peluang?category=Beasiswa',
    icon: GraduationCap,
  },
  {
    label: 'Kompetisi Nasional PKM & GEMASTIK 2027',
    href: '/peluang?category=Kompetisi',
    icon: Trophy,
  },
  {
    label: 'Program MBKM & Sertifikasi Digital Komdigi',
    href: '/peluang?category=MBKM',
    icon: BookOpen,
  },
  {
    label: 'Pelacak Status Lamaran Pribadi (Lamaran Saya)',
    href: '/lamaran',
    icon: ClipboardList,
  },
  {
    label: 'Papan Cari Tim Lomba Lintas Jurusan',
    href: '/tim',
    icon: Users,
  },
  {
    label: 'Simpan Peluang Favorit dengan Bookmarks',
    href: '/peluang?bookmarks=1',
    icon: Bookmark,
  },
  {
    label: '100% Tautan Terverifikasi Portal Resmi & Google Calendar',
    href: '/peluang',
    icon: ShieldCheck,
  },
  {
    label: 'Pengingat Batas Waktu Pendaftaran Otomatis',
    href: '/peluang',
    icon: CalendarPlus,
  },
];

export const FeatureTicker: React.FC = () => {
  const repeatedItems = [...TICKER_ITEMS, ...TICKER_ITEMS];

  return (
    <div className="w-full border-b border-blue-900/40 bg-[#0C1329]/90 backdrop-blur-sm overflow-hidden ticker-wrapper">
      <div className="animate-ticker py-2.5 flex items-center">
        {repeatedItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <Link
              key={idx}
              href={item.href}
              className="inline-flex items-center gap-2 px-5 text-xs font-medium text-blue-100/80 hover:text-amber-300 transition-colors whitespace-nowrap group"
            >
              <Icon className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 group-hover:scale-110 transition-transform" />
              <span>{item.label}</span>
              <span className="ml-4 text-blue-800/80 select-none">•</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default FeatureTicker;
