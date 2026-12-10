// YouCan Pay -> order paid -> entitlement -> receipt. Verify first, fulfil second.
import { handleWebhook } from '../_shared/webhook.mjs';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  const rawBody = await req.text();
  const signature = req.headers.get('X-YOUCANPAY-SIGNATURE') ?? '';
  const env = { ...Deno.env.toObject() };
  const result = await handleWebhook(env, { rawBody, signature });
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: { 'Content-Type': 'application/json' },
  });
});
