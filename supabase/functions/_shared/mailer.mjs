import { queueEmail } from './store.mjs';

/** Resend when a key exists, otherwise the app's own outbox table. */
export async function sendReceipt(env, { to, subject, html, text, orderId }) {
  if (env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, html, text }),
    });
    const body = await res.text();
    if (!res.ok) throw new Error(`resend ${res.status}: ${body.slice(0, 200)}`);
    return { via: 'resend', body };
  }
  const row = await queueEmail(env, { to, subject, html, text, order_id: orderId, created_at: new Date().toISOString() });
  return { via: 'outbox', row };
}
