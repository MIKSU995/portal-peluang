import { API_BASE_URL } from '@/lib/opportunities';
import type { AppNotification } from '@/types';

export const NOTIFICATIONS_REFRESH_EVENT = 'kesempatankita:notifications-refresh';

export function triggerNotificationsRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NOTIFICATIONS_REFRESH_EVENT));
  }
}

function formatRelativeTimestamp(dateInput?: string | Date): string {
  if (!dateInput) return 'Baru saja';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Baru saja';

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} menit lalu`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;

  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function mapBackendNotification(item: any): AppNotification {
  const rawType = String(item?.type || 'INFO').toUpperCase();
  const mappedType: AppNotification['type'] =
    rawType === 'DEADLINE_REMINDER' || rawType === 'DEADLINE'
      ? 'DEADLINE_REMINDER'
      : rawType === 'NEW'
      ? 'NEW'
      : rawType === 'UPDATE'
      ? 'UPDATE'
      : rawType === 'REMINDER'
      ? 'REMINDER'
      : 'INFO';

  return {
    id: String(item.id),
    type: mappedType,
    isRead: Boolean(item.isRead),
    title: String(item.title || 'Notifikasi'),
    message: String(item.message || ''),
    opportunityId: item.opportunityId || null,
    linkUrl: item.linkUrl || null,
    timestamp: formatRelativeTimestamp(item.createdAt),
  };
}

export async function fetchUserNotifications(token: string): Promise<AppNotification[]> {
  const res = await fetch(`${API_BASE_URL}/api/v1/notifications`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const json = await res.json();
  const list = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
  return list.map(mapBackendNotification);
}

export async function markNotificationRead(id: string, token: string): Promise<void> {
  await fetch(`${API_BASE_URL}/api/v1/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function markAllNotificationsRead(token: string): Promise<void> {
  await fetch(`${API_BASE_URL}/api/v1/notifications/read-all`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
