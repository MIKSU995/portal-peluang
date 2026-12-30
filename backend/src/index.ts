// backend/src/index.ts
import express, { Request, Response } from 'express';
import cors from 'cors';

// Import Rute API
import authRoutes from './routes/auth.routes';
import opportunitiesRoutes from './routes/opportunities.routes';
import bookmarksRoutes from './routes/bookmarks.routes';
import teamsRoutes from './routes/teams.routes';
import applicationsRoutes from './routes/applications.routes';
import notificationsRoutes from './routes/notifications.routes';
import remindersRoutes from './routes/reminders.routes';
import assistantRoutes from './routes/assistant.routes';

// Import Jobs / Cron Tasks
import { initReminderCron } from './jobs/reminder.job';
import { initCleanupJob } from './jobs/cleanup.job';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:3000,http://localhost:3001';

// Diperlukan agar express-rate-limit membaca IP asli di balik proxy Vercel
app.set('trust proxy', 1);

// Parse daftar origin yang diizinkan (hapus trailing slash jika ada)
const allowedOrigins = CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// Izinkan seluruh Preview/Branch URL resmi milik project portal-peluang di Vercel
const vercelPreviewPattern =
  /^https:\/\/portal-peluang(?:-[a-z0-9-]+)?-fahmihartanto6-5239\.vercel\.app$/i;

// Configuration Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : '';
      // Izinkan request tanpa origin (Python scraper, curl, Postman)
      if (
        !normalizedOrigin ||
        allowedOrigins.includes(normalizedOrigin) ||
        vercelPreviewPattern.test(normalizedOrigin)
      ) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Health Check Endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'KesempatanKita Backend API is healthy 🚀',
    timestamp: new Date().toISOString(),
  });
});

// Registrasi Seluruh Endpoint API v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/opportunities', opportunitiesRoutes);
app.use('/api/v1/bookmarks', bookmarksRoutes);
app.use('/api/v1/teams', teamsRoutes);
app.use('/api/v1/applications', applicationsRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/reminders', remindersRoutes);
app.use('/api/v1/assistant', assistantRoutes);

// Fallback Route Handler (404)
app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: `Rute '${req.originalUrl}' tidak ditemukan pada server API.`,
  });
});

// Jalankan cron job dan listener hanya di lingkungan non-serverless (lokal)
if (!process.env.VERCEL) {
  try {
    initReminderCron();
    initCleanupJob();
  } catch (cronError) {
    console.error('⚠️ Warning: Gagal menginisialisasi salah satu cron job:', cronError);
  }

  app.listen(PORT, () => {
    console.log('===============================================');
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 Client Origins allowed: ${allowedOrigins.join(', ')}`);
    console.log('===============================================');
  });
}

export default app;