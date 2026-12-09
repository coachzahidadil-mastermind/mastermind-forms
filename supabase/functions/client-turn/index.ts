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
    const code = /not_owner|not_a_client/.test(m) ? 403 : /rate_limited/.test(m) ? 429 : /session_closed|turn_limit|session_already_open/.test(m) ? 409 : /bad_request/.test(m) ? 400 : 500;
    console.log(JSON.stringify({
      stage: 'handler_error',
      error: m.slice(0, 300)
    }));
    return json({
      error: code === 500 ? 'internal' : m.split(': ').pop()
    }, code);
  }
});
