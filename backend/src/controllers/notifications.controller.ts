// backend/src/controllers/notifications.controller.ts
import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { prisma, syncDueRemindersForUser } from '../services/reminderSync.service';

// GET /api/v1/notifications
export const getNotifications = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    // Sinkronisasi pengingat jatuh tempo & bookmark H-3 (aman di Vercel serverless)
    await syncDueRemindersForUser(userId).catch((err) => {
      console.error('syncDueRemindersForUser error:', err);
    });

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return res.status(200).json(notifications);
  } catch (error) {
    console.error('getNotifications error:', error);
    return res.status(500).json({ message: 'Gagal mengambil notifikasi' });
  }
};

// PATCH /api/v1/notifications/:id/read (Tandai 1 notifikasi milik sendiri)
export const markNotificationAsRead = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const id = String(req.params.id);
    const result = await prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });

    if (result.count === 0) {
      return res.status(404).json({ message: 'Notifikasi tidak ditemukan' });
    }

    return res.status(200).json({ message: 'Tandai dibaca berhasil' });
  } catch (error) {
    console.error('markNotificationAsRead error:', error);
    return res.status(500).json({ message: 'Gagal memperbarui notifikasi' });
  }
};

// PATCH /api/v1/notifications/read-all (Tandai semua notifikasi milik sendiri)
export const markAllAsRead = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return res.status(200).json({ message: 'Semua notifikasi ditandai dibaca' });
  } catch (error) {
    console.error('markAllAsRead error:', error);
    return res.status(500).json({ message: 'Gagal memperbarui notifikasi' });
  }
};