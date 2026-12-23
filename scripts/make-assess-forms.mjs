/* Blank printable forms for the nine assessments, each in two parts:
 *
 *   part 1  the sheet the visitor or the coach fills in by hand
 *   part 2  the correction sheet that stays with the coach: how every answer scores,
 *           the per-dimension sums, and what each total (or each type) means
 *
 * The questions and the scoring rules come from app/assess/forms/forms.json, a snapshot
 * of what each assessment actually asks and how its page scores it (assess_items in the
 * database for seven of them, the inline DATA block for purpose and personality). This
 * script writes app/assess/forms/<slug>.html; the PDF beside it is that page printed by a
 * browser on A4, background on, no header or footer.
 *
 * Nothing here carries a client's data: the paper is blank, and the name, phone and date
 * are lines the coach or the visitor fills in by hand.
 *
 *   node scripts/make-assess-forms.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = join(HERE, '..', 'app', 'assess', 'forms');
const forms = JSON.parse(readFileSync(join(DIR, 'forms.json'), 'utf8'));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
@page{size:A4;margin:11mm 10mm}
*{box-sizing:border-box}
body{margin:0;background:#fff;color:#000;font:11pt/1.55 "Segoe UI",Tahoma,Arial,sans-serif}
.hd{display:flex;align-items:center;gap:6mm;border-bottom:2.2px solid #000;padding-bottom:2.4mm;margin-bottom:3mm}
.hd img{width:17mm;height:17mm;object-fit:contain}
.hd img.stamp{width:13mm;height:13mm;margin-inline-start:auto}
.scoreline{font-size:9.8pt;margin:0 0 2.4mm}
.scoreline u{display:inline-block;border-bottom:1px solid #000;height:4mm}
.hd b{display:block;font-size:14pt;letter-spacing:.5px}
.hd span{font-size:9pt;letter-spacing:1.2px}
h1{font-size:16.5pt;margin:0 0 1mm}
h2{font-size:13.5pt;margin:6mm 0 2mm;border-bottom:1.4px solid #000;padding-bottom:1mm}
.meta{display:flex;gap:7mm;margin:0 0 2.2mm}
.meta div{flex:1;font-size:11pt}
.meta i{font-style:normal;display:inline-block;min-width:14mm}
.meta u{display:inline-block;width:calc(100% - 15mm);border-bottom:1px solid #000;height:5mm}
.hint{margin:0 0 2mm;font-size:10pt}
.scale{border:1.6px solid #000;border-radius:1.5mm;padding:1.3mm 3mm;margin:0 0 2.6mm;display:flex;gap:7mm;flex-wrap:wrap;font-size:10pt}
.scale b{display:inline-block;width:5mm;height:5mm;line-height:5mm;text-align:center;border:1px solid #000;border-radius:1mm;margin-inline-end:1mm}
table{width:100%;border-collapse:collapse}
th,td{border:1px solid #000;padding:0.6mm 1.7mm;font-size:10.2pt;vertical-align:middle}
thead th{background:#e9e9e9;font-size:9.5pt;text-align:center;padding:1.2mm}
thead th span{font-weight:400}
td.n{width:8mm;text-align:center;font-weight:700}
td.b{width:13mm;height:8mm}
td.c{text-align:center;font-weight:700}
tr{page-break-inside:avoid}
tr.sign td{border:1px solid #000;padding:1.6mm 2mm}
tr.sign .sigc{font-size:10pt;line-height:1.8}
tr.sign .sigc u{display:inline-block;border-bottom:1px solid #000;height:4mm}
tr.sign .sealc{text-align:center}
tr.sign img{width:15mm;height:15mm;object-fit:contain}
.ft{margin-top:2.5mm;border-top:2.2px solid #000;padding-top:1.5mm;display:flex;justify-content:space-between;align-items:center;gap:5mm;page-break-inside:avoid}
.ft .sig{font-size:9.8pt;line-height:1.7}
.ft .sig u{display:inline-block;width:45mm;border-bottom:1px solid #000}
.ft img{width:12mm;height:12mm;object-fit:contain}
.foot{font-size:8.5pt;margin-top:2mm;text-align:center}
.key{page-break-before:always}
.key .flag{border:1.8px solid #000;border-radius:1.5mm;padding:2mm 3mm;margin:0 0 4mm;font-size:11pt;font-weight:700;text-align:center;letter-spacing:.5px}
.rules{font-size:10.5pt;margin:0 0 3mm;padding:0 0 0 0}
.rules li{margin:0 0 1.2mm}
.band td.read{font-size:10pt;line-height:1.5}
.band td.name{font-weight:700;width:34mm}
`;

function clientSheet(f) {
  const p = f.payload;
  const opts = (p.options && p.options.length) ? p.options : ['أبدا', 'أحيانا', 'غالبا', 'دائما'];
  const head = opts.map((o, i) => `<th class="b">${i + 1}<br><span>${esc(o)}</span></th>`).join('');
  const rows = (p.questions || []).map((q, i) =>
    `<tr><td class="n">${i + 1}</td><td class="q">${esc(q.t || '')}</td>${opts.map(() => '<td class="b"></td>').join('')}</tr>`).join('\n');
  const scale = opts.map((o, i) => `<span><b>${i + 1}</b> ${esc(o)}</span>`).join('');
  return `<div class="hd"><img src="../../logo.png" alt=""><div><b>MASTERMIND ACADEMY</b><span>أكاديمية ماستر مايند · المغرب</span></div><img class="stamp" src="../../seal.png" alt="ختم الأكاديمية"></div>
<h1>${esc(f.title)}</h1>
<div class="meta">
  <div><i>الاسم:</i><u></u></div>
  <div><i>التيليفون:</i><u></u></div>
  <div><i>التاريخ:</i><u></u></div>
</div>
<div class="scoreline">الدرجة: <u style="width:16mm"></u> &nbsp; النتيجة: <u style="width:52mm"></u> &nbsp; توقيع المدرب: <u style="width:38mm"></u></div>
<p class="hint">اقرأ كل عبارة، وضع علامة <b>×</b> في الخانة التي تصفك في معظم الأوقات. لا توجد إجابة صحيحة وأخرى خاطئة.</p>
<div class="scale">${scale}</div>
<table><thead><tr><th class="n">#</th><th>العبارة</th>${head}</tr></thead><tbody>
${rows}
</tbody></table>
<p class="foot">MASTERMIND ACADEMY · ورقة تقييم للاستعمال المباشر · تُحفظ عند المدرب</p>`;
}

function keySheetScore(f) {
  const p = f.payload;
  const dims = p.dims || [];
  const qs = p.questions || [];
  const opts = (p.options && p.options.length) ? p.options : ['أبدا', 'أحيانا', 'غالبا', 'دائما'];
  const fwd = opts.map((o, i) => `${esc(o)} = ${i + 1}`).join(' · ');
  const rev = opts.map((o, i) => `${esc(o)} = ${opts.length - i}`).join(' · ');
  const map = qs.map((q, i) => `<tr><td class="n">${i + 1}</td><td>${esc(dims[q.dim] || '')}</td><td class="c">${q.rev ? '↺ معكوس' : 'عادي'}</td></tr>`).join('\n');
  const sums = dims.map((d, i) => {
    const nums = qs.map((q, j) => q.dim === i ? (j + 1) : null).filter(Boolean);
    return `<tr><td class="name">${esc(d)}</td><td>${nums.join(' · ')}</td><td class="c">${nums.length * opts.length}</td><td class="c" style="width:22mm"></td></tr>`;
  }).join('\n');
  const max = dims.length * opts.length;
  const bands = (p.profiles || []).map((pr) => {
    const secs = pr.secs || {};
    const read = secs['النتيجة'] || secs[Object.keys(secs)[0]] || '';
    const rec = secs['خطتك الأسبوعية'] || secs['التوصية'] || secs['مجالات التطوير'] || secs[Object.keys(secs)[Object.keys(secs).length - 1]] || '';
    return `<tr><td class="c">${pr.lo}</td><td class="c">${pr.hi}</td><td class="name">${esc(pr.name)}</td><td class="read">${esc(read)}${rec && rec !== read ? '<br><b>التوصية:</b> ' + esc(rec) : ''}</td></tr>`;
  }).join('\n');
  return `<div class="key">
<div class="flag">ورقة التصحيح — تبقى عند المدرب</div>
<div class="hd"><img src="../../logo.png" alt=""><div><b>MASTERMIND ACADEMY</b><span>${esc(f.title)} · ورقة التصحيح</span></div></div>
<h1>كيف تُحسب النتيجة</h1>
<ul class="rules">
  <li>كل جواب يعطي نقطة واحدة: <b>${fwd}</b>.</li>
  <li>السؤال المعكوس (↺) يُحسب بالعكس: <b>${rev}</b>.</li>
  <li>اجمع نقاط كل بُعد على حدة في الجدول أسفله، ثم اجمع مجاميع الأبعاد = <b>الدرجة الكلية</b> (من ${max}).</li>
  <li>ابحث بالدرجة الكلية في جدول النتائج آخر الورقة: تجد القراءة والتوصية.</li>
</ul>
<h2>خريطة الأسئلة والأبعاد</h2>
<table><thead><tr><th class="n">#</th><th>البُعد</th><th>الاتجاه</th></tr></thead><tbody>
${map}
</tbody></table>
<h2>المجاميع</h2>
<table><thead><tr><th>البُعد</th><th>أرقام أسئلته</th><th>الحد الأقصى</th><th>المجموع المحسوب</th></tr></thead><tbody>
${sums}
<tr><td class="name">الدرجة الكلية</td><td>—</td><td class="c">${max}</td><td class="c"></td></tr>
</tbody></table>
<h2>ماذا تعني كل درجة</h2>
<table class="band"><thead><tr><th>من</th><th>إلى</th><th>النتيجة</th><th>القراءة والتوصية</th></tr></thead><tbody>
${bands}
</tbody></table>
<p class="foot">MASTERMIND ACADEMY · ورقة تصحيح ${esc(f.title)} · لا تُعطى للزائر</p>
</div>`;
}

function keySheetAxes(f) {
  const p = f.payload;
  const axes = p.axes || [];
  const qs = p.questions || [];
  const opts = (p.options && p.options.length) ? p.options : ['أبدا', 'أحيانا', 'غالبا', 'دائما'];
  const weights = opts.map((o, i) => `${esc(o)} = ${i}`).join(' · ');
  const rows = axes.map((a, i) => {
    const pos = qs.map((q, j) => (q.axis === i && q.pole === 'pos') ? j + 1 : null).filter(Boolean);
    const neg = qs.map((q, j) => (q.axis === i && q.pole === 'neg') ? j + 1 : null).filter(Boolean);
    return `<tr><td class="name">${esc(a.name)}</td><td>${esc(a.posLabel)} (${a.pos})<br><span style="font-size:9.5pt">${pos.join(' · ')}</span></td>` +
      `<td>${esc(a.negLabel)} (${a.neg})<br><span style="font-size:9.5pt">${neg.join(' · ')}</span></td>` +
      `<td class="c" style="width:18mm"></td><td class="c" style="width:18mm"></td><td class="c" style="width:14mm"></td></tr>`;
  }).join('\n');
  const types = Object.entries(p.types || {}).map(([code, t]) =>
    `<tr><td class="c" style="width:18mm"><b>${esc(code)}</b></td><td class="name">${esc(t.name)}</td><td class="read">${esc(t.essence || '')}</td></tr>`).join('\n');
  return `<div class="key">
<div class="flag">ورقة التصحيح — تبقى عند المدرب</div>
<div class="hd"><img src="../../logo.png" alt=""><div><b>MASTERMIND ACADEMY</b><span>${esc(f.title)} · ورقة التصحيح</span></div></div>
<h1>كيف تُحسب النتيجة</h1>
<ul class="rules">
  <li>كل جواب يعطي نقاطا للقطب الذي ينتمي إليه سؤاله: <b>${weights}</b>.</li>
  <li>اجمع نقاط كل قطب على حدة (قطب المحور الأول وقطبه الثاني) في الجدول أسفله.</li>
  <li>الحرف الذي حصل على نقاط أكثر هو حرف المحور؛ عند التعادل يُؤخذ الحرف الأول في كل محور.</li>
  <li>اجمع الحروف الأربعة بالترتيب = <b>النمط</b>، ثم ابحث عنه في جدول الأنماط آخر الورقة.</li>
</ul>
<h2>المحاور وأسئلتها</h2>
<table><thead><tr><th>المحور</th><th>القطب الأول</th><th>القطب الثاني</th><th>مجموع الأول</th><th>مجموع الثاني</th><th>الحرف</th></tr></thead><tbody>
${rows}
</tbody></table>
<h2>الأنماط الستة عشر</h2>
<table><thead><tr><th>الرمز</th><th>النمط</th><th>جوهره</th></tr></thead><tbody>
${types}
</tbody></table>
<p class="foot">MASTERMIND ACADEMY · ورقة تصحيح ${esc(f.title)} · لا تُعطى للزائر</p>
</div>`;
}

function page(f) {
  const axes = f.payload.mode === 'axes';
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<title>${esc(f.title)} — ورقة للطبع</title>
<style>${CSS}</style></head><body>
${clientSheet(f)}
${axes ? keySheetAxes(f) : keySheetScore(f)}
</body></html>
`;
}

let n = 0;
for (const f of forms) {
  writeFileSync(join(DIR, `${f.slug}.html`), page(f), 'utf8');
  n++;
}
console.log(`assess forms: wrote ${n} two-part pages into app/assess/forms/`);
