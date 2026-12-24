// backend/src/routes/notifications.routes.ts
import { Router } from 'express';
import {
  getNotifications,
  markNotificationAsRead,
  markAllAsRead,
} from '../controllers/notifications.controller';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.get('/', getNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markNotificationAsRead);

export default router;