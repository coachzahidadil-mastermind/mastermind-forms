// Buyer side. One function, so the page and the tests share it.
// yp.js is loaded from https://youcanpay.com/yp.js and exposes window.yp.
export async function startCheckout({ orderId, tokenEndpoint, tokenHeaders = {}, container = '#payment', ypFactory, onState = () => {}, onOrder = () => {}, allow = () => true }) {
  const yp = ypFactory || globalThis.yp;
  if (typeof yp !== 'function') throw new Error('yp.js not loaded');
  onState('tokenizing');

  const res = await fetch(tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...tokenHeaders },
    body: JSON.stringify({ order_id: orderId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) throw new Error(data.error || `tokenize ${res.status}`);
  onOrder(data);

  // the buyer's side keeps the last word on what may be paid for: a product the
  // academy has not opened for sale never reaches the card form
  if (!allow(data)) {
    onState('refused');
    return { ok: false, refused: true };
  }

  onState('form');
  const payment = yp(data.public_key, { locale: 'ar' }).elements({ token: data.token, container });
  payment.mount();

  // confirm() never rejects. PaymentResult: {status:'succeeded'|'failed', gateway, transaction?, error?}
  const result = await payment.confirm();
  if (result && result.status === 'succeeded') {
    onState('paid');
    return { ok: true, gateway: result.gateway, transactionId: result.transaction?.id };
  }
  onState('failed');
  return { ok: false, error: result?.error?.message || result?.error?.code || 'payment_failed' };
}

export function money(mad) {
  return `${Number(mad).toLocaleString('ar-MA', { minimumFractionDigits: 0 })} درهم`;
}
