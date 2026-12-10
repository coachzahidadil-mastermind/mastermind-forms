// bundled: shared modules inlined for API deploy
// YouCan Pay client. Runs in Deno (edge functions) and Node (tests).
// Docs: docs.youcan.shop/youcan-pay/{payment-flow,yp-js/sandbox,webhooks,transactions/list}

export function bases(env = {}) {
  const sandbox = String(env.YCP_SANDBOX ?? '0') === '1';
  return {
    sandbox,
    api: env.YCP_API_BASE || (sandbox ? 'https://youcanpay.com/sandbox/api' : 'https://youcanpay.com/api'),
    // API v2 accepts live private keys only (sandbox keys are rejected with 401).
    v2: env.YCP_V2_BASE || 'https://youcanpay.com/api/v2',
  };
}

/** Create a payment token. amountMinor: integer in centimes (2500 = 25.00 MAD). */
export async function tokenize(env, { amountMinor, currency = 'MAD', orderId, successUrl, errorUrl }) {
  const { api } = bases(env);
  const body = new URLSearchParams({
    amount: String(amountMinor),
    currency,
    pri_key: env.YCP_PRI_KEY,
    order_id: String(orderId),
  });
  if (successUrl) body.set('success_url', successUrl);
  if (errorUrl) body.set('error_url', errorUrl);
  const res = await fetch(`${api}/tokenize`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  if (!res.ok || !json?.token?.id) {
    throw new Error(`tokenize failed ${res.status}: ${text.slice(0, 300)}`);
  }
  return { transactionId: json.transaction_id, token: json.token.id };
}

/** Read one transaction from API v2. Returns null when the key is a sandbox key (401). */
export async function getTransaction(env, transactionId) {
  const { v2 } = bases(env);
  const auth = 'Basic ' + btoa(`${env.YCP_PRI_KEY}:`);
  const qs = new URLSearchParams({ 'filters[0][field]': 'id', 'filters[0][value]': transactionId, limit: '1' });
  const res = await fetch(`${v2}/transactions?${qs}`, { headers: { Accept: 'application/json', Authorization: auth } });
  if (res.status === 401) return { unavailable: 'sandbox-key' };
  const text = await res.text();
  if (!res.ok) throw new Error(`transaction read failed ${res.status}: ${text.slice(0, 300)}`);
  const json = JSON.parse(text);
  const row = Array.isArray(json?.data) ? json.data[0] : null;
  if (!row) return { missing: true };
  return { transaction: row };
}

async function hmacHex(key, message) {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** X-YOUCANPAY-SIGNATURE is HMAC-SHA256 hex of the raw body, keyed with the private key. */
export async function verifySignature(rawBody, headerValue, privateKey) {
  if (!headerValue) return false;
  const expected = await hmacHex(privateKey, rawBody);
  const a = expected.toLowerCase();
  const b = String(headerValue).trim().toLowerCase();
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signBody(rawBody, privateKey) {
  return hmacHex(privateKey, rawBody);
}

// Supabase REST adapter. Three things to change if the app's schema differs:
//   TABLE_ORDERS, the column names in ORDER_FIELDS, and TABLE_OUTBOX.
const TABLE_ORDERS = 'orders';
const TABLE_OUTBOX = 'email_outbox';
const TABLE_GRANTS = 'course_grants';

const ORDER_FIELDS = {
  status: 'status',
  paidAt: 'paid_at',
  provider: 'payment_provider',
  providerTxn: 'provider_transaction_id',
  paidAmount: 'paid_amount',
  paidCurrency: 'paid_currency',
};

function sb(env) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
  return {
    async req(path, init = {}) {
      const res = await fetch(`${url}/rest/v1/${path}`, {
        ...init,
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          ...(init.headers || {}),
        },
      });
      const text = await res.text();
      let json = null;
      try { json = text ? JSON.parse(text) : null; } catch { json = null; }
      if (!res.ok) throw new Error(`supabase ${res.status} ${path}: ${text.slice(0, 300)}`);
      return json;
    },
  };
}

export async function getOrder(env, orderId) {
  const c = sb(env);
  const rows = await c.req(`${TABLE_ORDERS}?id=eq.${encodeURIComponent(orderId)}&select=*`);
  return Array.isArray(rows) ? rows[0] || null : null;
}

/** Amount the buyer must pay, in centimes. Adjust to the app's real total column. */
export function orderAmountMinor(order) {
  if (Number.isInteger(order.amount_minor)) return order.amount_minor;
  if (order.agreed_amount != null) return Math.round(Number(order.agreed_amount) * 100);
  if (order.total_mad != null) return Math.round(Number(order.total_mad) * 100);
  if (order.amount_mad != null) return Math.round(Number(order.amount_mad) * 100);
  if (order.price_mad != null) return Math.round(Number(order.price_mad) * 100);
  throw new Error('order has no readable amount column (amount_minor / total_mad / amount_mad / price_mad)');
}

/** Idempotent: the filter refuses the update when the order is already paid. */
export async function markPaid(env, order, txn) {
  const c = sb(env);
  const body = {
    [ORDER_FIELDS.status]: 'confirmed',
    [ORDER_FIELDS.paidAt]: new Date().toISOString(),
    [ORDER_FIELDS.provider]: 'youcanpay',
    [ORDER_FIELDS.providerTxn]: txn.id,
    [ORDER_FIELDS.paidAmount]: Number(txn.amount),
    [ORDER_FIELDS.paidCurrency]: txn.currency,
  };
  const rows = await c.req(
    `${TABLE_ORDERS}?id=eq.${encodeURIComponent(order.id)}&${ORDER_FIELDS.status}=neq.confirmed&select=*`,
    { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(body) },
  );
  return Array.isArray(rows) ? rows[0] || null : null;
}

/**
 * Same path as the coach panel's manual confirmation. In this app the BEFORE UPDATE
 * trigger tg_order_deliver() creates the library_grants row when status becomes
 * 'confirmed' (matching library_items.program to orders.program), so there is no
 * grant row to insert here: we only make sure the order is confirmed.
 */
export async function grantAccess(env, order) {
  if (order && order.status === 'confirmed') return order;
  const c = sb(env);
  const rows = await c.req(
    `${TABLE_ORDERS}?id=eq.${encodeURIComponent(order.id)}&select=*`,
    { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ status: 'confirmed' }) },
  );
  return Array.isArray(rows) ? rows[0] || null : null;
}

export async function queueEmail(env, email) {
  const c = sb(env);
  const rows = await c.req(TABLE_OUTBOX, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(email),
  });
  return Array.isArray(rows) ? rows[0] || null : null;
}

// POST { order_id } -> { token }   (private key never leaves the server)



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
