// Lesson endpoint for video courses (first course: «الذكاء المالي»).
// Access: ?o=<order_no>&t=<access_token> — the order must be confirmed and hold the
// library grant for the course's library item. Nothing else opens a lesson.
// Media: a signed link valid for fifteen minutes, minted on every request, so a copied
// URL dies quickly and pressing play always gets a fresh one.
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

const TTL = 60 * 15; // fifteen minutes, refreshed on play
const SLUG = "money";

function pct(done: number, total: number) {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}


async function ownerOk(os: string) {
  if (!os) return null;
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(os));
  const h = [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const { data: s } = await supa
    .from("owner_sessions").select("email, expires_at, revoked_at").eq("token_hash", h).maybeSingle();
  if (!s || s.revoked_at || new Date(s.expires_at) < new Date()) return null;
  return s.email as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url);
  const o = (u.searchParams.get("o") || "").trim().toUpperCase();
  const t = (u.searchParams.get("t") || "").trim().toLowerCase();
  const lessonParam = (u.searchParams.get("lesson") || "").trim();
  const doneParam = (u.searchParams.get("done") || "").trim();
  const lang = (u.searchParams.get("lang") || "ar").trim().toLowerCase() === "fr" ? "fr" : "ar";
  // ---------- the owner: a session from the owner code opens every course, read-only ----------
  const os = (u.searchParams.get("os") || "").trim();
  const cslug = (u.searchParams.get("c") || "").trim();
  let ownerEmail: string | null = null;
  if (os) {
    ownerEmail = await ownerOk(os);
    if (!ownerEmail) return json({ error: "invalid" }, 401);
  }
  if (!ownerEmail && (!o || !t)) return json({ error: "missing" }, 400);
  if (ownerEmail && req.method === "POST") return json({ error: "owner_readonly" }, 403);

  // ---------- who is asking ----------
  let order: any = null;
  if (ownerEmail) {
    order = { id: null, order_no: "OWNER", client_name: "المالك", status: "confirmed" };
  } else {
    const { data: o1 } = await supa
      .from("orders")
      .select("id, order_no, client_name, status")
      .eq("order_no", o)
      .eq("access_token", t)
      .maybeSingle();
    if (!o1) return json({ error: "invalid" }, 401);
    if (o1.status !== "confirmed") return json({ error: "not_confirmed", status: o1.status }, 403);
    order = o1;
  }

  // ---------- which course ----------
  // the owner opens any active course; a client opens the ones this order owns. An order can
  // own several courses, so list them and never ask for one row (that errors and kills the page).
  let course: any = null;
  let owned: any[] = [];
  if (ownerEmail) {
    const { data: co } = await supa
      .from("courses")
      .select("id, slug, title, title_fr, subtitle, subtitle_fr, library_item_id")
      .eq("slug", cslug || SLUG)
      .eq("is_active", true)
      .maybeSingle();
    course = co || null;
    if (course) owned = [course];
  } else {
    const { data: grants } = await supa
      .from("library_grants")
      .select("item_id, library_items(kind, is_active)")
      .eq("order_id", order.id);
    const itemIds = (grants || [])
      .filter((g: any) => g.library_items && g.library_items.is_active && g.library_items.kind === "course")
      .map((g: any) => g.item_id);
    if (itemIds.length) {
      const { data: cs } = await supa
        .from("courses")
        .select("id, slug, title, title_fr, subtitle, subtitle_fr, library_item_id")
        .in("library_item_id", itemIds)
        .eq("is_active", true)
        .order("slug");
      owned = (cs || []) as any[];
      if (cslug) {
        course = owned.find((x: any) => x.slug === cslug) || owned[0] || null;
      } else if (owned.length) {
        // no ?c=: open the course that actually has content
        const { data: cnt } = await supa
          .from("course_units").select("course_id").in("course_id", owned.map((x: any) => x.id)).eq("is_active", true);
        const tally: Record<string, number> = {};
        for (const r of (cnt || []) as any[]) tally[r.course_id] = (tally[r.course_id] || 0) + 1;
        course = owned.slice().sort((a: any, b: any) => (tally[b.id] || 0) - (tally[a.id] || 0))[0];
      }
    }
  }
  if (!course) return json({ error: "no_course" }, 404);

  // ---------- the gate: a confirmed order that owns this course ----------
  const { data: grant } = ownerEmail ? { data: { item_id: course.library_item_id } as any } : await supa
    .from("library_grants")
    .select("item_id")
    .eq("order_id", order.id)
    .eq("item_id", course.library_item_id)
    .maybeSingle();
  if (!grant) return json({ error: "not_entitled" }, 403);

  // ---------- structure ----------
  const { data: units } = await supa
    .from("course_units").select("id, idx, title, is_active")
    .eq("course_id", course.id).eq("is_active", true).order("idx");
  const unitIds = (units || []).map((x: any) => x.id);
  // idx restarts inside every unit, so the only honest order is the unit's own, then the lesson's.
  const unitBy = new Map<string, any>((units || []).map((u: any, i: number) => [u.id, { order: i, idx: u.idx, title: u.title }]));
  const { data: lessonsRaw } = unitIds.length
    ? await supa.from("course_lessons").select("id, unit_id, idx, title, title_fr, body, script").in("unit_id", unitIds)
    : { data: [] as any[] };
  const lessons = (lessonsRaw || []).slice().sort((a: any, b: any) => {
    const ua = unitBy.get(a.unit_id) || { order: 0 }, ub = unitBy.get(b.unit_id) || { order: 0 };
    return (ua.order - ub.order) || (a.idx - b.idx);
  });
  const lessonIds = lessons.map((x: any) => x.id);
  const { data: media } = lessonIds.length
    ? await supa.from("course_media")
        .select("lesson_id, storage_path, poster_path, duration_seconds, kind, is_published")
        .in("lesson_id", lessonIds).eq("is_published", true)
    : { data: [] as any[] };
  const mediaBy = new Map((media || []).map((m: any) => [m.lesson_id, m]));
  const { data: doneRows } = await supa.from("course_progress").select("lesson_id").eq("order_id", order.id);
  const doneSet = new Set((doneRows || []).map((d: any) => d.lesson_id));

  const list = lessons.map((l: any) => {
    const m = mediaBy.get(l.id);
    const u = unitBy.get(l.unit_id) || { idx: null, title: "" };
    return {
      id: l.id,
      idx: l.idx,
      unit_idx: u.idx,
      unit_title: u.title,
      title: lang === "fr" && l.title_fr ? l.title_fr : l.title,
      duration: m ? m.duration_seconds : null,
      done: doneSet.has(l.id),
      has_media: !!m,
    };
  });
  // the counter counts the numbered lessons only: «الفكرة المركزية», worksheets and the
  // mastery line stay in the unit list but must not inflate «101 lessons» for a client.
  const numbered = new Set(list.filter((x: any) => /^\s*الدرس\s*\d+\s*\.\s*\d+/.test(x.title || "")).map((x: any) => x.id));
  const total = numbered.size;
  const doneCount = list.filter((x) => x.done && numbered.has(x.id)).length;

  // ---------- mark one lesson finished ----------
  if (req.method === "POST" && doneParam) {
    const target = list.find((x) => x.id === doneParam || String(x.idx) === doneParam);
    if (!target) return json({ error: "no_lesson" }, 404);
    const { error } = await supa
      .from("course_progress")
      .upsert({ order_id: order.id, lesson_id: target.id }, { onConflict: "order_id,lesson_id" });
    if (error) return json({ error: "server" }, 500);
    const doneAfter = new Set(doneSet); doneAfter.add(target.id);
    let doneN = 0;
    doneAfter.forEach((id) => { if (numbered.has(id)) doneN++; });
    return json({
      ok: true,
      lesson_id: target.id,
      progress: { done: doneN, total, pct: pct(doneN, total) },
    });
  }

  // ---------- one lesson, with a fresh fifteen-minute link ----------
  if (lessonParam) {
    const target = list.find((x) => x.id === lessonParam || String(x.idx) === lessonParam) || list[0];
    if (!target) return json({ error: "no_lesson" }, 404);
    const m = mediaBy.get(target.id);
    let url: string | null = null;
    let poster: string | null = null;
    if (m) {
      const { data: signed } = await supa.storage.from("course-media").createSignedUrl(m.storage_path, TTL);
      url = signed?.signedUrl || null;
      if (m.poster_path) {
        const { data: ps } = await supa.storage.from("course-media").createSignedUrl(m.poster_path, TTL);
        poster = ps?.signedUrl || null;
      }
    }
    return json({
      ok: true,
      student: order.client_name,
      course: { title: lang === "fr" && course.title_fr ? course.title_fr : course.title, subtitle: lang === "fr" && course.subtitle_fr ? course.subtitle_fr : course.subtitle },
      lesson: { ...target, body: (lessons || []).find((l: any) => l.id === target.id)?.body || "", script: (lessons || []).find((l: any) => l.id === target.id)?.script || "" },
      media: { url, poster, duration: m ? m.duration_seconds : null, expires_in: TTL },
      lessons: list,
      progress: { done: doneCount, total, pct: pct(doneCount, total) },
    });
  }

  // ---------- the course index ----------
  return json({
    ok: true,
    student: order.client_name,
    course: { title: lang === "fr" && course.title_fr ? course.title_fr : course.title, subtitle: lang === "fr" && course.subtitle_fr ? course.subtitle_fr : course.subtitle },
    lessons: list,
    progress: { done: doneCount, total, pct: pct(doneCount, total) },
  });
});
