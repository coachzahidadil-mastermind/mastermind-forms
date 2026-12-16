// Lead collection endpoint for the assessment pages. The browser posts to /api/leads/collect
// on our own domain; only this function talks to the database provider.
// Accepts both shapes the pages use: {email, source, score, profile} and the p_* form.
const DB = 'https://eerwbqkdhujuehwrbbbg.supabase.co';
const KEY = 'sb_publishable_j4eacf86PVpf9CHcmPLXMg_LTQjW3fQ';

const json = (obj, status) =>
  new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });

export async function onRequest(context) {
  const { request } = context;
  if (request.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': 'content-type',
        'access-control-allow-methods': 'POST, OPTIONS'
      }
    });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: 'invalid input' }, 400);
  }

  const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  const email = s(body.email || body.p_email, 160);
  const source = s(body.source || body.p_source, 80) || 'assess';
  const program = s(body.program || body.p_program, 200) || source;
  const profile = s(body.profile || body.p_profile, 200);
  const raw = body.score != null ? body.score : body.p_score;
  const score = raw == null || raw === '' || isNaN(Number(raw)) ? null : Math.round(Number(raw));

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return json({ ok: false, error: 'email' }, 400);

  const upstream = await fetch(DB + '/rest/v1/rpc/collect_lead', {
    method: 'POST',
    headers: {
      apikey: KEY,
      Authorization: 'Bearer ' + KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      p_email: email,
      p_source: source,
      p_program: program,
      p_score: score,
      p_profile: profile || null
    })
  });
  const text = await upstream.text();
  let out;
  try {
    out = JSON.parse(text);
  } catch (e) {
    out = { ok: false, error: 'upstream' };
  }
  if (!upstream.ok) out = { ok: false, error: 'upstream', status: upstream.status };
  return json(out, upstream.ok ? 200 : 502);
}
