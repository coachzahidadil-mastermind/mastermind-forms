import { verifySignature, getTransaction } from './ycp.mjs';
import { getOrder, orderAmountMinor, markPaid, grantAccess } from './store.mjs';
import { sendReceipt } from './mailer.mjs';

const STATUS_COL = 'status';

function receiptFor(order) {
  const name = order.buyer_name || order.name || '';
  const link = order.access_url || 'https://coachzahidadil-mastermind.github.io/mastermind-forms/app/';
  return {
    subject: 'تأكيد الطلب — MASTERMIND ACADEMY',
    text: `شكرا ${name}. تسجل طلبك و تحل ليك الدورة دابا: ${link}\nرقم الطلب: ${order.id}`,
    html: `<div dir="rtl" style="font-family:system-ui"><p>شكرا ${name}.</p><p>تسجل طلبك و تحل ليك الدورة دابا:</p><p><a href="${link}">${link}</a></p><p>رقم الطلب: ${order.id}</p></div>`,
  };
}

/**
 * One handler for the whole webhook. Returns {status, body} so the Deno wrapper
 * stays three lines and the tests can drive the same code.
 */
export async function handleWebhook(env, { rawBody, signature }) {
  if (!(await verifySignature(rawBody, signature, env.YCP_PRI_KEY))) {
    return { status: 403, body: { error: 'bad_signature' } };
  }
  let evt;
  try { evt = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'bad_json' } }; }
  if (evt.event_name !== 'transaction.paid') return { status: 200, body: { ignored: evt.event_name || null } };

  const txn = evt.payload?.transaction;
  if (!txn?.id || !txn?.order_id) return { status: 400, body: { error: 'no_transaction' } };

  const expectSandbox = String(env.YCP_SANDBOX ?? '0') === '1';
  if (Boolean(evt.sandbox) !== expectSandbox) {
    return { status: 403, body: { error: 'environment_mismatch', sandbox: Boolean(evt.sandbox) } };
  }

  const order = await getOrder(env, txn.order_id);
  if (!order) return { status: 200, body: { ignored: 'unknown_order', order_id: txn.order_id } };

  const expectedMinor = orderAmountMinor(order);
  const paidMinor = Math.round(Number(txn.amount));
  if (!Number.isFinite(paidMinor) || paidMinor !== expectedMinor) {
    return { status: 409, body: { error: 'amount_mismatch', expected: expectedMinor, paid: paidMinor } };
  }

  // Live: read the transaction back from API v2 before trusting the event.
  if (!expectSandbox) {
    const read = await getTransaction(env, txn.id);
    if (read.unavailable) return { status: 500, body: { error: 'live_key_required_for_verification' } };
    if (read.missing) return { status: 409, body: { error: 'transaction_not_found' } };
    const t = read.transaction;
    if (t.status !== 'paid') return { status: 409, body: { error: 'not_paid', status: t.status } };
    const apiMinor = Math.round(Number(t.amount?.amount) * 100);
    if (apiMinor !== expectedMinor) return { status: 409, body: { error: 'api_amount_mismatch', expected: expectedMinor, api: apiMinor } };
  }

  if (order[STATUS_COL] === 'paid') return { status: 200, body: { already_paid: true, order_id: order.id } };

  const updated = await markPaid(env, order, { id: txn.id, amount: txn.amount, currency: txn.currency || 'MAD' });
  if (!updated) return { status: 200, body: { already_paid: true, order_id: order.id } };

  await grantAccess(env, updated);
  const to = updated.buyer_email || updated.email;
  let mail = null;
  if (to) mail = await sendReceipt(env, { to, orderId: updated.id, ...receiptFor(updated) });

  return { status: 200, body: { ok: true, order_id: updated.id, emailed: Boolean(mail) } };
}
