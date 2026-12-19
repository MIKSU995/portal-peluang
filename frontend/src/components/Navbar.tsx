'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Bookmark,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Layers,
  Briefcase,
  GraduationCap,
  Trophy,
  BookOpen,
  ClipboardList,
  Users,
  Check,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { NotificationDropdown } from '@/components/NotificationDropdown';
import { AppNotification } from '@/types';

export interface NavbarProps {
  bookmarkCount?: number;
  isBookmarkView?: boolean;
  onBookmarkClick?: () => void;
  onSelectOpportunity?: (opportunityId: string) => void;
}

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Informasi Beasiswa: Columbia University SPS 2027',
    message: 'Ruang informasi beasiswa & studi pascasarjana luar negeri dibuka hingga 28 Feb 2027.',
    type: 'NEW',
    isRead: false,
    timestamp: 'Baru saja',
    opportunityId: 'beasiswa-lpdp-tahap-1-2027',
  },
  {
    id: 'notif-2',
    title: 'Program Baru: MAGENTA BUMN 2027',
    message: 'Kementerian BUMN & FHCI membuka pendaftaran magang mahasiswa di berbagai BUMN.',
    type: 'NEW',
    isRead: false,
    timestamp: '2 jam lalu',
    opportunityId: 'magenta-bumn-magang-mahasiswa-2027',
  },
  {
    id: 'notif-3',
    title: 'Peluang Terverifikasi: Program MBKM Kemdiktisaintek 2027',
    message: 'Portal informasi Merdeka Belajar Kampus Merdeka dengan konversi hingga 20 SKS.',
    type: 'INFO',
    isRead: true,
    timestamp: '1 hari lalu',
    opportunityId: 'msib-kampus-merdeka-2027',
  },
];

const OPPORTUNITY_ITEMS = [
  { id: 'Semua', label: 'Semua Peluang', icon: Layers },
  { id: 'Magang', label: 'Magang Kerja', icon: Briefcase },
  { id: 'Beasiswa', label: 'Beasiswa', icon: GraduationCap },
  { id: 'Kompetisi', label: 'Kompetisi / Lomba', icon: Trophy },
  { id: 'MBKM', label: 'Program MBKM', icon: BookOpen },
];

const FEATURE_ITEMS = [
  { id: '__TRACKER__', label: 'Lamaran Saya', icon: ClipboardList },
  { id: '__TEAMS__', label: 'Cari Tim Lomba', icon: Users },
];

export function Navbar({
  bookmarkCount: propCount,
  isBookmarkView,
  onBookmarkClick,
  onSelectOpportunity,
}: NavbarProps = {}) {
  const { user, logout, openAuthModal, token } = useAuth();
  const [localBookmarkCount, setLocalBookmarkCount] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>(DEFAULT_NOTIFICATIONS);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState('Semua');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateCount = () => {
      const saved = localStorage.getItem('kesempatankita_bookmarks');
      if (saved) {
        try {
          const list = JSON.parse(saved);
          setLocalBookmarkCount(Array.isArray(list) ? list.length : 0);
        } catch (e) {
          setLocalBookmarkCount(0);
        }
      } else {
        setLocalBookmarkCount(0);
      }
    };
    updateCount();
    window.addEventListener('storage', updateCount);
    return () => window.removeEventListener('storage', updateCount);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!token) return;
    async function fetchNotifications() {
      try {
        const res = await fetch('http://localhost:5000/api/v1/notifications', {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.data && Array.isArray(data.data) && data.data.length > 0) {
            setNotifications(data.data);
          }
        }
      } catch (err) {
        // Fallback ke notifikasi default
      }
    }
    fetchNotifications();
  }, [token]);

  const totalBookmarks = propCount !== undefined ? propCount : localBookmarkCount;

  const handleCategoryNav = (categoryId: string) => {
    setActiveMenuId(categoryId);
    setMenuOpen(false);
    if (categoryId === '__TRACKER__') {
      window.dispatchEvent(new CustomEvent('kesempatankita:switch-view', { detail: 'tracker' }));
    } else if (categoryId === '__TEAMS__') {
      window.dispatchEvent(new CustomEvent('kesempatankita:switch-view', { detail: 'teams' }));
    } else {
      window.dispatchEvent(new CustomEvent('kesempatankita:switch-view', { detail: 'opportunities' }));
      window.dispatchEvent(new CustomEvent('kesempatankita:select-category', { detail: categoryId }));
    }
    const el = document.getElementById('daftar-peluang');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const allMenuItems = [...OPPORTUNITY_ITEMS, ...FEATURE_ITEMS];
  const currentMenu = allMenuItems.find((item) => item.id === activeMenuId) || OPPORTUNITY_ITEMS[0];
  const CurrentIcon = currentMenu.icon;

  return (
    <header className="w-full border-b border-blue-900/50 bg-[#090E24]/95 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
        
        {/* ─── Brand Logo & Dropdown Navigasi ─── */}
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <Link href="/" className="flex items-center gap-3 group flex-shrink-0" title="Beranda KesempatanKita">
            <div className="w-10 h-10 rounded-xl bg-[#111936] border border-blue-800/60 p-1 flex items-center justify-center overflow-hidden shadow-sm group-hover:border-amber-400/60 transition-colors">
              <Image
                src="/kesempatankita-icon.png"
                alt="KesempatanKita"
                width={40}
                height={40}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-bold tracking-tight text-white leading-none whitespace-nowrap">
                Kesempatan<span className="text-amber-400">Kita</span>
              </span>
              <span className="text-[11px] font-medium text-blue-200/75 mt-1 leading-none hidden md:block whitespace-nowrap">
                Portal Peluang Mahasiswa
              </span>
            </div>
          </Link>

          {/* Dropdown Menu Navigasi */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="h-10 px-3.5 rounded-xl bg-[#111936] hover:bg-blue-900/40 border border-blue-800/70 text-xs font-semibold text-slate-100 flex items-center gap-2 whitespace-nowrap transition-colors shadow-sm"
            >
              <CurrentIcon className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span className="hidden sm:inline">{currentMenu.label}</span>
              <span className="sm:hidden">Menu</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-blue-200/70 transition-transform duration-150 ${
                  menuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {menuOpen && (
              <div className="absolute left-0 mt-2 w-60 rounded-2xl bg-[#111936] border border-blue-800/80 shadow-2xl overflow-hidden z-50 animate-in fade-in duration-150">
                <div className="p-2 space-y-1">
                  <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-300/60">
                    Kategori Peluang
                  </p>
                  {OPPORTUNITY_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeMenuId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleCategoryNav(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-amber-400/15 text-amber-300'
                            : 'text-slate-200 hover:bg-blue-900/40 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-blue-300/70'}`} />
                          <span>{item.label}</span>
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-amber-400" />}
                      </button>
                    );
                  })}

                  <div className="my-1.5 border-t border-blue-900/60" />

                  <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-300/60">
                    Fitur Mahasiswa
                  </p>
                  {FEATURE_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeMenuId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleCategoryNav(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-amber-400/15 text-amber-300'
                            : 'text-slate-200 hover:bg-blue-900/40 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-blue-300/70'}`} />
                          <span>{item.label}</span>
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── Menu Aksi Kanan ─── */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
          
          <NotificationDropdown
            notifications={notifications}
            onMarkAsRead={(id) => {
              setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
              );
            }}
            onMarkAllAsRead={() => {
              setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            }}
            onClearNotifications={() => {
              setNotifications([]);
            }}
            onSelectNotification={(oppId) => {
              if (onSelectOpportunity && oppId) {
                onSelectOpportunity(oppId);
              } else {
                const el = document.getElementById('daftar-peluang');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          />

          {/* Tombol Bookmarks */}
          {onBookmarkClick ? (
            <button
              onClick={onBookmarkClick}
              className={`h-10 px-3.5 rounded-xl transition-all flex items-center gap-2 text-xs font-semibold border whitespace-nowrap ${
                isBookmarkView
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                  : 'bg-[#111936] hover:bg-blue-900/40 text-slate-200 border-blue-800/70'
              }`}
              title="Peluang Tersimpan"
            >
              <div className="relative">
                <Bookmark className={`w-4 h-4 ${isBookmarkView ? 'fill-emerald-400 text-emerald-400' : 'text-slate-400'}`} />
                {totalBookmarks > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 font-bold text-[9px] w-3.5 h-3.5 rounded-full flex items-center justify-center">
                    {totalBookmarks}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline">Bookmarks</span>
            </button>
          ) : (
            <button
              onClick={() => {
                window.dispatchEvent(new CustomEvent('kesempatankita:toggle-bookmarks'));
                const el = document.getElementById('daftar-peluang');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="h-10 px-3.5 rounded-xl bg-[#111936] hover:bg-blue-900/40 text-slate-200 border border-blue-800/70 transition-all flex items-center gap-2 text-xs font-semibold whitespace-nowrap"
              title="Peluang Tersimpan"
            >
              <div className="relative">
                <Bookmark className="w-4 h-4 text-slate-400" />
                {totalBookmarks > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 font-bold text-[9px] w-3.5 h-3.5 rounded-full flex items-center justify-center">
                    {totalBookmarks}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline">Bookmarks</span>
            </button>
          )}

          {/* Status Login / Masuk Akun */}
          {user ? (
            <div className="flex items-center gap-2">
              <div className="h-10 flex items-center gap-2 bg-[#111936] border border-blue-800/70 pl-2 pr-3 rounded-xl">
                <div className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 font-bold flex items-center justify-center text-xs">
                  {user.name ? user.name[0].toUpperCase() : 'M'}
                </div>
                <span className="text-xs font-semibold text-slate-200 max-w-[110px] truncate hidden sm:inline">
                  {user.name}
                </span>
              </div>

              <button
                onClick={logout}
                className="h-10 w-10 flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-950/40 rounded-xl transition-colors border border-blue-800/70 hover:border-red-900/60"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="h-10 flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold px-4 rounded-xl text-xs shadow-sm transition-colors whitespace-nowrap"
            >
              <UserIcon className="w-4 h-4" />
              <span>Masuk / Daftar</span>
            </button>
          )}

        </div>

      </div>
    </header>
  );
}

export default Navbar;
