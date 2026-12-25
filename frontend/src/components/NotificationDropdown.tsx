'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Flame,
  Sparkles,
  CheckCheck,
  Clock,
  Trash2,
  ExternalLink,
  Info,
} from 'lucide-react';
import { AppNotification as NotificationItem } from '@/types';

interface NotificationDropdownProps {
  notifications: NotificationItem[];
  onMarkAsRead?: (id: string) => void;
  onMarkRead?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onMarkAllRead?: () => void;
  onClearAll?: () => void;
  onClearNotifications?: () => void;
  onSelectNotification?: (opportunityId?: string) => void;
  onNavigateNotification?: (opportunityId: string) => void;
}

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  notifications = [],
  onMarkAsRead,
  onMarkRead,
  onMarkAllAsRead,
  onMarkAllRead,
  onClearAll,
  onClearNotifications,
  onSelectNotification,
  onNavigateNotification,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleMarkAsRead = (id: string) => {
    if (onMarkAsRead) onMarkAsRead(id);
    else if (onMarkRead) onMarkRead(id);
  };

  const handleMarkAllAsRead = () => {
    if (onMarkAllAsRead) onMarkAllAsRead();
    else if (onMarkAllRead) onMarkAllRead();
  };

  const handleClearAll = () => {
    if (onClearAll) onClearAll();
    else if (onClearNotifications) onClearNotifications();
  };

  const handleSelectNotification = (opportunityId?: string) => {
    if (!opportunityId) return;
    if (onSelectNotification) onSelectNotification(opportunityId);
    else if (onNavigateNotification) onNavigateNotification(opportunityId);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.isRead;
    return true;
  });

  const getNotificationIcon = (type: NotificationItem['type'] | string) => {
    switch (type) {
      case 'DEADLINE':
      case 'DEADLINE_REMINDER':
        return (
          <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center flex-shrink-0">
            <Flame className="w-4 h-4" />
          </div>
        );
      case 'NEW':
        return (
          <div className="w-8 h-8 rounded-lg bg-amber-400/10 border border-amber-400/20 text-amber-400 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        );
      case 'REMINDER':
        return (
          <div className="w-8 h-8 rounded-lg bg-amber-400/10 border border-amber-400/20 text-amber-300 flex items-center justify-center flex-shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] text-zinc-300 flex items-center justify-center flex-shrink-0">
            <Info className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Buka Notifikasi"
        className="relative h-9 w-9 flex items-center justify-center rounded-lg bg-[#161922] hover:bg-[#1D212D] text-zinc-300 hover:text-white border border-white/[0.08] pill-3d"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-bold text-zinc-950 font-mono-num">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 card-3d rounded-xl shadow-2xl border border-white/[0.1] z-50 overflow-hidden animate-fade-in-up">
          {/* Header Popover */}
          <div className="p-3.5 border-b border-white/[0.07] bg-[#161922]/60">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  Notifikasi
                </h4>
                {unreadCount > 0 && (
                  <span className="font-mono-num px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 text-[10px] font-semibold">
                    {unreadCount} baru
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="text-[11px] font-medium text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Tandai dibaca</span>
                </button>
              )}
            </div>

            <div className="flex gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  activeTab === 'all'
                    ? 'bg-zinc-100 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                }`}
              >
                Semua ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('unread')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  activeTab === 'unread'
                    ? 'bg-zinc-100 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                }`}
              >
                Belum Dibaca ({unreadCount})
              </button>
            </div>
          </div>

          {/* List Item Notifikasi */}
          <div className="max-h-[340px] overflow-y-auto divide-y divide-white/[0.06]">
            {filteredNotifications.length > 0 ? (
              filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => {
                    if (!notif.isRead) handleMarkAsRead(notif.id);
                    const target = notif.linkUrl || notif.opportunityId;
                    if (target) {
                      handleSelectNotification(target);
                      setIsOpen(false);
                    }
                  }}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                    notif.isRead
                      ? 'hover:bg-white/[0.03] opacity-75'
                      : 'bg-amber-400/[0.03] hover:bg-amber-400/[0.06]'
                  }`}
                >
                  {getNotificationIcon(notif.type)}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <p className="text-xs font-semibold text-zinc-100 truncate">
                        {notif.title}
                      </p>
                      {!notif.isRead && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-1.5">
                      {notif.message}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500">
                      <span className="font-mono-num">
                        {notif.timestamp || (notif as unknown as { createdAt?: string }).createdAt || ''}
                      </span>
                      {(notif.linkUrl || notif.opportunityId) && (
                        <span className="text-amber-400 font-medium inline-flex items-center gap-0.5">
                          Buka <ExternalLink className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-10 px-4 text-center">
                <Bell className="w-6 h-6 text-zinc-600 mx-auto mb-2" />
                <p className="text-xs text-zinc-400">
                  Tidak ada notifikasi {activeTab === 'unread' ? 'belum dibaca' : ''}
                </p>
              </div>
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-2 border-t border-white/[0.07] bg-[#161922]/50 text-center">
              <button
                type="button"
                onClick={handleClearAll}
                className="text-[11px] font-medium text-zinc-500 hover:text-red-400 transition-colors flex items-center justify-center gap-1.5 w-full py-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Bersihkan Notifikasi</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
