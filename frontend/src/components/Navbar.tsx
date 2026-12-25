'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bookmark,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Layers,
  ClipboardList,
  Users,
  ArrowUpRight,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { NotificationDropdown } from '@/components/NotificationDropdown';
import {
  fetchUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATIONS_REFRESH_EVENT,
} from '@/lib/notifications';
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
    title: 'Program MBKM Kemdiktisaintek 2027',
    message: 'Portal informasi Merdeka Belajar Kampus Merdeka dengan konversi hingga 20 SKS.',
    type: 'INFO',
    isRead: true,
    timestamp: '1 hari lalu',
    opportunityId: 'msib-kampus-merdeka-2027',
  },
];

export function Navbar({ onSelectOpportunity }: NavbarProps = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, logout, openAuthModal } = useAuth();
  const [localBookmarkCount, setLocalBookmarkCount] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>(DEFAULT_NOTIFICATIONS);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token) {
      setNotifications(DEFAULT_NOTIFICATIONS);
      return;
    }

    let active = true;
    const loadNotifications = () => {
      fetchUserNotifications(token)
        .then((items) => {
          if (active) setNotifications(items);
        })
        .catch(() => {});
    };

    loadNotifications();
    window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, loadNotifications);
    return () => {
      active = false;
      window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, loadNotifications);
    };
  }, [token]);

  useEffect(() => {
    const updateCount = () => {
      const saved = localStorage.getItem('kesempatankita_bookmarks');
      if (saved) {
        try {
          const list = JSON.parse(saved);
          setLocalBookmarkCount(Array.isArray(list) ? list.length : 0);
        } catch {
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

  // Pada halaman Workspace (/peluang, /lamaran, /tim, /profil, /pengingat), navigasi ditangani oleh Sidebar kiri
  const isWorkspaceRoute =
    pathname.startsWith('/peluang') ||
    pathname.startsWith('/lamaran') ||
    pathname.startsWith('/tim') ||
    pathname.startsWith('/profil') ||
    pathname.startsWith('/pengingat');

  if (isWorkspaceRoute) {
    return null;
  }

  return (
    <header className="w-full border-b border-white/[0.08] bg-[#0C0D12]/90 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 group flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#161922] border border-white/[0.1] p-1 flex items-center justify-center overflow-hidden">
            <Image
              src="/kesempatankita-icon.png"
              alt="KesempatanKita"
              width={32}
              height={32}
              className="w-full h-full object-contain"
              priority
            />
          </div>
          <span className="text-base font-bold tracking-tight text-zinc-100">
            Kesempatan<span className="text-amber-400">Kita</span>
          </span>
        </Link>

        {/* Link Navigasi Teks Bersih */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400">
          <Link href="/peluang" className="hover:text-zinc-100 transition-colors">
            Direktori Peluang
          </Link>
          <Link href="/lamaran" className="hover:text-zinc-100 transition-colors">
            Lamaran Saya
          </Link>
          <Link href="/tim" className="hover:text-zinc-100 transition-colors">
            Cari Tim
          </Link>
        </nav>

        {/* Aksi Kanan */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <NotificationDropdown
            notifications={notifications}
            onMarkAsRead={(id) => {
              setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
              );
              if (token) {
                markNotificationRead(id, token).catch(() => {});
              }
            }}
            onMarkAllAsRead={() => {
              setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
              if (token) {
                markAllNotificationsRead(token).catch(() => {});
              }
            }}
            onClearNotifications={() => setNotifications([])}
            onSelectNotification={(target) => {
              if (target?.startsWith('/')) {
                router.push(target);
              } else if (onSelectOpportunity && target) {
                onSelectOpportunity(target);
              } else {
                router.push('/peluang');
              }
            }}
          />

          <Link
            href="/peluang?bookmarks=1"
            className="h-9 px-3 rounded-lg bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] pill-3d text-xs font-medium text-zinc-200 flex items-center gap-2 transition-colors"
          >
            <Bookmark className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Tersimpan</span>
            {localBookmarkCount > 0 && (
              <span className="font-mono-num text-[11px] text-amber-400 font-semibold">
                {localBookmarkCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="h-9 flex items-center gap-2 bg-[#161922] hover:bg-[#1D212D] border border-white/[0.08] pl-2 pr-3 rounded-lg transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-amber-400 text-zinc-950 font-bold flex items-center justify-center text-[11px] overflow-hidden shrink-0">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name || 'Foto Profil'}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : user.name ? (
                    user.name[0].toUpperCase()
                  ) : (
                    'M'
                  )}
                </div>
                <span className="text-xs font-medium text-zinc-200 max-w-[100px] truncate hidden sm:inline">
                  {user.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#161922] border border-white/[0.1] shadow-2xl overflow-hidden z-50">
                  <div className="px-3.5 py-2.5 border-b border-white/[0.06]">
                    <p className="text-xs font-semibold text-zinc-100 truncate">{user.name}</p>
                    <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
                  </div>
                  <div className="p-1.5 space-y-0.5 text-xs">
                    <Link
                      href="/peluang"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                    >
                      <Layers className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Workspace Peluang</span>
                    </Link>
                    <Link
                      href="/lamaran"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                    >
                      <ClipboardList className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Lamaran Saya</span>
                    </Link>
                    <Link
                      href="/tim"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                    >
                      <Users className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Cari Tim Lomba</span>
                    </Link>
                    <Link
                      href="/pengingat"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                    >
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Pengingat Deadline</span>
                    </Link>
                    <Link
                      href="/profil"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-amber-400" />
                      <span>Profil Mahasiswa</span>
                    </Link>

                    {(user as any)?.role === 'ADMIN' && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-amber-400 hover:bg-amber-400/10 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Panel Admin</span>
                      </Link>
                    )}

                    <div className="my-1 border-t border-white/[0.06]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="h-9 flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold px-3.5 rounded-lg text-xs btn-3d"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Masuk</span>
              <ArrowUpRight className="w-3.5 h-3.5 hidden sm:inline" />
            </button>
          )}
        </div>

      </div>
    </header>
  );
}

export default Navbar;