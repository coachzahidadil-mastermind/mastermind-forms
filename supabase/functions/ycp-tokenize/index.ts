// POST { order_id } -> { token }   (private key never leaves the server)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { tokenize } from '../_shared/ycp.mjs';
import { getOrder, orderAmountMinor } from '../_shared/store.mjs';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const env = { ...Deno.env.toObject() };
    const { order_id } = await req.json();
    if (!order_id) return json({ error: 'order_id required' }, 400);

    // Only the buyer's own order may be tokenized: the anon key plus the order id.
    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
    const { data: auth } = await supabase.auth.getUser(req.headers.get('Authorization')?.replace('Bearer ', '') ?? '');
    if (!auth?.user) return json({ error: 'unauthorized' }, 401);

    const order = await getOrder(env, order_id);
    if (!order) return json({ error: 'order_not_found' }, 404);
    if (order.status === 'paid') return json({ error: 'already_paid' }, 409);
    if ((order.buyer_id || order.user_id) && (order.buyer_id || order.user_id) !== auth.user.id) {
      return json({ error: 'not_your_order' }, 403);
    }

    const amountMinor = orderAmountMinor(order);
    const appUrl = env.APP_URL || 'https://cozahid.example';
    const { token, transactionId } = await tokenize(env, {
      amountMinor,
      currency: 'MAD',
      orderId: order.id,
      successUrl: `${appUrl}/?paid=${order.id}`,
      errorUrl: `${appUrl}/?pay_failed=${order.id}`,
    });
    return json({ token, transaction_id: transactionId, amount_minor: amountMinor, currency: 'MAD' }, 200);
  } catch (err) {
    return json({ error: String(err?.message || err) }, 500);
  }
});

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
