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

export const getBookmarks = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }

    const userId = req.user.id || req.user.userId;
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId },
      include: { opportunity: true },
    });

    return res.status(200).json({ status: 'success', data: bookmarks });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal mengambil data bookmark', error });
  }
};

export const getMyBookmarks = getBookmarks;