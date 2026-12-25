'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Layers,
  Bookmark,
  ClipboardList,
  Users,
  Briefcase,
  GraduationCap,
  Trophy,
  BookOpen,
  Home,
  LogOut,
  User as UserIcon,
  Menu,
  X,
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

const WORKSPACE_NOTIFICATIONS: AppNotification[] = [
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
];

interface WorkspaceShellProps {
  children: React.ReactNode;
  bookmarkCount?: number;
  trackerCount?: number;
  activeCategory?: string;
  isBookmarkView?: boolean;
  pageTitle?: string;
  pageSubtitle?: string;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  children,
  bookmarkCount = 0,
  trackerCount = 0,
  activeCategory,
  isBookmarkView = false,
  pageTitle,
  pageSubtitle,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, logout, openAuthModal } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(WORKSPACE_NOTIFICATIONS);

  useEffect(() => {
    if (!token) {
      setNotifications(WORKSPACE_NOTIFICATIONS);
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

  const mainLinks = [
    {
      label: 'Semua Peluang',
      href: '/peluang',
      icon: Layers,
      active: pathname === '/peluang' && !isBookmarkView && (!activeCategory || activeCategory === 'Semua'),
    },
    {
      label: 'Tersimpan',
      href: '/peluang?bookmarks=1',
      icon: Bookmark,
      count: bookmarkCount,
      active: pathname === '/peluang' && isBookmarkView,
    },
    {
      label: 'Lamaran Saya',
      href: '/lamaran',
      icon: ClipboardList,
      count: trackerCount,
      active: pathname === '/lamaran',
    },
    {
      label: 'Pengingat Deadline',
      href: '/pengingat',
      icon: Clock,
      active: pathname === '/pengingat',
    },
    {
      label: 'Cari Tim Lomba',
      href: '/tim',
      icon: Users,
      active: pathname === '/tim',
    },
    {
      label: 'Profil Mahasiswa',
      href: '/profil',
      icon: UserIcon,
      active: pathname === '/profil',
    },

    // <-- Tambahkan ini:
    ...(user?.role === 'ADMIN'
      ? [
          {
            label: 'Panel Admin',
            href: '/admin',
            icon: ShieldCheck,
            active: pathname === '/admin',
          },
        ]
      : []),
  ];

  const categoryLinks = [
    { id: 'Magang', label: 'Magang Kerja', href: '/peluang?category=Magang', icon: Briefcase },
    { id: 'Beasiswa', label: 'Beasiswa', href: '/peluang?category=Beasiswa', icon: GraduationCap },
    { id: 'Kompetisi', label: 'Kompetisi', href: '/peluang?category=Kompetisi', icon: Trophy },
    { id: 'MBKM', label: 'Program MBKM', href: '/peluang?category=MBKM', icon: BookOpen },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-1">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#161922] border border-white/[0.1] p-1 flex items-center justify-center">
              <Image
                src="/kesempatankita-icon.png"
                alt="KesempatanKita"
                width={32}
                height={32}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="text-sm font-bold text-zinc-100 block leading-none">
                Kesempatan<span className="text-amber-400">Kita</span>
              </span>
              <span className="text-[10px] text-zinc-500 font-mono-num mt-1 block leading-none">
                WORKSPACE
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Menu Utama */}
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
            Menu Utama
          </p>
          {mainLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  item.active
                    ? 'bg-amber-400/12 text-amber-300 border border-amber-400/30 pill-3d'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${item.active ? 'text-amber-400' : 'text-zinc-500'}`} />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300">
                    {item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Kategori Cepat */}
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
            Kategori
          </p>
          {categoryLinks.map((cat) => {
            const Icon = cat.icon;
            const active =
              pathname === '/peluang' &&
              !isBookmarkView &&
              activeCategory?.toLowerCase() === cat.id.toLowerCase();
            return (
              <Link
                key={cat.id}
                href={cat.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-white/[0.07] text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-zinc-500'}`} />
                <span>{cat.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Footer Sidebar: Beranda & Akun */}
      <div className="space-y-2 pt-4 border-t border-white/[0.07]">
        <Link
          href="/"
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition-colors"
        >
          <Home className="w-4 h-4 text-zinc-500" />
          <span>Halaman Beranda</span>
        </Link>

        {user ? (
          <div className="p-2.5 rounded-xl bg-[#161922] border border-white/[0.08] flex items-center justify-between gap-2">
            <Link href="/profil" className="flex items-center gap-2.5 min-w-0 flex-1 group">
              <div className="w-7 h-7 rounded-full bg-amber-400 text-zinc-950 font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name || 'Foto Profil'}
                    className="w-full h-full object-cover"
                  />
                ) : user.name ? (
                  user.name[0].toUpperCase()
                ) : (
                  'M'
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-100 group-hover:text-amber-300 truncate transition-colors">
                  {user.name}
                </p>
                <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={openAuthModal}
            className="w-full py-2.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-2 btn-3d"
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>Masuk / Daftar</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0C0D12] text-zinc-100 flex">
      {/* Sidebar Desktop Tetap */}
      <aside className="hidden lg:block w-64 flex-shrink-0 border-r border-white/[0.08] bg-[#11131A] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Drawer Sidebar Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#11131A] border-r border-white/[0.08] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Konten Utama Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Bar */}
        <div className="h-14 border-b border-white/[0.08] bg-[#0C0D12]/90 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-[#161922] border border-white/[0.08] text-zinc-300"
              aria-label="Buka Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              {pageTitle && (
                <h1 className="text-sm font-semibold text-zinc-100 truncate">
                  {pageTitle}
                </h1>
              )}
              {pageSubtitle && (
                <p className="text-[11px] text-zinc-500 truncate hidden sm:block">
                  {pageSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-zinc-400">
            <span className="font-mono-num text-[11px] px-2.5 py-1 rounded-md bg-[#161922] border border-white/[0.06] hidden sm:inline">
              Periode 2027
            </span>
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
                } else {
                  router.push('/peluang');
                }
              }}
            />
          </div>
        </div>

        <div className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

export default WorkspaceShell;
