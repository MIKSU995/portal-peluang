// backend/src/routes/reminders.routes.ts
import { Router } from 'express';
import {
  getReminders,
  createReminder,
  updateReminder,
  deleteReminder,
  dispatchDueReminders,
} from '../controllers/reminders.controller';
import { authenticateToken } from '../middlewares/auth.middleware';
import { verifyScraperSecret } from '../middlewares/scraperAuth';

const router = Router();

// Internal endpoint untuk cron / GitHub Actions
router.post('/dispatch-due', verifyScraperSecret, dispatchDueReminders);

// User Routes (wajib Bearer Token)
router.get('/', authenticateToken, getReminders);
router.post('/', authenticateToken, createReminder);
router.patch('/:id', authenticateToken, updateReminder);
router.delete('/:id', authenticateToken, deleteReminder);

export default router;