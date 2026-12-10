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
