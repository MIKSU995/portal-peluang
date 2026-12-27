// backend/src/routes/opportunities.routes.ts
import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import {
  getOpportunities,
  getMajors,
  getRecommended,
  getAdminOpportunities,
  getOpportunityBySlug,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  ingestOpportunity,
  submitCommunityOpportunity,
  getOpportunityReviews,
  upsertOpportunityReview,
} from '../controllers/opportunities.controller';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware';
import { verifyScraperSecret } from '../middlewares/scraperAuth';

const router = Router();
const prisma = new PrismaClient();

// Public Routes
router.get('/', getOpportunities);
router.get('/majors', getMajors);
router.get('/recommended', getRecommended);

// Admin Only Routes (selalu diletakkan SEBELUM /:slug)
router.get(
  '/scraper-status',
  authenticateToken,
  requireRole(['ADMIN']),
  async (_req: Request, res: Response): Promise<void> => {
    try {
      const latest = await prisma.scraperLog.findFirst({
        orderBy: { createdAt: 'desc' },
      });
      res.json({ status: 'success', data: latest || null });
    } catch (error) {
      console.error('SCRAPER STATUS ERROR:', error);
      res.status(500).json({ status: 'error', message: 'Gagal mengambil status scraper' });
    }
  }
);

router.get(
  '/admin/list',
  authenticateToken,
  requireRole(['ADMIN']),
  getAdminOpportunities
);

// Internal Scraper Routes
router.post('/ingest', verifyScraperSecret, ingestOpportunity);

router.post('/scraper-log', verifyScraperSecret, async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, insertedCount, duplicateCount, message, sourceName } = req.body ?? {};
    const inserted = Number(insertedCount) || 0;
    const skipped = Number(duplicateCount) || 0;

    const log = await prisma.scraperLog.create({
      data: {
        sourceName: sourceName || 'KesempatanKitaScraper',
        itemsFound: inserted + skipped,
        itemsInserted: inserted,
        itemsSkipped: skipped,
        status: status || 'SUCCESS',
        errorDetails: message || null,
      },
    });
    res.status(201).json({ status: 'success', data: log });
  } catch (error) {
    console.error('SCRAPER LOG ERROR:', error);
    res.status(500).json({ status: 'error', message: 'Gagal menyimpan log scraper' });
  }
});

// Community Submission (Protected User)
router.post('/submit', authenticateToken, submitCommunityOpportunity);

// Protected Route: CRUD Admin
router.post('/', authenticateToken, requireRole(['ADMIN']), createOpportunity);
router.patch('/:id', authenticateToken, requireRole(['ADMIN']), updateOpportunity);
router.delete('/:id', authenticateToken, requireRole(['ADMIN']), deleteOpportunity);

// Reviews (Public Read, Protected Write)
router.get('/:slug/reviews', getOpportunityReviews);
router.post('/:slug/reviews', authenticateToken, upsertOpportunityReview);

// Dynamic Route (selalu diletakkan paling bawah)
router.get('/:slug', getOpportunityBySlug);

export default router;