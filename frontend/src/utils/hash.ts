import crypto from 'crypto';

export function generateContentHash(title: string, organizer: string): string {
  const normalized = `${title.trim().toLowerCase()}|${organizer.trim().toLowerCase()}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function normalizeDateUTC(dateStr: string): Date {
  // Pastikan format YYYY-MM-DD selalu menjadi UTC 00:00:00.000Z
  const dateOnly = dateStr.split('T')[0];
  return new Date(`${dateOnly}T00:00:00.000Z`);
}