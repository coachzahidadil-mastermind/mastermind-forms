// Course reader endpoint.
// GET  ?o=<order>&t=<token>              -> course structure + this order's progress
// GET  ?o&t&lesson=<id>                  -> one lesson (body) + neighbours
// POST ?o&t&done=<lesson id>             -> mark a lesson finished
// POST ?o&t&unit=<unit id>  {answers:[]} -> grade the unit check, record the pass
// GET  ?o&t&cert=1                       -> certificate data, only when every unit is passed
// Access: the order must hold the library_grants row for the course's library item.
import { createClient } from "npm:@supabase/supabase-js@2";
import { b2Presign } from "./b2.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const numOrNull = (v: unknown): number | null => (v === null || v === undefined || v === "" ? null : Number(v));
const json = (b: unknown, s = 200, cache = "no-store", extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(b), {
    status: s,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": cache, ...extra },
  });

// signed film links: minted once for a whole course, kept until an hour before they expire.
// minting them per request was the page's slowest step: one storage call per film and per poster.
const LINK_TTL = 12 * 60 * 60; // seconds, what the link is good for
const LINK_KEEP = LINK_TTL - 60 * 60; // reuse while at least an hour is left
const linkCache = new Map<string, { url: string; until: number }>();
async function signMany(paths: string[], seed: Map<string, string> = new Map()) {
  const out = new Map<string, string>();
  const need: string[] = [];
  const now = Date.now();
  for (const p of paths) {
    if (!p || out.has(p) || need.indexOf(p) >= 0) continue;
    const c = linkCache.get(p);
    if (c && c.until > now) { out.set(p, c.url); continue; }
    const kept = seed.get(p);
    if (kept) { out.set(p, kept); continue; }
    need.push(p);
  }
  if (need.length) {
    const { data } = await supa.storage.from("course-media").createSignedUrls(need, LINK_TTL);
    const rows: any[] = [];
    const until = new Date(Date.now() + LINK_KEEP * 1000).toISOString();
    for (const r of data || []) {
      if (r && r.path && r.signedUrl) {
        out.set(r.path, r.signedUrl);
        linkCache.set(r.path, { url: r.signedUrl, until: Date.now() + LINK_KEEP * 1000 });
        rows.push({ path: r.path, url: r.signedUrl, until });
      }
    }
    // keep the minted links for every instance, so a cold start does not pay for them again
    if (rows.length) await supa.from("course_media_links").upsert(rows, { onConflict: "path" }).then(() => {}, () => {});
  }
  return out;
}


// ---------- server-side grading ----------
// The browser never decides a score: every written answer is compared here with the model
// answer stored with the question. A request that claims a different count is refused.
const ANSWER_PASS = 0.5; // share of the model answer's content words the learner must carry
const AR_MARKS = /[\u064B-\u0652\u0670\u0640]/g;
const AR_STOP = new Set(("من في على عن الى الي التي الذي هذا هذه ما لا ان هو هي كان مع كل بعد قبل حتى او ثم به بها له لها ولا وما كما حين عند بين حيث ايضا قد لم لن اذا هناك لكن يا اي ايها كذلك ذلك تلك هؤلاء هم انت انتي انا نحن كانت يكون تكون سوف كما مثل غير بين").split(" "));
function normAr(s: string) {
  return String(s || "")
    .replace(AR_MARKS, "")
    .replace(/[\u0623\u0625\u0622]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
function contentTokens(s: string): string[] {
  return normAr(s).split(" ").filter((w) => w.length > 2 && !AR_STOP.has(w));
}
// how much of the model answer's content the learner's answer carries
function gradeAnswer(answer: string, model: string): number {
  const tm = contentTokens(model);
  if (!tm.length) return 1;
  const ta = new Set(contentTokens(answer));
  let hit = 0;
  for (const w of tm) if (ta.has(w)) hit++;
  return hit / tm.length;
}
const round2 = (n: number) => Math.round(n * 100) / 100;

async function pvSig(exp: string) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(Deno.env.get("PREVIEW_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("preview:" + exp));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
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
  const lessonId = (u.searchParams.get("lesson") || "").trim();
  const doneId = (u.searchParams.get("done") || "").trim();
  const unitId = (u.searchParams.get("unit") || "").trim();
  const cert = u.searchParams.get("cert");
  // ---------- coach preview: a signed link, read-only, writes nothing ----------
  const pv = (u.searchParams.get("pv") || "").trim();
  let preview = false;
  if (pv) {
    const [pexp, psig] = pv.split(".");
    const ok = !!pexp && !!psig && Number(pexp) * 1000 > Date.now() && psig === (await pvSig(pexp));
    if (!ok) return json({ error: "invalid" }, 401);
    preview = true;
  }
  // ---------- the owner: a session from the owner code opens every course, read-only ----------
  const os = (u.searchParams.get("os") || "").trim();
  const cslug = (u.searchParams.get("c") || "").trim();
  let ownerEmail: string | null = null;
  if (os) {
    ownerEmail = await ownerOk(os);
    if (!ownerEmail) return json({ error: "invalid" }, 401);
  }
  // ---------- the owner's own account: a signed-in identity on the list opens every course ----------
  // The app signs readers in with Supabase Auth; his email (or phone) on owner_identities is enough,
  // so no code and no token is needed on a device he is signed in on.
  if (!ownerEmail) {
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (jwt && jwt.split(".").length === 3) {
      const { data: au } = await supa.auth.getUser(jwt);
      const em = au && au.user && au.user.email ? String(au.user.email).toLowerCase() : "";
      const ph = au && au.user ? String(au.user.phone || (au.user.user_metadata && au.user.user_metadata.phone) || "") : "";
      const filters: string[] = [];
      if (em) filters.push("email.eq." + em);
      if (ph) filters.push("phone.eq." + ph);
      if (filters.length) {
        const { data: idn } = await supa.from("owner_identities").select("email").or(filters.join(",")).limit(1);
        if (idn && idn.length) ownerEmail = em || "owner";
      }
    }
  }
  // the owner's own order counts as the owner too, so the admin page works from his link alone
  let ownerOrder = false;
  if (!ownerEmail && o && t) {
    const { data: oo } = await supa.from("orders").select("order_no, status").eq("order_no", o).eq("access_token", t).maybeSingle();
    if (oo && oo.status === "confirmed" && oo.order_no === "OWNER-ZAHID") ownerOrder = true;
  }
  // ---------- the admin view: every training with its flags and how many learners own it ----------
  if (u.searchParams.get("admin")) {
    if (!ownerEmail && !ownerOrder) return json({ error: "forbidden" }, 403);
    const { data: cs } = await supa.from("courses")
      .select("slug, title, program, price, is_active, is_available, units_expected, library_item_id")
      .order("slug");
    const { data: ow } = await supa.from("orders").select("id").eq("order_no", "OWNER-ZAHID").maybeSingle();
    const { data: gr } = await supa.from("library_grants").select("item_id, order_id");
    const counts = new Map<string, number>();
    for (const g of gr || []) {
      if (ow && g.order_id === ow.id) continue; // the owner's own order is not a learner
      counts.set(g.item_id, (counts.get(g.item_id) || 0) + 1);
    }
    return json({
      ok: true,
      items: (cs || []).map((c: any) => ({
        slug: c.slug, title: c.title,
        price: c.price === null ? null : Number(c.price),
        active: !!c.is_active,
        available: c.is_available !== false,
        units_expected: Number(c.units_expected || 0),
        owners: counts.get(c.library_item_id) || 0,
      })),
    }, 200, "no-store");
  }
  // ---------- publish, hide or park one training (owner only) ----------
  if (u.searchParams.get("course_state")) {
    if (req.method !== "POST") return json({ error: "post" }, 405);
    if (!ownerEmail && !ownerOrder) return json({ error: "forbidden" }, 403);
    const slug = (u.searchParams.get("course_state") || "").trim();
    const body = await req.json().catch(() => ({}));
    const patch: Record<string, boolean> = {};
    if (typeof body.active === "boolean") patch.is_active = body.active;
    if (typeof body.available === "boolean") patch.is_available = body.available;
    if (!slug || !Object.keys(patch).length) return json({ error: "bad" }, 400);
    const { data: up, error } = await supa.from("courses").update(patch).eq("slug", slug).select("slug, is_active, is_available");
    if (error) return json({ error: "server" }, 500);
    return json({ ok: true, course: up && up[0] }, 200, "no-store");
  }

  // ---------- the trainings list: every active course, with this visitor's own state ----------
  if (u.searchParams.get("list")) {
    const isOwner = !!ownerEmail;
    const owns = new Set<string>();
    let hasOrder = false;
    if (!isOwner && o && t) {
      const { data: od } = await supa.from("orders").select("id, status").eq("order_no", o).eq("access_token", t).maybeSingle();
      if (od && od.status === "confirmed") {
        hasOrder = true;
        const { data: gs } = await supa.from("library_grants").select("item_id").eq("order_id", od.id);
        for (const g of gs || []) if (g.item_id) owns.add(g.item_id);
      }
    }
    const { data: cs } = await supa.from("courses")
      .select("slug, title, program, price, price_after, is_available, units_expected, library_item_id")
      .eq("is_active", true)
      .order("slug");
    const items = (cs || []).map((c: any) => {
      const owned = isOwner || (hasOrder && !!c.library_item_id && owns.has(c.library_item_id));
      const free = c.price !== null && Number(c.price) === 0;
      const soon = c.is_available === false;
      const state = owned ? "open" : soon ? "soon" : free ? "free" : "locked";
      return {
        slug: c.slug,
        title: c.title,
        program: c.program,
        state,
        price: soon ? null : numOrNull(c.price),
        price_after: soon ? null : numOrNull(c.price_after),
        units_expected: Number(c.units_expected || 0),
      };
    });
    return json({ ok: true, owner: isOwner, signed_in: hasOrder, items }, 200,
      (isOwner || hasOrder) ? "no-store" : "public, max-age=30, s-maxage=120");
  }

  // ---------- the opening film: public, before any order (value before payment) ----------
  if (u.searchParams.get("intro")) {
    if (!cslug) return json({ error: "no_course" }, 400);
    const { data: ic } = await supa
      .from("courses")
      .select("id, slug, is_active, is_available")
      .eq("slug", cslug)
      .eq("is_active", true)
      .maybeSingle();
    if (!ic || ic.is_available !== true) return json({ error: "unavailable" }, 403);
    const { data: im } = await supa
      .from("course_media")
      .select("storage_path, poster_path, duration_seconds, title")
      .eq("course_id", ic.id)
      .eq("kind", "intro")
      .eq("is_published", true)
      .limit(1)
      .maybeSingle();
    if (!im || !im.storage_path) return json({ error: "no_intro" }, 404);
    const paths = [im.storage_path, im.poster_path].filter(Boolean) as string[];
    const lk = await signMany(paths);
    return json(
      {
        ok: true,
        title: im.title || null,
        duration: im.duration_seconds || null,
        url: lk.get(im.storage_path) || null,
        poster: im.poster_path ? lk.get(im.poster_path) || null : null,
      },
      200,
      "public, max-age=60, s-maxage=300",
    );
  }
  // ---------- a free course (price 0): open to anyone, read-only, no order needed ----------
  let freeOpen = false;
  // free_units: the first N units open to a visitor with no order and no account, read-only.
  // The owner's rule: the customer sees the value before paying a dirham.
  let freeLimit = 0;
  let freeCourse: any = null;
  if (!preview && !ownerEmail && !o && !t && cslug) {
    const { data: fc } = await supa
      .from("courses")
      .select("id, slug, title, subtitle, program, library_item_id, is_active, units_expected, price, is_available, free_units")
      .eq("slug", cslug)
      .eq("is_active", true)
      .maybeSingle();
    // a free course is open only when it is also released: is_available stays the gate,
    // a price of 0 never overrides it
    if (fc && fc.is_available === true && fc.price !== null && Number(fc.price) === 0) freeOpen = true;
    // a course that is not released yet may still open its first units as a taste
    if (fc && fc.is_available === true && !freeOpen && Number(fc.free_units || 0) > 0) { freeLimit = Number(fc.free_units); freeCourse = fc; }
  }
  // ---------- a course that is not available yet: say so, never offer it for sale ----------
  if (!preview && !ownerEmail && !o && !t && cslug && !freeOpen && !freeLimit) {
    const { data: na } = await supa
      .from("courses")
      .select("slug, title, price, price_after, units_expected, is_available")
      .eq("slug", cslug)
      .eq("is_active", true)
      .maybeSingle();
    if (na && na.is_available === false)
      return json({ error: "unavailable", course: { slug: na.slug, title: na.title } }, 403);
  }
  // a visitor with no order still sees what the training costs: the price is public, the content is not
  if (!preview && !ownerEmail && !freeOpen && !freeLimit && (!o || !t)) {
    let card: any = null;
    if (cslug) {
      const { data: mc } = await supa
        .from("courses")
        .select("slug, title, subtitle, price, price_after, units_expected")
        .eq("slug", cslug)
        .eq("is_active", true)
        .maybeSingle();
      if (mc) card = { ...mc, price: numOrNull(mc.price), price_after: numOrNull(mc.price_after) };
    }
    return json({ error: "missing", course: card }, 400);
  }

  let order: any = null;
  let course: any = null;
  let owned: any[] = []; // every active course this order owns (an order can own several)
  if (ownerEmail) {
    const { data: co } = await supa
      .from("courses")
      .select("id, slug, title, subtitle, program, library_item_id, is_active, units_expected, price, price_after")
      .eq("slug", cslug || "money")
      .eq("is_active", true)
      .maybeSingle();
    if (!co) return json({ error: "no_course" }, 403);
    course = co;
    order = { id: null, order_no: "OWNER", client_name: "المالك", program: co.program, status: "confirmed" };
  } else if (freeOpen) {
    const { data: c } = await supa
      .from("courses")
      .select("id, slug, title, subtitle, program, library_item_id, is_active, units_expected, price, price_after")
      .eq("slug", cslug)
      .eq("is_active", true)
      .maybeSingle();
    if (!c) return json({ error: "no_course" }, 403);
    course = c;
    order = { id: null, order_no: "FREE", client_name: "", program: c.program, status: "confirmed" };
  } else if (freeLimit && freeCourse) {
    course = freeCourse;
    order = { id: null, order_no: "FREE", client_name: "", program: freeCourse.program, status: "confirmed" };
  } else if (preview) {
    const { data: c } = await supa
      .from("courses")
      .select("id, slug, title, subtitle, program, library_item_id, is_active, units_expected, price, price_after")
      .eq("slug", "network")
      .eq("is_active", true)
      .maybeSingle();
    if (!c) return json({ error: "no_course" }, 403);
    course = c;
    order = { id: null, order_no: "معاينة", client_name: "معاينة", program: c.program, status: "confirmed" };
  } else {
    const { data: o1 } = await supa
      .from("orders")
      .select("id, order_no, client_name, program, status")
      .eq("order_no", o)
      .eq("access_token", t)
      .maybeSingle();
    if (!o1) return json({ error: "invalid" }, 401);
    if (o1.status !== "confirmed") return json({ error: "not_confirmed", status: o1.status }, 403);
    order = o1;

    // which course does this order own? (grant on the course's library item)
    const { data: grants } = await supa
      .from("library_grants")
      .select("item_id, library_items(id, title, kind, is_active)")
      .eq("order_id", order.id);
    const itemIds = (grants || [])
      .filter((g: any) => g.library_items && g.library_items.is_active && g.library_items.kind === "course")
      .map((g: any) => g.item_id);
    if (!itemIds.length) return json({ error: "no_course" }, 403);

    // an order can own more than one course: never ask for a single row, it errors (PGRST116)
    // and the whole page died with no_course. List them, honour ?c=<slug>, else take the first.
    const { data: cs } = await supa
      .from("courses")
      .select("id, slug, title, subtitle, program, library_item_id, is_active, units_expected, price, price_after")
      .in("library_item_id", itemIds)
      .eq("is_active", true)
      .order("slug");
    owned = (cs || []) as any[];
    if (!owned.length) return json({ error: "no_course" }, 403);
    if (cslug) {
      course = owned.find((x: any) => x.slug === cslug) || owned[0];
    } else {
      // with no ?c=, open the course that actually has content, not the first slug in the alphabet
      const { data: cnt } = await supa
        .from("course_units").select("course_id").in("course_id", owned.map((x: any) => x.id)).eq("is_active", true);
      const tally: Record<string, number> = {};
      for (const r of (cnt || []) as any[]) tally[r.course_id] = (tally[r.course_id] || 0) + 1;
      course = owned.slice().sort((a: any, b: any) => (tally[b.id] || 0) - (tally[a.id] || 0))[0];
    }
  }

  // a preview never writes: marking done, unit checks and the final test are closed
  if (preview && req.method === "POST") return json({ error: "preview" }, 403);
  // a free-units visitor reads the open units and writes nothing
  if (freeLimit && req.method === "POST") return json({ error: "free_readonly" }, 403);
  // an owner session reads; progress, checks and the certificate stay the client's own record
  if (ownerEmail && req.method === "POST") return json({ error: "owner_readonly" }, 403);

  const tStart = performance.now();
  const empty = { data: [] as any[] };
  const noRow = { data: null as any };
  // every read that only needs the course and the order rides one round trip instead of ten
  const [annexesR, unitsR, doneR, passesR, finalRowR, finalQsR, sessionsR, mediaR, linksR] = await Promise.all([
    supa.from("course_annexes").select("id, idx, title, note").eq("course_id", course.id).order("idx"),
    supa.from("course_units").select("id, idx, title, summary, is_active, course_lessons(id, unit_id, idx, title), course_questions(count)").eq("course_id", course.id).eq("is_active", true).order("idx"),
    preview ? Promise.resolve(empty) : supa.from("course_progress").select("lesson_id").eq("order_id", order.id),
    preview ? Promise.resolve(empty) : supa.from("course_passes").select("unit_id, score, total").eq("order_id", order.id),
    preview ? Promise.resolve(noRow) : supa.from("course_finals").select("matched, of, passed, passed_at").eq("order_id", order.id).eq("course_id", course.id).maybeSingle(),
    supa.from("course_final_questions").select("id, idx, prompt, options, answer, answer_text, must_pass, source").eq("course_id", course.id).order("idx"),
    preview ? Promise.resolve(empty) : supa.from("course_sessions").select("id, requested_at, state, decided_at").eq("order_id", order.id).eq("course_id", course.id).order("requested_at", { ascending: false }),
    // films and posters ride with the rest: the row carries its course, so no second round trip
    supa.from("course_media").select("unit_id, lesson_id, storage_path, poster_path, duration_seconds, kind, is_published, title").eq("course_id", course.id).eq("is_published", true),
    supa.from("course_media_links").select("path, url, until").gte("until", new Date(Date.now() + 60 * 60 * 1000).toISOString()),
  ]);
  const annexes = annexesR.data as any[];
  const units = unitsR.data as any[];
  const done = doneR.data as any[];
  const passes = passesR.data as any[];
  const finalRow = finalRowR.data as any;
  const finalQs = finalQsR.data as any[];
  const sessions = sessionsR.data as any[];
  const tFirst = performance.now();

  // lessons arrived embedded in their units, so the page needs no second round trip
  const lessons: any[] = [];
  let anyQ = 0;
  for (const un of (units || []) as any[]) {
    for (const l of un.course_lessons || []) lessons.push({ id: l.id, unit_id: l.unit_id, idx: l.idx, title: l.title });
    const q = un.course_questions && un.course_questions[0] ? Number(un.course_questions[0].count || 0) : 0;
    anyQ += q;
  }
  lessons.sort((a: any, b: any) => a.idx - b.idx);
  // a course with no unit check has nothing to pass, so the sequential lock would shut every
  // unit after the first for good: when there is no question anywhere, do not lock
  const noChecks = anyQ === 0;
  const mediaRows = mediaR.data as any[];
  const keptLinks = new Map<string, string>();
  for (const r of (linksR.data || []) as any[]) if (r && r.path && r.url) keptLinks.set(r.path, r.url);
  const tSecond = performance.now();

  // films and posters: one batch of signed links for the whole course, reused across requests
  const wantPaths: string[] = [];
  for (const m of mediaRows || []) {
    if (m.storage_path) wantPaths.push(m.storage_path);
    if (m.poster_path) wantPaths.push(m.poster_path);
  }
  const links = await signMany(wantPaths, keptLinks);
  const tSign = performance.now();
  const mediaMap = new Map<string, any>();   // unit-level recordings
  const lessonMedia = new Map<string, any>(); // one film per lesson
  let introMedia: any = null;                 // the opening film, before unit one
  for (const m of mediaRows || []) {
    const item = {
      url: (m.storage_path && links.get(m.storage_path)) || null,
      poster: (m.poster_path && links.get(m.poster_path)) || null,
      duration: m.duration_seconds,
      kind: m.kind,
      title: m.title || null,
    };
    if (m.kind === "intro") { introMedia = introMedia || item; continue; }
    if (m.lesson_id) lessonMedia.set(m.lesson_id, item);
    else if (m.unit_id) mediaMap.set(m.unit_id, item);
  }
  // ---------- Backblaze B2: the coaching-1 films, one private object per lesson part ----------
  // A lesson plays from B2 when the bucket is configured; the Supabase film stays as it is for
  // every other course, so nothing that works today changes.
  const B2 = {
    keyId: Deno.env.get("B2_KEY_ID") || "",
    appKey: Deno.env.get("B2_APP_KEY") || "",
    bucket: Deno.env.get("B2_BUCKET") || "mastermind-media",
    endpoint: Deno.env.get("B2_ENDPOINT") || "s3.eu-central-003.backblazeb2.com",
    region: Deno.env.get("B2_REGION") || "eu-central-003",
  };
  if (B2.keyId && B2.appKey && (course as any).slug === "coaching-1") {
    // The films belong to the UNIT (7 units x 3 parts), not to the lesson: every unit has one
    // film in three parts, and its second lesson is exercises with no video. Key: u{unit}-p{part}.
    for (const un of units as any[]) {
      if (!un || un.idx < 1 || un.idx > 7) continue;
      const parts: string[] = [];
      for (let p = 1; p <= 3; p++) {
        const link = await b2Presign(B2, `coaching-1/u${un.idx}-p${p}.mp4`, 3600);
        if (link) parts.push(link);
      }
      if (!parts.length) continue;
      const inUnit = (lessons as any[]).filter((l) => l.unit_id === un.id).sort((a, b) => a.idx - b.idx);
      const target = inUnit[0];
      if (!target) continue;
      const cur: any = lessonMedia.get(target.id) || { poster: null, duration: null, title: null };
      lessonMedia.set(target.id, { ...cur, kind: "video", url: parts[0], parts, source: "b2" });
      const unitCur: any = mediaMap.get(un.id) || { poster: null, duration: null, title: null };
      mediaMap.set(un.id, { ...unitCur, kind: "video", url: parts[0], parts, source: "b2" });
    }
  }
  const doneSet = new Set((done || []).map((d: any) => d.lesson_id));
  const passMap = new Map((passes || []).map((p: any) => [p.unit_id, p]));
  const finalTotal = (finalQs || []).length;
  const lastSession = (sessions || [])[0] || null;
  const sessionPassed = (sessions || []).find((x: any) => x.state === "passed") || null;
  const timing = `db1;dur=${(tFirst - tStart).toFixed(0)}, db2;dur=${(tSecond - tFirst).toFixed(0)}, sign;dur=${(tSign - tSecond).toFixed(0)}`;
  // only a page that carries nobody's progress may sit in a shared cache
  const cacheFor = (preview || freeOpen) && !ownerEmail
    ? "public, max-age=20, s-maxage=180, stale-while-revalidate=600"
    : "no-store";

  const expected = Number((course as any).units_expected || 0);
  const allActive = (units || []).filter((x: any) => x.is_active);
  const allUnitsPassed =
    allActive.length > 0 &&
    allActive.length >= expected &&
    allActive.every((x: any) => passMap.has(x.id));
  const certReady = allUnitsPassed && !!finalRow && finalRow.passed === true && !!sessionPassed;

  // ---------- the private exam session with the coach ----------
  if (u.searchParams.get("session")) {
    if (preview) return json({ error: "preview" }, 403);
    if (!allUnitsPassed || !(finalRow && finalRow.passed)) return json({ error: "locked" }, 403);
    if (sessionPassed) return json({ ok: true, state: "passed" });
    if (lastSession && lastSession.state === "requested") return json({ ok: true, state: "requested" });
    const { error } = await supa.from("course_sessions").insert({ order_id: order.id, course_id: course.id });
    if (error) return json({ error: "server" }, 500);
    return json({ ok: true, state: "requested" });
  }

  // ---------- final mastery test (unit nine): 12 written answers, 10 right, legal ones all right ----------
  if (u.searchParams.get("final")) {
    if (req.method === "POST" && preview) return json({ error: "preview" }, 403);
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const answers: string[] = Array.isArray(body.answers) ? body.answers.map((a: any) => String(a === 0 ? "0" : a || "").trim()) : [];
      if (!finalTotal) return json({ error: "no_final" }, 400);
      if (!allUnitsPassed) return json({ error: "locked" }, 403);
      // a multiple-choice exam is graded by the stored answer index, never by the browser
      const mcq = (finalQs || []).every((q: any) => Array.isArray(q.options) && q.options.length >= 2 && typeof q.answer === "number");
      const LETTERS: Record<string, number> = { "أ": 0, "ا": 0, "ب": 1, "ج": 2, "د": 3 };
      const picks: number[] = mcq
        ? answers.map((a) => {
          const t = a.trim();
          if (/^[0-9]+$/.test(t)) return Number(t);
          return LETTERS[t] ?? -1;
        })
        : [];
      if (mcq) {
        if (picks.length !== finalTotal || picks.some((n) => n < 0 || n > 3))
          return json({ error: "answers_incomplete", need: finalTotal, kind: "choice" }, 400);
      } else if (answers.length !== finalTotal || answers.some((a) => a.length < 25)) {
        return json({ error: "answers_incomplete", need: finalTotal, min_chars: 25 }, 400);
      }
      const revealed = (finalQs || []).map((q: any) => ({
        idx: q.idx,
        prompt: q.prompt,
        answer: mcq ? q.answer_text : q.answer_text,
        correct: mcq ? q.answer : undefined,
        options: mcq ? q.options : undefined,
        must_pass: q.must_pass,
        source: q.source || null,
      }));
      // graded here: choice index for a multiple-choice exam, model-answer match otherwise
      const per = mcq
        ? picks.map((pick, i) => (pick === (finalQs as any[])[i].answer ? 1 : 0))
        : (finalQs || []).map((q: any, i: number) => gradeAnswer(answers[i], q.answer_text));
      const matched = per.filter((s: number) => s >= ANSWER_PASS).length;
      const legalOk = (finalQs || []).every((q: any, i: number) => !q.must_pass || per[i] >= ANSWER_PASS);
      const claimed = typeof body.matched === "number" ? Math.max(0, Math.min(finalTotal, Math.round(body.matched))) : null;
      if ((claimed !== null && claimed !== matched) || (typeof body.legal_ok === "boolean" && body.legal_ok !== legalOk))
        return json({ error: "score_mismatch", computed: matched, claimed, legal_ok: legalOk, total: finalTotal, per: per.map(round2) }, 409);
      await supa.from("course_attempts").insert({
        order_id: order.id, unit_id: null, answers, matched, of: finalTotal,
      }).then(() => {}, () => {});
      const need = Math.ceil(finalTotal * 10 / 12);
      const passed = matched >= need && legalOk;
      if (passed) {
        await supa.from("course_finals").upsert(
          { order_id: order.id, course_id: course.id, matched, of: finalTotal, legal_ok: legalOk, passed: true, passed_at: new Date().toISOString() },
          { onConflict: "order_id,course_id" },
        );
      }
      return json({ ok: true, revealed, total: finalTotal, matched, legal_ok: legalOk, need, passed });
    }
    if (!finalTotal) return json({ error: "no_final" }, 400);
    // the owner reads the exam as a preview; a learner opens it only after every unit is passed
    if (!allUnitsPassed && !preview && !ownerEmail) return json({ error: "locked" }, 403);
    return json({
      ok: true,
      course: { title: course.title },
      total: finalTotal,
      questions: (finalQs || []).map((q: any) => ({
        id: q.id,
        idx: q.idx,
        prompt: q.prompt,
        options: Array.isArray(q.options) ? q.options : null,
        must_pass: q.must_pass,
        source: q.source || null,
      })),
      passed: !!(finalRow && finalRow.passed),
      score: finalRow ? finalRow.matched : null,
    });
  }

  if (cert) {
    if (!order || !order.id) return json({ error: "read_only" }, 403);
    const all = allActive;
    const eligible = certReady;
    return json({
      ok: true,
      eligible,
      name: order.client_name,
      order_no: order.order_no,
      course: { title: course.title, subtitle: course.subtitle },
      units: all.length,
      units_expected: expected,
    free_limit: freeLimit,
      final_score: finalRow ? finalRow.matched : null,
      final_total: finalTotal,
      finished_at: eligible ? (sessionPassed && sessionPassed.decided_at) || (finalRow && finalRow.passed_at) : null,
    });
  }

  // ---------- unit check: written answers, model answers revealed, pass at 5 of 6 ----------
  if (req.method === "POST" && unitId) {
    if (!order || !order.id) return json({ error: "read_only" }, 403);
    const body = await req.json().catch(() => ({}));
    const answers: string[] = Array.isArray(body.answers) ? body.answers.map((a: any) => String(a || "").trim()) : [];
    const { data: qs } = await supa
      .from("course_questions")
      .select("id, idx, prompt, answer_text")
      .eq("unit_id", unitId)
      .order("idx");
    if (!qs || !qs.length) return json({ error: "no_check" }, 400);
    const total = qs.length;
    if (answers.length !== total || answers.some((a) => a.length < 25))
      return json({ error: "answers_incomplete", need: total, min_chars: 25 }, 400);

    // the score is the server's own; a claim that disagrees with it is refused
    const per = qs.map((q: any, i: number) => gradeAnswer(answers[i], q.answer_text));
    const matched = per.filter((s: number) => s >= ANSWER_PASS).length;
    const claimed = typeof body.matched === "number" ? Math.max(0, Math.min(total, Math.round(body.matched))) : null;
    if (claimed !== null && claimed !== matched)
      return json({ error: "score_mismatch", computed: matched, claimed, total, per: per.map(round2) }, 409);
    const revealed = qs.map((q: any) => ({ idx: q.idx, prompt: q.prompt, answer: q.answer_text }));
    await supa.from("course_attempts").insert({
      order_id: order.id, unit_id: unitId, answers, matched, of: total,
    });

    const passed = matched >= Math.ceil(total * 0.8);
    if (passed) {
      await supa.from("course_passes").upsert(
        { order_id: order.id, unit_id: unitId, score: matched, total, matched, of: total, passed_at: new Date().toISOString() },
        { onConflict: "order_id,unit_id" },
      );
      // a passed unit means its lessons are behind the buyer: tick them, so the
      // lessons counter matches the units counter instead of showing 1/99
      const { data: ul } = await supa.from("course_lessons").select("id").eq("unit_id", unitId);
      if (ul && ul.length) {
        await supa.from("course_progress").upsert(
          ul.map((l: any) => ({ order_id: order.id, lesson_id: l.id })),
          { onConflict: "order_id,lesson_id", ignoreDuplicates: true },
        );
      }
    }
    return json({ ok: true, revealed, total, matched, passed });
  }

  // ---------- unit check questions (no answers) ----------
  const askUnit = (u.searchParams.get("questions") || "").trim();
  if (askUnit) {
    const unit = (units || []).find((x: any) => x.id === askUnit);
    if (!unit) return json({ error: "not_found" }, 404);
    const prev = (units || []).find((x: any) => x.idx === unit.idx - 1);
    const unlocked = preview || noChecks || !!ownerEmail || unit.idx === 1 || !prev || passMap.has(prev.id) || passMap.has(unit.id);
    if (!unlocked) return json({ error: "locked" }, 403);
    const { data: qs } = await supa
      .from("course_questions")
      .select("id, idx, prompt")
      .eq("unit_id", askUnit)
      .order("idx");
    return json({
      ok: true,
      unit: { id: unit.id, idx: unit.idx, title: unit.title },
      questions: (qs || []).map((q: any) => ({ id: q.id, idx: q.idx, prompt: q.prompt })),
    });
  }

  // ---------- mark a lesson finished ----------
  if (req.method === "POST" && doneId) {
    if (!order || !order.id) return json({ error: "read_only" }, 403);
    const { error } = await supa
      .from("course_progress")
      .upsert({ order_id: order.id, lesson_id: doneId }, { onConflict: "order_id,lesson_id" });
    if (error) return json({ error: "server" }, 500);
    return json({ ok: true });
  }

  // ---------- one annex (reference reading, unscored) ----------
  const annexId = (u.searchParams.get("annex") || "").trim();
  if (annexId) {
    const { data: a } = await supa
      .from("course_annexes")
      .select("id, idx, title, note, body")
      .eq("id", annexId)
      .eq("course_id", course.id)
      .maybeSingle();
    if (!a) return json({ error: "not_found" }, 404);
    return json({ ok: true, annex: a });
  }

  // ---------- the coaching-1 films: one film per UNIT, three parts, keyed u{unit}-p{part} ----------
  // The lesson route runs before the unit map is built, so it asks for its own film here.
  const filmFor = async (lesson: any, unit: any) => {
    const cslug = String((course as any).slug || "");
    if (cslug !== "coaching-1") return null;
    const idx = Number(unit && unit.idx);
    if (!(idx >= 1 && idx <= 7)) return null;
    if (Number(lesson && lesson.idx) !== 1) return null; // the second lesson of a unit is exercises
    const conf = {
      keyId: Deno.env.get("B2_KEY_ID") || "",
      appKey: Deno.env.get("B2_APP_KEY") || "",
      bucket: Deno.env.get("B2_BUCKET") || "mastermind-media",
      endpoint: Deno.env.get("B2_ENDPOINT") || "s3.eu-central-003.backblazeb2.com",
      region: Deno.env.get("B2_REGION") || "eu-central-003",
    };
    if (!conf.keyId || !conf.appKey) return null;
    const parts: string[] = [];
    for (let p = 1; p <= 3; p++) {
      const link = await b2Presign(conf, `coaching-1/u${idx}-p${p}.mp4`, 3600);
      if (link) parts.push(link);
    }
    if (!parts.length) return null;
    return { kind: "video", url: parts[0], parts, source: "b2", poster: null, duration: null, title: null };
  };

  // ---------- one lesson ----------
  if (lessonId) {
    const { data: lesson } = await supa
      .from("course_lessons")
      .select("id, unit_id, idx, title, body")
      .eq("id", lessonId)
      .maybeSingle();
    if (!lesson) return json({ error: "not_found" }, 404);
    const unit = (units || []).find((x: any) => x.id === lesson.unit_id);
    if (!unit) return json({ error: "not_found" }, 404);
    // the unit must be unlocked
    const idx = unit.idx;
    const prev = (units || []).find((x: any) => x.idx === idx - 1);
    const unlocked = preview || noChecks || !!ownerEmail || idx === 1 || !prev || passMap.has(prev.id) || passMap.has(unit.id);
    if (!unlocked) return json({ error: "locked" }, 403);
    const inUnit = (lessons || []).filter((x: any) => x.unit_id === unit.id).sort((a: any, b: any) => a.idx - b.idx);
    const at = inUnit.findIndex((x: any) => x.id === lesson.id);
    return json({
      ok: true,
      lesson,
      unit: { id: unit.id, idx: unit.idx, title: unit.title },
      prev: at > 0 ? inUnit[at - 1].id : null,
      next: at >= 0 && at < inUnit.length - 1 ? inUnit[at + 1].id : null,
      done: doneSet.has(lesson.id),
      media: (await filmFor(lesson, unit)) || lessonMedia.get(lesson.id) || null,
    }, 200, cacheFor, { "Server-Timing": timing });
  }

  // ---------- structure ----------
  const structure = (units || []).map((un: any) => {
    const ls = (lessons || []).filter((x: any) => x.unit_id === un.id).sort((a: any, b: any) => a.idx - b.idx);
    const prev = (units || []).find((x: any) => x.idx === un.idx - 1);
    const unlocked = preview || noChecks || !!ownerEmail || un.idx === 1 || !prev || passMap.has(prev.id) || passMap.has(un.id);
    const p: any = passMap.get(un.id);
    return {
      id: un.id,
      idx: un.idx,
      title: un.title,
      summary: un.summary,
      locked: !unlocked,
      passed: !!p,
      score: p ? p.score : null,
      total: p ? p.total : null,
      media: unlocked ? (mediaMap.get(un.id) || null) : null,
      lessons: ls.map((l: any) => ({ id: l.id, idx: l.idx, title: l.title, done: doneSet.has(l.id), media: unlocked ? (lessonMedia.get(l.id) || null) : null })),
    };
  });
  const allLessons = structure.flatMap((s: any) => s.lessons);
  return json({
    ok: true,
    preview,
    order: { no: order.order_no, name: order.client_name },
    course: {
      title: course.title,
      subtitle: course.subtitle,
      program: course.program,
      slug: course.slug,
      price: numOrNull(course.price),
      price_after: numOrNull(course.price_after),
    },
    courses: owned.map((x: any) => ({ slug: x.slug, title: x.title })),
    units_expected: expected,
    // how many first units are open to a visitor with no order and no account:
    // the page shows «الوحدة 1 مجانية» only when the server says so.
    free_limit: freeLimit,
    intro: introMedia,
    annexes: (annexes || []).map((a: any) => ({ id: a.id, idx: a.idx, title: a.title })),
    session: {
      passed: !!sessionPassed,
      state: sessionPassed ? "passed" : lastSession ? lastSession.state : null,
      decided_at: sessionPassed ? sessionPassed.decided_at : null,
    },
    certificate_ready: certReady,
    final: {
      exists: finalTotal > 0,
      total: finalTotal,
      unlocked: allUnitsPassed || preview || !!ownerEmail,
      passed: !!(finalRow && finalRow.passed),
      score: finalRow ? finalRow.matched : null,
    },
    units: structure,
    progress: {
      lessons_done: allLessons.filter((l: any) => l.done).length,
      lessons_total: allLessons.length,
      units_passed: structure.filter((s: any) => s.passed).length,
      units_total: structure.length,
    },
  }, 200, cacheFor, { "Server-Timing": timing });
});
