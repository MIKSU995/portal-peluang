// backend/src/services/reminderSync.service.ts
import { OpportunityStatus, TrustStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { sendDeadlineReminderEmail } from './email.service';

export { prisma };
export const MAX_REMIND_HOURS = 720; // Maksimal 30 hari sebelum tenggat
const BOOKMARK_WINDOW_MS = 3 * 24 * 60 * 60 * 1000; // H-3
const SYNC_COOLDOWN_MS = 15_000;
const recentUserSyncAt = new Map<string, number>();

function formatWib(date: Date): string {
  return `${new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date)} WIB`;
}

function buildTimingLine(dueAt: Date, now: Date): string {
  const diffMs = dueAt.getTime() - now.getTime();

  if (diffMs <= 0) {
    return `Tenggat telah lewat (${formatWib(dueAt)}).`;
  }
  if (diffMs < 60 * 60 * 1000) {
    return `Kurang dari 1 jam lagi (${formatWib(dueAt)}).`;
  }
  if (diffMs < 24 * 60 * 60 * 1000) {
    const hours = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1000)));
    return `Sisa sekitar ${hours} jam lagi (${formatWib(dueAt)}).`;
  }
  const days = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  return `Sisa sekitar ${days} hari lagi (${formatWib(dueAt)}).`;
}

function safeOpportunityLink(slug: string): string | null {
  const candidate = `/peluang/${slug}`;
  return candidate.length <= 191 ? candidate : null;
}

async function syncDueCustomReminders(
  userId?: string
): Promise<{ scanned: number; notified: number }> {
  const now = new Date();
  const lookaheadLimit = new Date(now.getTime() + MAX_REMIND_HOURS * 60 * 60 * 1000);

  const candidates = await prisma.deadlineReminder.findMany({
    where: {
      ...(userId ? { userId } : {}),
      isCompleted: false,
      isNotified: false,
      dueAt: { lte: lookaheadLimit },
    },
    include: {
      opportunity: { select: { id: true, title: true, slug: true } },
      user: { select: { email: true, name: true } },
    },
    take: userId ? 100 : 200,
    orderBy: { dueAt: 'asc' },
  });

  let notified = 0;

  for (const item of candidates) {
    const triggerAtMs = item.dueAt.getTime() - item.remindBeforeHours * 60 * 60 * 1000;
    if (triggerAtMs > now.getTime()) continue;

    const claimed = await prisma.deadlineReminder.updateMany({
      where: { id: item.id, isNotified: false, isCompleted: false },
      data: { isNotified: true },
    });
    if (claimed.count === 0) continue;

    const label =
      item.type === 'ASSIGNMENT' && item.courseName
        ? `[${item.courseName}] ${item.title}`
        : item.title;
    const prefix =
      item.dueAt.getTime() <= now.getTime() ? 'Deadline Terlewat' : 'Pengingat Deadline';
    const notifTitle = `${prefix}: ${label}`.slice(0, 191);

    const parts = [buildTimingLine(item.dueAt, now)];
    if (item.notes) parts.push(`Catatan: ${item.notes}`);

    try {
      const linkUrl = item.opportunity ? safeOpportunityLink(item.opportunity.slug) : null;
      await prisma.notification.create({
        data: {
          userId: item.userId,
          type: 'DEADLINE_REMINDER',
          title: notifTitle,
          message: parts.join(' '),
          opportunityId: item.opportunityId,
          linkUrl,
        },
      });
      notified += 1;

      if (item.user?.email) {
        sendDeadlineReminderEmail({
          to: item.user.email,
          recipientName: item.user.name,
          title: notifTitle,
          message: parts.join(' '),
          linkUrl: linkUrl || '/pengingat',
        }).catch(() => {});
      }
    } catch (err) {
      await prisma.deadlineReminder
        .update({ where: { id: item.id }, data: { isNotified: false } })
        .catch(() => {});
      throw err;
    }
  }

  return { scanned: candidates.length, notified };
}

async function syncDueBookmarkDeadlines(
  userId?: string
): Promise<{ scanned: number; notified: number }> {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + BOOKMARK_WINDOW_MS);

  const bookmarks = await prisma.bookmark.findMany({
    where: {
      ...(userId ? { userId } : {}),
      hasNotifiedDeadline: false,
      opportunity: {
        status: OpportunityStatus.ACTIVE,
        trustStatus: { not: TrustStatus.FLAGGED_FISHY },
        deadline: { gt: now, lte: windowEnd },
      },
    },
    include: {
      opportunity: { select: { id: true, title: true, slug: true, deadline: true } },
      user: { select: { email: true, name: true } },
    },
    take: userId ? 100 : 200,
  });

  let notified = 0;

  for (const bookmark of bookmarks) {
    const claimed = await prisma.bookmark.updateMany({
      where: { id: bookmark.id, hasNotifiedDeadline: false },
      data: { hasNotifiedDeadline: true },
    });
    if (claimed.count === 0) continue;

    const notifTitle = `Mendekati Deadline: ${bookmark.opportunity.title}`.slice(0, 191);

    try {
      const linkUrl = safeOpportunityLink(bookmark.opportunity.slug);
      const message = `Peluang yang kamu simpan akan segera ditutup. ${buildTimingLine(
        bookmark.opportunity.deadline,
        now
      )}`;
      await prisma.notification.create({
        data: {
          userId: bookmark.userId,
          type: 'DEADLINE',
          title: notifTitle,
          message,
          opportunityId: bookmark.opportunityId,
          linkUrl,
        },
      });
      notified += 1;

      if (bookmark.user?.email) {
        sendDeadlineReminderEmail({
          to: bookmark.user.email,
          recipientName: bookmark.user.name,
          title: notifTitle,
          message,
          linkUrl,
        }).catch(() => {});
      }
    } catch (err) {
      await prisma.bookmark
        .update({ where: { id: bookmark.id }, data: { hasNotifiedDeadline: false } })
        .catch(() => {});
      throw err;
    }
  }

  return { scanned: bookmarks.length, notified };
}

async function runSync(userId?: string) {
  if (userId) {
    const now = Date.now();
    const last = recentUserSyncAt.get(userId) || 0;
    if (now - last < SYNC_COOLDOWN_MS) {
      return {
        scanned: 0,
        notified: 0,
        reminders: { scanned: 0, notified: 0 },
        bookmarks: { scanned: 0, notified: 0 },
        cached: true,
      };
    }
    recentUserSyncAt.set(userId, now);
  }

  const [reminders, bookmarks] = await Promise.all([
    syncDueCustomReminders(userId),
    syncDueBookmarkDeadlines(userId),
  ]);

  return {
    scanned: reminders.scanned + bookmarks.scanned,
    notified: reminders.notified + bookmarks.notified,
    reminders,
    bookmarks,
  };
}

export const syncDueRemindersForUser = (userId: string) => runSync(userId);
export const dispatchAllDueReminders = () => runSync(undefined);