// backend/src/routes/assistant.routes.ts
import { Router } from 'express';
import {
  assistantChatEndpoint,
  verifyLinkEndpoint,
  verifyLocationEndpoint,
} from '../controllers/assistant.controller';
import { publicApiLimiter } from '../middlewares/rateLimiter';

const router = Router();

router.use(publicApiLimiter);
router.post('/verify-link', verifyLinkEndpoint);
router.post('/verify-location', verifyLocationEndpoint);
router.post('/chat', assistantChatEndpoint);

export default router;
