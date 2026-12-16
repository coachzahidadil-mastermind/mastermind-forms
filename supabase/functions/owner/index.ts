// Owner access: one revocable code turns into an owner session on any device.
// Nothing here ever sees or stores the plaintext code: the database holds
// sha256(OWNER_CODE_PEPPER + code) and the session token only as sha256.
//
// POST ?code=<code>&device=<label>   -> { token, email, expires_at }  (logs the redemption)
// GET  ?os=<token>                   -> { ok, email, courses: [...] } (whoami, read-only)
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

// The pepper never sits in a table. A dedicated secret wins; otherwise the project's
// own service-role key, which only the server holds, is the pepper. Either way the
// database stores nothing that can be turned back into a code.
const PEPPER = Deno.env.get("OWNER_CODE_PEPPER") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const SESSION_DAYS = 90;

async function sha(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function rand(n = 32) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const ipOf = (req: Request) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || null;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!PEPPER) return json({ error: "server" }, 500);
  const u = new URL(req.url);

  // ---------- redeem a code ----------
  if (req.method === "POST") {
    const code = (u.searchParams.get("code") || "").trim();
    const device = (u.searchParams.get("device") || "").trim().slice(0, 80) || null;
    const ip = ipOf(req);
    const ua = (req.headers.get("user-agent") || "").slice(0, 300);
    if (!code) return json({ error: "missing" }, 400);

    const hash = await sha(PEPPER + code);
    const { data: row } = await supa
      .from("owner_codes")
      .select("id, revoked_at, label")
      .eq("hash", hash)
      .maybeSingle();

    const fail = async (reason: string) => {
      await supa.from("owner_redemptions").insert({ code_id: row?.id ?? null, ok: false, reason, ip, device, user_agent: ua });
      return json({ error: "invalid" }, 401);
    };
    if (!row) return fail("unknown");
    if (row.revoked_at) return fail("revoked");

    const { data: owner } = await supa
      .from("owner_accounts")
      .select("email, is_active")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle();
    if (!owner) return fail("no_owner");

    const token = rand(32);
    const expires = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();
    const { error } = await supa.from("owner_sessions").insert({
      token_hash: await sha(token), code_id: row.id, email: owner.email, expires_at: expires, device, ip, user_agent: ua,
    });
    if (error) return json({ error: "server" }, 500);
    await supa.from("owner_codes").update({ last_used_at: new Date().toISOString() }).eq("id", row.id);
    await supa.from("owner_redemptions").insert({ code_id: row.id, ok: true, reason: null, ip, device, user_agent: ua });
    return json({ ok: true, token, email: owner.email, expires_at: expires });
  }

  // ---------- who is this session, and what does it open ----------
  const os = (u.searchParams.get("os") || "").trim();
  if (!os) return json({ error: "missing" }, 400);
  const { data: s } = await supa
    .from("owner_sessions")
    .select("email, expires_at, revoked_at")
    .eq("token_hash", await sha(os))
    .maybeSingle();
  if (!s || s.revoked_at || new Date(s.expires_at) < new Date()) return json({ error: "invalid" }, 401);
  const { data: courses } = await supa
    .from("courses").select("slug, title, is_active").eq("is_active", true).order("slug");
  return json({ ok: true, email: s.email, expires_at: s.expires_at, courses: courses || [] });
});
