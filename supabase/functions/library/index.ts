// Buyer library endpoint.
// GET ?o=<order_no>&t=<access_token>          -> { ok, order, items[] }
// GET ?o=<order_no>&t=<access_token>&item=<id> -> 302 to a short-lived signed file URL
// Access is per order: only items granted to that order are ever returned.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const supa = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url);
  const o = (u.searchParams.get("o") || "").trim().toUpperCase();
  const t = (u.searchParams.get("t") || "").trim().toLowerCase();
  const item = (u.searchParams.get("item") || "").trim();
  if (!o || !t) return json({ error: "missing" }, 400);

  const { data: order, error: oe } = await supa
    .from("orders")
    .select("id, order_no, client_name, program, status, access_token")
    .eq("order_no", o)
    .eq("access_token", t)
    .maybeSingle();
  if (oe) return json({ error: "server" }, 500);
  if (!order) return json({ error: "invalid" }, 401);
  if (order.status !== "confirmed") return json({ error: "not_confirmed", status: order.status }, 403);

  if (item) {
    const { data: g } = await supa
      .from("library_grants")
      .select("item_id, library_items(file_path, external_url, is_active)")
      .eq("order_id", order.id)
      .eq("item_id", item)
      .maybeSingle();
    const li = (g as any)?.library_items;
    if (!li || !li.is_active) return json({ error: "not_granted" }, 403);
    if (li.external_url) return Response.redirect(li.external_url, 302);
    if (!li.file_path) return json({ error: "no_file" }, 404);
    const { data: signed, error } = await supa.storage
      .from("library")
      .createSignedUrl(li.file_path, 900);
    if (error || !signed?.signedUrl) return json({ error: "sign_failed" }, 500);
    return Response.redirect(signed.signedUrl, 302);
  }

  const { data: grants, error: ge } = await supa
    .from("library_grants")
    .select("item_id, library_items(id, title, description, kind, file_path, external_url, is_active, created_at)")
    .eq("order_id", order.id);
  if (ge) return json({ error: "server" }, 500);

  const items = (grants || [])
    .map((g: any) => g.library_items)
    .filter((x: any) => x && x.is_active)
    .map((x: any) => ({
      id: x.id,
      title: x.title,
      description: x.description,
      kind: x.kind,
      created_at: x.created_at,
      has_file: !!x.file_path,
      external: !!x.external_url,
    }));

  // which course does each granted course item open? the card links straight to its level
  const courseItemIds = items.filter((x: any) => x.kind === "course").map((x: any) => x.id);
  const slugByItem: Record<string, string> = {};
  if (courseItemIds.length) {
    const { data: cs } = await supa
      .from("courses")
      .select("library_item_id, slug, is_active")
      .in("library_item_id", courseItemIds)
      .eq("is_active", true);
    for (const c of (cs || []) as any[]) if (c.library_item_id) slugByItem[c.library_item_id] = c.slug;
  }

  return json({
    ok: true,
    order: { no: order.order_no, name: order.client_name, program: order.program },
    items: items.map((x: any) => (x.kind === "course" ? { ...x, slug: slugByItem[x.id] || null } : x)),
  });
});
