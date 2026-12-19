import { Router } from 'express';
import {
  getOpportunities,
  getMajors,
  getRecommended,
  getOpportunityBySlug,
  createOpportunity,
  ingestOpportunity,
} from '../controllers/opportunities.controller';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware';
import { verifyScraperSecret } from '../middlewares/scraperAuth';

const router = Router();

// Public Routes
router.get('/', getOpportunities);
router.get('/majors', getMajors);
router.get('/recommended', getRecommended);
router.get('/:slug', getOpportunityBySlug);

// Internal Scraper Ingest Route
router.post('/ingest', verifyScraperSecret, ingestOpportunity);

// Protected Route: Hanya ADMIN yang bisa menambah peluang baru
router.post('/', authenticateToken, requireRole(['ADMIN']), createOpportunity);

export default router;
