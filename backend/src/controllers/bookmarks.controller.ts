import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

const prisma = new PrismaClient();

export const toggleBookmark = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const userId = req.user.id || req.user.userId;
    const { opportunityId } = req.body;

    const existingBookmark = await prisma.bookmark.findFirst({
      where: {
        userId,
        opportunityId,
      },
    });

    if (existingBookmark) {
      await prisma.bookmark.delete({
        where: { id: existingBookmark.id },
      });
      return res.status(200).json({ status: 'success', message: 'Bookmark dihapus', isBookmarked: false });
    } else {
      await prisma.bookmark.create({
        data: {
          userId,
          opportunityId,
        },
      });
      return res.status(201).json({ status: 'success', message: 'Bookmark ditambahkan', isBookmarked: true });
    }
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memproses bookmark', error });
  }
};

export const saveDestinationPin = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const userId = req.user.id || req.user.userId;
    const opportunityId = String(req.body?.opportunityId || '').trim();
    const rawPin = req.body?.destinationPin;
    const destinationPin =
      rawPin === null || rawPin === undefined || String(rawPin).trim() === ''
        ? null
        : String(rawPin).trim().slice(0, 255);

    if (!opportunityId) {
      return res.status(400).json({ status: 'error', message: 'opportunityId wajib diisi.' });
    }

    const existingBookmark = await prisma.bookmark.findFirst({
      where: { userId, opportunityId },
    });

    if (existingBookmark) {
      const updated = await prisma.bookmark.update({
        where: { id: existingBookmark.id },
        data: { destinationPin },
      });
      return res.status(200).json({ status: 'success', data: updated });
    }

    const created = await prisma.bookmark.create({
      data: {
        userId,
        opportunityId,
        destinationPin,
      },
    });
    return res.status(201).json({ status: 'success', data: created });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal menyimpan pin lokasi tujuan', error });
  }
};

export const getBookmarks = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const userId = req.user.id || req.user.userId;
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId },
      include: {
        opportunity: {
          include: {
            majors: { include: { major: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({ status: 'success', data: bookmarks });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil data bookmark', error });
  }
};

export const getMyBookmarks = getBookmarks;