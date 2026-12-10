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
