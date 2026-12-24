// backend/src/jobs/reminder.job.ts
import cron from 'node-cron';
import { dispatchAllDueReminders } from '../services/reminderSync.service';

export const initReminderCron = () => {
  // Berjalan setiap hari jam 08:00 WIB (lingkungan non-serverless)
  cron.schedule(
    '0 8 * * *',
    async () => {
      console.log('⏰ Running daily deadline reminder cron job...');
      try {
        const result = await dispatchAllDueReminders();
        console.log(
          `✅ Daily deadline reminders done (scanned: ${result.scanned}, notified: ${result.notified}).`
        );
      } catch (error) {
        console.error('❌ Error executing reminder cron job:', error);
      }
    },
    { timezone: 'Asia/Jakarta' }
  );
};