// Buyer account endpoint.
// GET  ?t=<token>            -> the buyer's own account: orders, library, course progress, certificates, pack seats
// POST ?request=1 {email}    -> mint an entry link for that email (sent by email when a sender is configured)
// POST ?mint=1 {order_no}    -> coach only: mint an entry link and hand it back (for WhatsApp delivery)
// POST ?claim=1 {order_no, order_token, email} -> attach an existing order link to an email account
// POST ?seat=1 {t, name, email}      -> the pack leader fills one seat: a member account with their own order
// POST ?seatlink=1 {t, order_no}     -> the pack leader mints a fresh entry link for one member
// Nothing here changes the per-order link and token flow; the account sits on top of it.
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
  new Response(JSON.stringify(b), {
    status: s,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const APP = "https://coachzahidadil-mastermind.github.io/mastermind-forms/app/";
const DAYS = 60;

async function hash(t: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function mint() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const okMail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

async function buyerByToken(t: string) {
  if (!t || t.length < 20) return null;
  const h = await hash(t);
  const { data: row } = await supa
    .from("buyer_tokens")
    .select("id, buyer_id, expires_at, buyers(id, email, name, phone)")
    .eq("token_hash", h)
    .maybeSingle();
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return null;
  await supa.from("buyers").update({ last_seen_at: new Date().toISOString() }).eq("id", row.buyer_id);
  return (row as any).buyers;
}

async function newLink(buyerId: string) {
  const t = mint();
  await supa.from("buyer_tokens").insert({
    buyer_id: buyerId,
    token_hash: await hash(t),
    expires_at: new Date(Date.now() + DAYS * 86400_000).toISOString(),
  });
  return APP + "account/?t=" + t;
}

async function ensureBuyer(email: string, name?: string | null, phone?: string | null) {
  const e = email.trim().toLowerCase();
  if (!okMail(e)) return null;
  const { data: found } = await supa.from("buyers").select("id, email, name").eq("email", e).maybeSingle();
  if (found) return found;
  const { data: made } = await supa
    .from("buyers")
    .insert({ email: e, name: name || null, phone: phone || null })
    .select("id, email, name")
    .single();
  return made;
}

async function sendMail(to: string, link: string, name: string | null) {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("BUYER_EMAIL_FROM");
  if (!key || !from) return false; // no verified sender yet: the coach delivers the link
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "حسابك في أكاديمية ماستر مايند",
      html: `<div dir="rtl" style="font-family:system-ui,sans-serif;color:#123">
        <p>سلام${name ? " " + name : ""}،</p>
        <p>هاد الرابط كيفتح ليك حسابك: مشترياتك، تقدمك فالدورات، و شهاداتك. بلا كلمة سر.</p>
        <p><a href="${link}" style="background:#0F3D2E;color:#F5EFDF;padding:12px 22px;border-radius:10px;text-decoration:none">افتح حسابي</a></p>
        <p style="color:#666;font-size:13px">الرابط صالح ${DAYS} يوماً. إلا ما طلبتيش هاد الشي، تجاهل الرسالة.</p>
        <p style="color:#666;font-size:13px">أكاديمية ماستر مايند</p>
      </div>`,
    }),
  });
  return r.ok;
}

async function offer() {
  const { data } = await supa.from("app_settings").select("pack_seats").eq("id", 1).maybeSingle();
  return { seats: Number((data as any)?.pack_seats || 7) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url);

  // ---------- coach mints a link for a buyer ----------
  if (req.method === "POST" && u.searchParams.get("mint")) {
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: who } = await supa.auth.getUser(jwt);
    const coach = (Deno.env.get("COACH_EMAIL") || "").trim().toLowerCase();
    if (!who?.user || !coach || (who.user.email || "").toLowerCase() !== coach) return json({ error: "forbidden" }, 403);
    const body = await req.json().catch(() => ({}));
    let buyerId = body.buyer_id as string | undefined;
    if (!buyerId && body.order_no) {
      const { data: o } = await supa.from("orders").select("id, buyer_id, email, client_name, phone").eq("order_no", String(body.order_no).toUpperCase()).maybeSingle();
      if (!o) return json({ error: "no_order" }, 404);
      buyerId = o.buyer_id || undefined;
      if (!buyerId) {
        const given = String(body.email || "").trim().toLowerCase();
        if (!o.email && given) {
          await supa.from("orders").update({ email: given }).eq("id", o.id);
          o.email = given;
        }
        if (!o.email) return json({ error: "no_email", need: "add the buyer's email first" }, 400);
        const b = await ensureBuyer(o.email, o.client_name, o.phone);
        if (!b) return json({ error: "bad_email" }, 400);
        buyerId = b.id;
        await supa.from("orders").update({ buyer_id: b.id }).eq("id", o.id);
      }
    }
    if (!buyerId) return json({ error: "no_buyer" }, 400);
    const { data: b } = await supa.from("buyers").select("id, email, name, phone").eq("id", buyerId).maybeSingle();
    if (!b) return json({ error: "no_buyer" }, 404);
    const link = await newLink(b.id);
    const emailed = await sendMail(b.email, link, b.name);
    return json({ ok: true, link, emailed, buyer: b });
  }

  // ---------- a buyer asks for the link by email ----------
  if (req.method === "POST" && u.searchParams.get("request")) {
    const body = await req.json().catch(() => ({}));
    const b = await ensureBuyer(String(body.email || ""));
    if (!b) return json({ error: "bad_email" }, 400);
    const { data: orders } = await supa.from("orders").select("id").eq("buyer_id", b.id).limit(1);
    if (!orders || !orders.length) return json({ ok: true, emailed: false, known: false });
    const link = await newLink(b.id);
    const emailed = await sendMail(b.email, link, b.name);
    return json({ ok: true, emailed, known: true });
  }

  // ---------- claim an order link into an email account ----------
  if (req.method === "POST" && u.searchParams.get("claim")) {
    const body = await req.json().catch(() => ({}));
    const no = String(body.order_no || "").trim().toUpperCase();
    const tk = String(body.order_token || "").trim().toLowerCase();
    const { data: o } = await supa.from("orders").select("id, email, client_name, phone, buyer_id").eq("order_no", no).eq("access_token", tk).maybeSingle();
    if (!o) return json({ error: "invalid" }, 401);
    const b = await ensureBuyer(String(body.email || ""), o.client_name, o.phone);
    if (!b) return json({ error: "bad_email" }, 400);
    await supa.from("orders").update({ buyer_id: b.id, email: b.email }).eq("id", o.id);
    const link = await newLink(b.id);
    const emailed = await sendMail(b.email, link, b.name);
    return json({ ok: true, emailed, link: emailed ? undefined : link });
  }

  // ---------- the pack leader fills a seat ----------
  if (req.method === "POST" && u.searchParams.get("seat")) {
    const body = await req.json().catch(() => ({}));
    const leader = await buyerByToken(String(body.t || ""));
    if (!leader) return json({ error: "invalid" }, 401);
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    if (name.length < 2) return json({ error: "bad_name" }, 400);
    if (!okMail(email)) return json({ error: "bad_email" }, 400);

    const { data: made, error } = await supa.rpc("pack_add_seat", {
      p_leader_buyer: leader.id, p_name: name, p_email: email,
    });
    if (error) return json({ error: "server", detail: error.message }, 500);
    if (!made || (made as any).error) return json(made || { error: "server" }, (made as any)?.error === "full" ? 409 : 400);
    const seat = made as any;
    const link = await newLink(seat.buyer_id);
    const emailed = await sendMail(seat.email, link, seat.name);
    return json({
      ok: true,
      seat: { no: seat.order_no, name: seat.name, email: seat.email, link, emailed },
      seats_total: seat.seats_total,
      seats_used: seat.seats_used,
    });
  }

  // ---------- the pack leader mints a fresh link for one member ----------
  if (req.method === "POST" && u.searchParams.get("seatlink")) {
    const body = await req.json().catch(() => ({}));
    const leader = await buyerByToken(String(body.t || ""));
    if (!leader) return json({ error: "invalid" }, 401);
    const no = String(body.order_no || "").trim().toUpperCase();
    const { data: seat } = await supa
      .from("orders").select("id, order_no, buyer_id, parent_order_id")
      .eq("order_no", no).eq("kind", "seat").maybeSingle();
    if (!seat) return json({ error: "no_seat" }, 404);
    const { data: packRow } = await supa.from("orders").select("id, buyer_id").eq("id", (seat as any).parent_order_id).maybeSingle();
    if (!packRow || (packRow as any).buyer_id !== leader.id) return json({ error: "forbidden" }, 403);
    if (!seat.buyer_id) return json({ error: "no_buyer" }, 400);
    const link = await newLink(seat.buyer_id);
    return json({ ok: true, link });
  }

  // ---------- the account itself ----------
  const t = (u.searchParams.get("t") || "").trim();
  if (!t) return json({ error: "missing" }, 400);
  const buyer = await buyerByToken(t);
  if (!buyer) return json({ error: "invalid" }, 401);

  const { data: orders } = await supa
    .from("orders")
    .select("id, order_no, access_token, program, status, agreed_amount, currency, created_at, delivered_at, kind, seat_index, seat_name, seats_total, parent_order_id")
    .eq("buyer_id", buyer.id)
    .order("created_at", { ascending: false });

  const ids = (orders || []).map((o: any) => o.id);
  const parentIds = [...new Set((orders || []).map((o: any) => o.parent_order_id).filter(Boolean))] as string[];
  const { data: parents } = parentIds.length
    ? await supa.from("orders").select("id, client_name, order_no").in("id", parentIds)
    : { data: [] as any[] };
  const packIds = (orders || []).filter((o: any) => o.kind === "pack").map((o: any) => o.id);
  const { data: seats } = packIds.length
    ? await supa.from("orders")
      .select("id, order_no, client_name, email, seat_index, status, parent_order_id")
      .in("parent_order_id", packIds).order("seat_index")
    : { data: [] as any[] };
  const allIds = ids.concat((seats || []).map((s: any) => s.id));

  const { data: grants } = allIds.length
    ? await supa.from("library_grants").select("order_id, item_id, library_items(id, title, kind, program)").in("order_id", allIds)
    : { data: [] as any[] };
  const { data: progress } = allIds.length
    ? await supa.from("course_progress").select("order_id, lesson_id").in("order_id", allIds)
    : { data: [] as any[] };
  const { data: passes } = allIds.length
    ? await supa.from("course_passes").select("order_id, unit_id, score, total").in("order_id", allIds)
    : { data: [] as any[] };
  const { data: finals } = allIds.length
    ? await supa.from("course_finals").select("order_id, matched, of, passed, passed_at").in("order_id", allIds)
    : { data: [] as any[] };
  const { data: sessions } = allIds.length
    ? await supa.from("course_sessions").select("order_id, state, requested_at, decided_at").in("order_id", allIds).order("requested_at", { ascending: false })
    : { data: [] as any[] };

  const { data: courses } = await supa
    .from("courses")
    .select("id, title, library_item_id, units_expected, is_active")
    .eq("is_active", true);
  const { data: units } = await supa.from("course_units").select("id, course_id, is_active").eq("is_active", true);
  const { data: lessons } = await supa.from("course_lessons").select("id, unit_id");
  const { seats: seatsSetting } = await offer();

  // per-order course numbers, used for the buyer, the members and the pack leader
  const stats = (oid: string) => {
    const passed = (passes || []).filter((p: any) => p.order_id === oid);
    const fin = (finals || []).find((f: any) => f.order_id === oid);
    const done = (progress || []).filter((p: any) => p.order_id === oid).length;
    const sess = (sessions || []).filter((s: any) => s.order_id === oid);
    const sp = sess.find((s: any) => s.state === "passed") || null;
    return { passed, fin, done, sess, last: sess[0] || null, sp };
  };

  const courseFor = (o: any) => {
    const mine = (grants || []).filter((g: any) => g.order_id === o.id);
    const courseIds = mine
      .map((g: any) => (courses || []).find((c: any) => c.library_item_id === g.item_id)?.id)
      .filter(Boolean);
    if (!courseIds.length) return null;
    const cid = courseIds[0];
    const c = (courses || []).find((x: any) => x.id === cid);
    const cu = (units || []).filter((x: any) => x.course_id === cid);
    const cl = (lessons || []).filter((l: any) => cu.some((x: any) => x.id === l.unit_id));
    const st = stats(o.id);
    const certReady =
      cu.length >= Number((c as any)?.units_expected || 0) && cu.length > 0 &&
      st.passed.length === cu.length && !!st.fin?.passed && !!st.sp;
    return {
      title: (c as any)?.title || "",
      units_total: cu.length,
      units_passed: st.passed.length,
      lessons_total: cl.length,
      lessons_done: st.done,
      final_passed: !!st.fin?.passed,
      final_score: (st.fin as any)?.matched ?? null,
      final_total: (st.fin as any)?.of ?? null,
      session: {
        passed: !!st.sp,
        state: st.sp ? "passed" : st.last ? (st.last as any).state : null,
        requested_at: st.last ? (st.last as any).requested_at : null,
        decided_at: st.sp ? (st.sp as any).decided_at : null,
      },
      certificate_ready: certReady,
      finished_at: (st.sp as any)?.decided_at || (st.fin as any)?.passed_at || null,
      url: "../course/?o=" + encodeURIComponent(o.order_no) + "&t=" + encodeURIComponent(o.access_token),
    };
  };

  const out = (orders || []).map((o: any) => {
    const mine = (grants || []).filter((g: any) => g.order_id === o.id);
    const items = mine.map((g: any) => ({
      title: g.library_items?.title || "",
      kind: g.library_items?.kind || "other",
    }));
    const course = courseFor(o);

    let pack = null as any;
    if (o.kind === "pack") {
      const members = (seats || []).filter((s: any) => s.parent_order_id === o.id);
      const total = Number(o.seats_total || seatsSetting);
      pack = {
        seats_total: total,
        seats_used: members.length,
        members: members.map((s: any) => {
          const st = stats(s.id);
          return {
            no: s.order_no,
            name: s.client_name || null,
            email: s.email || null,
            units_passed: st.passed.length,
            final_passed: !!st.fin?.passed,
            session: st.sp ? "passed" : st.last ? (st.last as any).state : null,
            certificate_ready: !!st.sp && !!st.fin?.passed,
          };
        }),
      };
    }

    return {
      no: o.order_no,
      program: o.program,
      status: o.status,
      kind: o.kind || "single",
      amount: o.kind === "seat" ? null : o.agreed_amount,
      currency: o.currency,
      created_at: o.created_at,
      leader: (parents || []).find((p: any) => p.id === o.parent_order_id)?.client_name || null,
      leader_order: (parents || []).find((p: any) => p.id === o.parent_order_id)?.order_no || null,
      items,
      course,
      pack,
      library_url: "../library/?o=" + encodeURIComponent(o.order_no) + "&t=" + encodeURIComponent(o.access_token),
      certificate_url: course && course.certificate_ready
        ? "../course/certificate.html?o=" + encodeURIComponent(o.order_no) + "&t=" + encodeURIComponent(o.access_token)
        : null,
    };
  });

  return json({
    ok: true,
    buyer: { email: buyer.email, name: buyer.name },
    orders: out,
    totals: {
      orders: out.length,
      paid: out.filter((o: any) => o.status === "confirmed").length,
      certificates: out.filter((o: any) => o.certificate_url).length,
    },
  });
});
