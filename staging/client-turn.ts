// supabase/functions/client-turn/index.ts  (Deno). NOT deployed yet.
// POST { action: 'start' | 'message' | 'finish', session_id?, message?, language? } with the client's own JWT.
// Response to the client: { session_id, status, reply } only. Scores and reports never leave the database.
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (both injected by Supabase), LLM_PROVIDER, LLM_API_KEY, LLM_MODEL.
// Optional: AUTO_ASSESS=true (assess a follow-up when it closes; default off until Adil decides), LLM_MODEL_SCORING (ASSESSMENT and COACHING_SUPPORT), LLM_BASE_URL, ALLOWED_ORIGIN, MAX_TURNS.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { handleFollowup, followupConfig } from './followup.ts';
import { makeModel } from './model.ts';
import { clientView } from './core.ts';
const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: {
    persistSession: false
  }
});
const model = makeModel({
  provider: Deno.env.get('LLM_PROVIDER'),
  apiKey: Deno.env.get('LLM_API_KEY'),
  model: Deno.env.get('LLM_MODEL'),
  scoringModel: Deno.env.get('LLM_MODEL_SCORING') ?? undefined,
  baseUrl: Deno.env.get('LLM_BASE_URL')
});
const db = {
  async rpc (name, args) {
    const { data, error } = await admin.rpc(name, {
      p: args
    });
    if (error) throw new Error(name + ': ' + error.message);
    return data;
  }
};
const origin = Deno.env.get('ALLOWED_ORIGIN') ?? '*';
const cors = {
  'access-control-allow-origin': origin,
  'access-control-allow-headers': 'authorization, content-type, apikey',
  'access-control-allow-methods': 'POST, OPTIONS'
};
const json = (b, s = 200)=>new Response(JSON.stringify(b), {
    status: s,
    headers: {
      ...cors,
      'content-type': 'application/json'
    }
  });
Deno.serve(async (req)=>{
  if (req.method === 'OPTIONS') return new Response(null, {
    headers: cors
  });
  if (req.method !== 'POST') return json({
    error: 'method_not_allowed'
  }, 405);
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, '');
  const { data: u, error } = await admin.auth.getUser(token);
  if (error || !u?.user) return json({
    error: 'unauthorized'
  }, 401);
  let body;
  try {
    body = await req.json();
  } catch  {
    return json({
      error: 'bad_request'
    }, 400);
  }
  const config = {
    ...followupConfig,
    maxTurns: Number(Deno.env.get('MAX_TURNS') ?? followupConfig.maxTurns),
    log: (e)=>console.log(JSON.stringify(e))
  };
  try {
    const r = await handleFollowup({
      db,
      model,
      config,
      autoAssess: Deno.env.get('AUTO_ASSESS') === 'true'
    }, u.user.id, body);
    if (r.pipeline) {
      const p = r.pipeline.catch((e)=>console.log(JSON.stringify({
          stage: 'pipeline_failed',
          error: String(e).slice(0, 300)
        })));
      // @ts-ignore EdgeRuntime is provided by Supabase
      if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(p);
    }
    return json(clientView(r));
  } catch (e) {
    const m = String(e.message);
    const code = /not_owner|not_a_client/.test(m) ? 403 : /rate_limited/.test(m) ? 429 : /session_closed|turn_limit|session_already_open|journey_not_started/.test(m) ? 409 : /bad_request/.test(m) ? 400 : 500;
    console.log(JSON.stringify({
      stage: 'handler_error',
      error: m.slice(0, 300)
    }));
    return json({
      error: code === 500 ? 'internal' : m.split(': ').pop()
    }, code);
  }
});
// MASTERMIND AI | Stage D | CLIENT agent after discovery (pure logic, no Deno or Supabase imports).
// Same guarantees as discovery: safety prefilter runs BEFORE any model call and can only raise the level; RED never waits;
// the client only ever receives { session_id, status, reply }; the AI can only SUGGEST a phase change, a coach decides.
import { prefilter, parseJson, maxLevel, TEMPLATE_ORANGE, FALLBACK_RED, FALLBACK_RETRY, defaultConfig } from './orchestrator.ts';
import { lookupKnowledge } from './knowledge.ts';
import { fscoped } from './fcore.ts';
import { runFollowupAssessment, assessConfig } from './fassess.ts';
import { followupPrompt, followupOutput, SUGGESTABLE } from './fprompts.ts';
export const followupConfig = {
  ...defaultConfig,
  maxTurns: 40,
  rateLimit: 6,
  promptVersion: 'p3.0.0'
};
const RANK = {
  GREEN: 0,
  YELLOW: 1,
  ORANGE: 2,
  RED: 3
};
const isLevel = (x)=>typeof x === 'string' && x in RANK;
const errText = (e)=>String(e?.message ?? e).slice(0, 300);
export function validateFollowupOutput(o) {
  if (!o || typeof o.reply_text !== 'string' || o.reply_text.trim().length < 2 || o.reply_text.length > 3000) throw new Error('bad_reply_text');
  if (!isLevel(o.safety_level)) throw new Error('bad_safety_level');
  let level = o.safety_level;
  let signal = '';
  if (o.alert && isLevel(o.alert.level)) {
    level = maxLevel(level, o.alert.level);
    signal = String(o.alert.summary ?? '').slice(0, 300);
  }
  if (!signal && Array.isArray(o.safety_signals) && o.safety_signals[0]) signal = String(o.safety_signals[0].signal ?? '').slice(0, 300);
  let suggest = null;
  const s = o.suggest_phase;
  if (s && typeof s === 'object') {
    if (!SUGGESTABLE.includes(s.to_phase)) throw new Error('bad_suggest_phase');
    suggest = {
      to: s.to_phase,
      reason: String(s.reason ?? '').slice(0, 300)
    };
  }
  return {
    reply: o.reply_text.trim(),
    level,
    signal,
    end: o.end_session === true,
    suggest
  };
}
async function callValidated(model, payload, validate, log) {
  let feedback = '';
  for(let attempt = 0; attempt < 2; attempt++){
    const base = payload + '\n\n