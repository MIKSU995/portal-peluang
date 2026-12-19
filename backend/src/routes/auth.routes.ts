// backend/src/routes/auth.routes.ts
import { Router } from 'express';
import { register, login, getMe } from '../controllers/auth.controller';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// Public Routes
router.post('/register', register);
router.post('/login', login);

// Protected Route (Harus menyertakan Bearer Token)
router.get('/me', authenticateToken, getMe);

export default router;