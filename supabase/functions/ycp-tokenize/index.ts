// POST { order_id } -> { token }   (private key never leaves the server)
import { tokenize } from '../_shared/ycp.mjs';
import { getOrder, orderAmountMinor } from '../_shared/store.mjs';

// Buyers here are anonymous, so this endpoint cannot require a session. What keeps it
// safe is that nothing the client sends can influence the amount: the token is always
// minted from the order row. An open endpoint therefore allows at worst starting a
// payment for an existing unpaid order at its real price.
const PAYABLE = ['awaiting_transfer', 'pending', 'new', 'draft'];
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const hits = new Map<string, number[]>();

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const env = { ...Deno.env.toObject() };
    // Only the order id is read. Any total, amount or name in the request or the URL
    // is ignored on purpose: money comes from the database row, never from the client.
    const { order_id } = await req.json();
    if (!order_id || typeof order_id !== 'string') return json({ error: 'order_id required' }, 400);

    const now = Date.now();
    const seen = (hits.get(order_id) || []).filter((t) => now - t < RATE_WINDOW_MS);
    if (seen.length >= RATE_MAX) return json({ error: 'too_many_attempts' }, 429);
    seen.push(now);
    hits.set(order_id, seen);

    const order = await getOrder(env, order_id);
    if (!order) return json({ error: 'order_not_found' }, 404);
    if (order.status === 'confirmed' || order.status === 'delivered') return json({ error: 'already_paid' }, 409);
    if (!PAYABLE.includes(String(order.status || ''))) return json({ error: 'not_payable', status: order.status }, 409);

    const amountMinor = orderAmountMinor(order);
    const appUrl = env.APP_URL || 'https://cozahid.example';
    const { token, transactionId } = await tokenize(env, {
      amountMinor,
      currency: 'MAD',
      orderId: order.id,
      successUrl: `${appUrl}/?paid=${order.id}`,
      errorUrl: `${appUrl}/?pay_failed=${order.id}`,
    });
    return json({
      token,
      transaction_id: transactionId,
      amount_minor: amountMinor,
      currency: 'MAD',
      buyer: order.client_name || '',
      public_key: env.YCP_PUB_KEY || '',
      item: order.program || '',
    }, 200);
  } catch (err) {
    return json({ error: String(err?.message || err) }, 500);
  }
});

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
