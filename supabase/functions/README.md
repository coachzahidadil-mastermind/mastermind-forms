# MASTERMIND AI — edge functions

The running functions live in the Supabase project `MASTERMIND-AI-DEV` (`eyvihtunrwxtmdhpjvua`).
This folder is the start of keeping their source in git, so fixes can be made in code instead of patched around.

## Deployed state (verified 9 Dec 2026)

| function | version | verify_jwt | modules (in bundle order) |
| --- | --- | --- | --- |
| `discovery-turn` | v7 | true | index.ts, orchestrator.ts, core.ts, knowledge.ts, prompts.ts, model.ts |
| `client-turn` | v4 | true | index.ts, followup.ts, orchestrator.ts, core.ts, knowledge.ts, prompts.ts, fcore.ts, fassess.ts, fprompts.ts, model.ts |
| `coach-brief` | v1 | true | index.ts, brief.ts, orchestrator.ts, core.ts, knowledge.ts, prompts.ts, bprompts.ts, fcore.ts, model.ts |

Secrets used: `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_MODEL_SCORING`, `MAX_TURNS`, `AUTO_ASSESS`,
`BRIEF_MODEL`, `ALLOWED_ORIGIN` (optional), plus the Supabase-injected `SUPABASE_*`.

## What is committed here

`discovery-turn/index.ts` and `client-turn/index.ts` — the entry points, extracted verbatim from the deployed
bundles (the bundle keeps module source as-is; only types are stripped). The remaining modules are not here yet:
their boundaries could not be recovered reliably from the compiled bundle, and a half-copied tree would not build.

To finish this folder: pull each function's source from the Supabase dashboard (Edge Functions → the function →
code view) or from a local checkout of the original build, drop the files in by the module list above, and add a
`deno.json` with the `npm:@supabase/supabase-js@2` import. Then deploys can come from git.

## Open fix (gap A from the integration run)

A client message whose `client_msg_key` is shorter than 8 characters (or longer than 80) hits the
`discovery_messages_client_msg_key_check` constraint and the function answers HTTP 500 `{"error":"internal"}`
instead of a clean 400. The fix belongs in `discovery-turn/index.ts` before the turn is attempted:

```ts
// inside the handler, after body is parsed
const key = typeof body.client_msg_key === 'string' ? body.client_msg_key : '';
if (key && (key.length < 8 || key.length > 80)) delete body.client_msg_key; // dedupe off, turn still works
```

Meanwhile the database now normalises the same input in `engine_open_turn` (keys outside 8..80 are ignored, the
turn proceeds), so the 500 is gone in production today.
