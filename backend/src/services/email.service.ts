// backend/src/services/email.service.ts

const APP_BASE_URL = (process.env.CLIENT_ORIGIN || 'https://portal-peluang.vercel.app')
  .split(',')[0]
  .trim()
  .replace(/\/+$/, '');

interface DeadlineEmailPayload {
  to: string;
  recipientName?: string | null;
  title: string;
  message: string;
  linkUrl?: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendDeadlineReminderEmail(
  payload: DeadlineEmailPayload
): Promise<{ sent: boolean; skipped?: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !payload.to) {
    return { sent: false, skipped: true };
  }

  const from = process.env.EMAIL_FROM || 'KesempatanKita <onboarding@resend.dev>';
  const targetLink = payload.linkUrl
    ? `${APP_BASE_URL}${payload.linkUrl.startsWith('/') ? '' : '/'}${payload.linkUrl}`
    : `${APP_BASE_URL}/pengingat`;

  const greeting = payload.recipientName
    ? `Halo ${escapeHtml(payload.recipientName)},`
    : 'Halo,';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#0C0D12; color:#F4F4F5; padding:24px; border-radius:12px;">
      <div style="max-width:520px; margin:0 auto; background:#11131A; border:1px solid #27272A; border-radius:12px; padding:24px;">
        <p style="margin:0 0 8px; font-size:12px; color:#FBBF24; font-weight:700; letter-spacing:0.06em; text-transform:uppercase;">
          KesempatanKita • Pengingat Deadline
        </p>
        <h2 style="margin:0 0 12px; font-size:18px; color:#FAFAFA;">${escapeHtml(payload.title)}</h2>
        <p style="margin:0 0 8px; font-size:14px; color:#D4D4D8;">${greeting}</p>
        <p style="margin:0 0 20px; font-size:14px; color:#A1A1AA; line-height:1.6;">
          ${escapeHtml(payload.message)}
        </p>
        <a href="${escapeHtml(targetLink)}" style="display:inline-block; background:#FBBF24; color:#09090B; text-decoration:none; font-weight:700; font-size:13px; padding:10px 18px; border-radius:8px;">
          Buka di KesempatanKita
        </a>
      </div>
    </div>
  `.trim();

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: `[KesempatanKita] ${payload.title}`,
        html,
      }),
    });

    if (!res.ok) {
      return { sent: false };
    }
    return { sent: true };
  } catch {
    return { sent: false };
  }
}
