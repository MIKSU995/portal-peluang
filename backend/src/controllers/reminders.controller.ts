// backend/src/controllers/reminders.controller.ts
import { Request, Response } from 'express';
import { ReminderType } from '@prisma/client';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import {
  prisma,
  MAX_REMIND_HOURS,
  syncDueRemindersForUser,
  dispatchAllDueReminders,
} from '../services/reminderSync.service';

const VALID_REMINDER_TYPES = new Set<string>(['OPPORTUNITY', 'ASSIGNMENT', 'OTHER']);

function parseRemindHours(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === '') return 24;
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > MAX_REMIND_HOURS) return null;
  return num;
}

const opportunitySummarySelect = {
  id: true,
  title: true,
  slug: true,
  organizer: true,
  category: true,
  deadline: true,
  officialApplyUrl: true,
  sourceUrl: true,
};

// GET /api/v1/reminders?type=ASSIGNMENT|OPPORTUNITY|OTHER&completed=true|false&upcomingDays=7
export const getReminders = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    // Sinkronisasi pengingat jatuh tempo ke tabel Notification secara otomatis (aman untuk Vercel)
    await syncDueRemindersForUser(userId).catch((err) => {
      console.error('syncDueRemindersForUser error:', err);
    });

    const { type, completed, upcomingDays } = req.query;
    const where: any = { userId };

    if (type && VALID_REMINDER_TYPES.has(String(type).toUpperCase())) {
      where.type = String(type).toUpperCase() as ReminderType;
    }

    if (completed === 'true') where.isCompleted = true;
    else if (completed === 'false') where.isCompleted = false;

    if (upcomingDays !== undefined) {
      const days = parseInt(String(upcomingDays), 10);
      if (!isNaN(days) && days > 0) {
        where.dueAt = { lte: new Date(Date.now() + days * 24 * 60 * 60 * 1000) };
      }
    }

    const isUnfiltered = !type && completed === undefined && upcomingDays === undefined;

    const reminders = await prisma.deadlineReminder.findMany({
      where,
      orderBy: [{ isCompleted: 'asc' }, { dueAt: 'asc' }],
      include: {
        opportunity: { select: opportunitySummarySelect },
      },
    });

    const allForSummary = isUnfiltered
      ? reminders
      : await prisma.deadlineReminder.findMany({
          where: { userId },
          select: { dueAt: true, isCompleted: true },
        });

    const nowMs = Date.now();
    const in24hMs = nowMs + 24 * 60 * 60 * 1000;
    const summary = {
      total: allForSummary.length,
      active: 0,
      completed: 0,
      overdue: 0,
      dueWithin24h: 0,
    };

    for (const r of allForSummary) {
      if (r.isCompleted) {
        summary.completed += 1;
        continue;
      }
      summary.active += 1;
      const dueMs = r.dueAt.getTime();
      if (dueMs < nowMs) summary.overdue += 1;
      else if (dueMs <= in24hMs) summary.dueWithin24h += 1;
    }

    return res.status(200).json({
      status: 'success',
      data: reminders,
      meta: { summary },
    });
  } catch (error) {
    console.error('getReminders error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil daftar pengingat' });
  }
};

// POST /api/v1/reminders
export const createReminder = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const body = req.body ?? {};
    const rawType = String(body.type || 'ASSIGNMENT').toUpperCase();
    if (!VALID_REMINDER_TYPES.has(rawType)) {
      return res.status(400).json({
        status: 'error',
        message: 'Tipe pengingat harus OPPORTUNITY, ASSIGNMENT, atau OTHER.',
      });
    }
    const type = rawType as ReminderType;

    const opportunityId = body.opportunityId ? String(body.opportunityId).trim() : null;
    let linkedOpportunity: { id: string; title: string; deadline: Date } | null = null;

    if (opportunityId) {
      linkedOpportunity = await prisma.opportunity.findUnique({
        where: { id: opportunityId },
        select: { id: true, title: true, deadline: true },
      });
      if (!linkedOpportunity) {
        return res.status(404).json({ status: 'error', message: 'Peluang yang dirujuk tidak ditemukan.' });
      }
    }

    const rawTitle = String(body.title || '').trim();
    const title = rawTitle || (linkedOpportunity ? `Deadline: ${linkedOpportunity.title}`.slice(0, 191) : '');
    if (!title) {
      return res.status(400).json({ status: 'error', message: 'Judul pengingat wajib diisi.' });
    }
    if (title.length > 191) {
      return res.status(400).json({ status: 'error', message: 'Judul pengingat maksimal 191 karakter.' });
    }

    const courseName = body.courseName ? String(body.courseName).trim() : null;
    if (courseName && courseName.length > 120) {
      return res.status(400).json({ status: 'error', message: 'Nama mata kuliah maksimal 120 karakter.' });
    }

    const notes = body.notes ? String(body.notes).trim() : null;

    const dueAt = body.dueAt
      ? new Date(body.dueAt)
      : linkedOpportunity
        ? new Date(linkedOpportunity.deadline)
        : null;

    if (!dueAt || isNaN(dueAt.getTime())) {
      return res.status(400).json({ status: 'error', message: 'Tanggal tenggat (dueAt) wajib diisi dan valid.' });
    }

    const remindBeforeHours = parseRemindHours(body.remindBeforeHours);
    if (remindBeforeHours === null) {
      return res.status(400).json({
        status: 'error',
        message: `remindBeforeHours harus bilangan bulat antara 1 sampai ${MAX_REMIND_HOURS} jam.`,
      });
    }

    const created = await prisma.deadlineReminder.create({
      data: {
        userId,
        opportunityId: linkedOpportunity?.id ?? null,
        type,
        title,
        courseName,
        notes,
        dueAt,
        remindBeforeHours,
      },
      include: {
        opportunity: { select: opportunitySummarySelect },
      },
    });

    return res.status(201).json({ status: 'success', data: created });
  } catch (error) {
    console.error('createReminder error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal membuat pengingat deadline' });
  }
};

// PATCH /api/v1/reminders/:id
export const updateReminder = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const id = String(req.params.id);
    const existing = await prisma.deadlineReminder.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Pengingat tidak ditemukan.' });
    }

    const body = req.body ?? {};
    const data: any = {};
    let scheduleChanged = false;

    if (body.type !== undefined) {
      const rawType = String(body.type).toUpperCase();
      if (!VALID_REMINDER_TYPES.has(rawType)) {
        return res.status(400).json({ status: 'error', message: 'Tipe pengingat tidak valid.' });
      }
      data.type = rawType as ReminderType;
    }

    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (!title || title.length > 191) {
        return res.status(400).json({ status: 'error', message: 'Judul wajib diisi (maks 191 karakter).' });
      }
      data.title = title;
    }

    if (body.courseName !== undefined) {
      const courseName = body.courseName ? String(body.courseName).trim() : null;
      if (courseName && courseName.length > 120) {
        return res.status(400).json({ status: 'error', message: 'Nama mata kuliah maksimal 120 karakter.' });
      }
      data.courseName = courseName;
    }

    if (body.notes !== undefined) {
      data.notes = body.notes ? String(body.notes).trim() : null;
    }

    if (body.opportunityId !== undefined) {
      if (!body.opportunityId) {
        data.opportunityId = null;
      } else {
        const opp = await prisma.opportunity.findUnique({
          where: { id: String(body.opportunityId).trim() },
          select: { id: true },
        });
        if (!opp) {
          return res.status(404).json({ status: 'error', message: 'Peluang tidak ditemukan.' });
        }
        data.opportunityId = opp.id;
      }
    }

    if (body.dueAt !== undefined) {
      const dueAt = new Date(body.dueAt);
      if (isNaN(dueAt.getTime())) {
        return res.status(400).json({ status: 'error', message: 'Format dueAt tidak valid.' });
      }
      data.dueAt = dueAt;
      scheduleChanged = true;
    }

    if (body.remindBeforeHours !== undefined) {
      const hours = parseRemindHours(body.remindBeforeHours);
      if (hours === null) {
        return res.status(400).json({
          status: 'error',
          message: `remindBeforeHours harus bilangan bulat antara 1 sampai ${MAX_REMIND_HOURS} jam.`,
        });
      }
      data.remindBeforeHours = hours;
      scheduleChanged = true;
    }

    if (body.isCompleted !== undefined) {
      data.isCompleted = Boolean(body.isCompleted);
    }

    if (scheduleChanged) {
      data.isNotified = false;
    }

    const updated = await prisma.deadlineReminder.update({
      where: { id },
      data,
      include: {
        opportunity: { select: opportunitySummarySelect },
      },
    });

    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('updateReminder error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui pengingat' });
  }
};

// DELETE /api/v1/reminders/:id
export const deleteReminder = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const id = String(req.params.id);
    const existing = await prisma.deadlineReminder.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Pengingat tidak ditemukan.' });
    }

    await prisma.deadlineReminder.delete({ where: { id } });
    return res.status(200).json({ status: 'success', message: 'Pengingat berhasil dihapus' });
  } catch (error) {
    console.error('deleteReminder error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus pengingat' });
  }
};

// POST /api/v1/reminders/dispatch-due (Internal: bisa dipanggil cron/GitHub Actions)
export const dispatchDueReminders = async (_req: Request, res: Response) => {
  try {
    const result = await dispatchAllDueReminders();
    return res.status(200).json({ status: 'success', data: result });
  } catch (error) {
    console.error('dispatchDueReminders error:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memproses antrean pengingat' });
  }
};