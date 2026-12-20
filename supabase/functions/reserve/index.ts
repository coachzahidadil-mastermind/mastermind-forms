// حجز ما قبل البيع: POST {name, phone, product_slug, product_name, note, consent}
// كيسجل الحجز فجدول reservations وكيرجع ok. ما كاين حتى خلاص، ما كاين حتى سلة.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const body = await req.json().catch(() => ({} as any));
  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim();
  const digits = phone.replace(/\D/g, "");
  if (name.length < 2) return json({ error: "name" }, 400);
  if (digits.length < 9) return json({ error: "phone" }, 400);
  if (body.consent !== true) return json({ error: "consent" }, 400);

  const { error } = await supa.from("reservations").insert({
    name,
    phone,
    product_slug: body.product_slug ? String(body.product_slug).slice(0, 120) : null,
    product_name: body.product_name ? String(body.product_name).slice(0, 200) : null,
    note: body.note ? String(body.note).slice(0, 600) : null,
    consent: true,
  });
  if (error) return json({ error: "server" }, 500);
  return json({ ok: true });
});
