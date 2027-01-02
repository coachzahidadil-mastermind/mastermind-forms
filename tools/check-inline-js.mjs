#!/usr/bin/env node
/**
 * يفحص كل بلوك <script> داخلي فكل ملف HTML فالتطبيق، ويتأكد أنه كيتقرا بلا خطأ.
 *
 * علاش: خطأ واحد فبلوك (قوس زايد، فاصلة، علامة تنصيص) كيقتل السكريبت كامل بلا ما
 * يبان شي حاجة فالشاشة: الصفحة كتبان مزوقة وميتة. هاد الفحص كيلقاه قبل الديبلوي.
 *
 * الاستعمال:  node tools/check-inline-js.mjs [dir]
 * الخارج: 0 إلا كلشي نقي · 1 إلا كان بلوك مكسور (كيطبع الملف والسطر والخطأ)
 */
import { readFileSync, writeFileSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const ROOT = process.argv[2] || 'app';
const SKIP_DIRS = new Set(['node_modules', '.git', 'fonts', 'covers', 'img', 'images', 'video']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p, out); }
    else if (extname(name).toLowerCase() === '.html') out.push(p);
  }
  return out;
}

// بلوك داخلي = <script> بلا src. النوع module كيتفحص كـ module.
const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

const tmp = mkdtempSync(join(tmpdir(), 'mm-jscheck-'));
let files = 0, blocks = 0, broken = 0;
const failures = [];

for (const file of walk(ROOT)) {
  files++;
  const html = readFileSync(file, 'utf8');
  let m, i = 0;
  while ((m = SCRIPT_RE.exec(html))) {
    const attrs = m[1] || '';
    const code = m[2] || '';
    i++;
    if (/\bsrc\s*=/.test(attrs)) continue;          // ملف خارجي، ماشي مسؤوليتنا هنا
    if (!code.trim()) continue;
    const isModule = /type\s*=\s*["']module["']/i.test(attrs);
    if (!isModule && /type\s*=\s*["'](?!text\/javascript|application\/javascript)/i.test(attrs)) continue;
    blocks++;
    const tmpFile = join(tmp, `b-${files}-${i}.${isModule ? 'mjs' : 'js'}`);
    writeFileSync(tmpFile, code);
    try {
      execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'pipe' });
    } catch (e) {
      broken++;
      const err = (e.stderr || e.stdout || '').toString().split('\n').filter(Boolean).slice(0, 3).join(' | ');
      const line = code.split('\n').findIndex((l, idx) => err.includes(`:${idx + 1}`)) + 1;
      failures.push({ file: relative(ROOT, file), block: i, module: isModule, line, error: err.slice(0, 240) });
    }
  }
}

rmSync(tmp, { recursive: true, force: true });

if (broken) {
  console.error(`\n✗ ${broken} بلوك مكسور من ${blocks} (فـ${files} ملف):`);
  for (const f of failures) console.error(`  ${f.file} · بلوك ${f.block}${f.module ? ' (module)' : ''}${f.line ? ' · سطر ~' + f.line : ''}\n    ${f.error}`);
  console.error('\nالديبلوي كيتوقف: صحّح البلوك(ات) أولا.');
  process.exit(1);
}
console.log(`✓ كل بلوك <script> داخلي كيتقرا بلا خطأ — ${blocks} بلوك فـ${files} ملف.`);
