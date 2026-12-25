/* متجر التطبيق: سبعة أقسام، الترتيب، والتصفية — من نفس ملف الكاتالوگ اللي كيقرا منو السيت.
   المصدر: site/data/products.json (نسخة مطابقة كتجي فـ data/products.json وكتستعمل غير
   إلا كان السيت ما جاوبش، باش المتجر يخدم بلا إنترنت). */
(function () {
  var SITE_DATA = 'https://mastermindacademyglobal.com/data/products.json';
  var SNAP = 'data/products.json';
  var CACHE = 'mm_store_v2';
  var root = null;
  var doc = null;
  var active = null;

  var T = {
    sort: 'الترتيب',
    sortDefault: 'الترتيب المقترح',
    sortCheap: 'الثمن من الأرخص',
    sortDear: 'الثمن من الأغلى',
    type: 'النوع',
    anyType: 'الكل',
    paper: 'ورقي',
    digital: 'رقمي',
    lang: 'اللغة',
    any: 'الكل',
    arabic: 'عربي',
    french: 'فرنسي',
    soon: 'قريباً',
    soonItem: 'غير متوفر الآن',
    soonText: 'هاد القسم جاي. ما كاين فيه ما يتباع دابا.',
    none: 'ما كاينش منتج مسجل بهاد الوصف فهاد القسم، دابا.',
    order: 'اطلب عبر واتساب',
    open: 'افتح التقييم',
    course: 'افتح التكوين',
    failed: 'ما قدرناش نحمّلو الكاتالوگ دابا.',
    retry: 'عاود المحاولة',
    cats: 'الأقسام',
    cur: 'درهم'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function css() {
    if (document.getElementById('mm-store-css')) return;
    var st = document.createElement('style');
    st.id = 'mm-store-css';
    st.textContent =
      '#v-store .mm-bar{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;' +
      'scrollbar-width:none;-ms-overflow-style:none;scroll-snap-type:x proximity;' +
      'padding:2px 16px 10px;margin:0 -16px 6px;position:sticky;top:0;z-index:20;background:var(--bg);' +
      '-webkit-mask-image:linear-gradient(to right,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%);' +
      'mask-image:linear-gradient(to right,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%)}' +
      '#v-store .mm-bar::-webkit-scrollbar{display:none;width:0;height:0}' +
      '#v-store .mm-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:13px;' +
      'font-weight:700;line-height:1;white-space:nowrap;padding:10px 14px;border-radius:999px;scroll-snap-align:start;' +
      'border:1px solid rgba(201,162,75,.6);background:var(--card);color:#efe8d2;cursor:pointer}' +
      '#v-store .mm-chip span{font-size:11px;color:var(--gold)}' +
      '#v-store .mm-chip[aria-pressed="true"]{background:linear-gradient(135deg,#d8b45e,#b8903a);' +
      'border-color:#d8b45e;color:#0b2a20}' +
      '#v-store .mm-chip[aria-pressed="true"] span{color:#0b2a20;opacity:.75}' +
      '#v-store .mm-tools{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 14px}' +
      '#v-store .mm-tools label{min-width:0;display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;' +
      'color:#efe8d2;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:7px 9px}' +
      '#v-store .mm-tools label:first-child{grid-column:1 / -1}' +
      '#v-store .mm-tools--one label{grid-column:1 / -1}' +
      '#v-store .mm-tools select{font:inherit;font-size:12px;font-weight:700;color:var(--gold);background:transparent;' +
      'border:0;outline:0;padding:2px;min-width:0}' +
      '#v-store{padding-inline:16px}' +
      '#v-store .bk.wide{grid-column:1/-1}' +
      '#v-store .bk.wide>img{aspect-ratio:auto;height:auto;object-fit:contain;background:transparent}' +
      '#v-store .catph{aspect-ratio:2/3;display:flex;align-items:center;justify-content:center;' +
      'background:linear-gradient(135deg,#0f3d2e,#145a43);color:#c9a24b;font-size:11px;font-weight:700;' +
      'letter-spacing:.16em;text-indent:.16em;padding-inline:10px;text-align:center;overflow:hidden}' +
      '#v-store .bk.wide .catph{aspect-ratio:16/9}' +
      '#v-store .mm-driver{grid-column:1/-1}#v-store .mm-driver>img.mm-driver-cover{display:block;width:100%;height:auto;aspect-ratio:960/570;object-fit:contain}#v-store .mm-driver .btn{display:inline-flex;align-items:center;min-height:44px}#v-store .mm-driver-en{font-size:12px;border-top:1px solid var(--line);padding-top:8px}' +
      '#v-store .mm-panel{display:none}#v-store .mm-panel.on{display:block}' +
      '#v-store .mm-soon{border:1px dashed rgba(201,162,75,.6);border-radius:14px;padding:24px 16px;text-align:center;' +
      'color:#cfd8d2;font-weight:700;background:var(--card)}' +
      '#v-store .mm-soon b{display:block;font-size:19px;color:var(--gold);margin-bottom:6px}' +
      '#v-store .mm-empty{border:1px dashed rgba(201,162,75,.45);border-radius:12px;padding:16px;text-align:center;' +
      'color:#a7b3ab;font-size:13px;font-weight:700}' +
      '#v-store .mm-load{color:#a7b3ab;font-size:14px;padding:10px 0}' +
      '#v-store .mm-load button{font:inherit;font-size:13px;font-weight:700;color:var(--gold);background:transparent;' +
      'border:1px solid rgba(201,162,75,.6);border-radius:999px;padding:7px 14px;margin-top:10px;cursor:pointer}';
    st.textContent += '.bkt2{margin:8px 0 2px;padding:8px 10px;border:1px dashed rgba(201,162,75,.7);border-radius:12px;font-size:12.5px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
      '.bkt2 span{flex:1 1 100%;color:#0F3D2E;font-weight:700}' +
      '.bkt2 a{color:#8a6d1f;font-weight:800;text-decoration:none;border-bottom:1px solid rgba(138,109,31,.4)}';
    document.head.appendChild(st);
  }

  function lowestPack(p) {
    var src = (p.packs_ar || p.packs_fr || '');
    var m = src.match(/\d[\d\s.,]*\s*MAD/g) || [];
    var v = m.map(function (x) { return parseInt(x.replace(/[^\d]/g, ''), 10); })
             .filter(function (n) { return n > 0; });
    return v.length ? Math.min.apply(null, v) : null;
  }

  function priceHtml(p) {
    /* منتج ماشي للبيع: ما كاين حتى ثمن فالكارطة، بحال فالسيت بالضبط.
       الاستثناء الوحيد هو منتج الزعيم حط عليه الثمن بيدو (price_visible). */
    if (p.soon && !p.price_visible) return '';
    if (p.price === 0) return '<div class="bkp">مجاني</div>';
    if (p.price === null || p.price === undefined) return '';
    var from = p.price_from ? lowestPack(p) : null;
    var shown = (from || p.price);
    var out = '<div class="bkp">' + (p.price_from ? ('ابتداء من ' + shown + ' ' + T.cur) : (shown + ' ' + T.cur));
    if (p.old_price) out += ' <s style="opacity:.6;font-weight:600;font-size:13px">' + p.old_price + ' ' + T.cur + '</s>';
    if (p.discount) out += ' <small style="color:#c9a24b;font-size:12px">−' + p.discount + '%</small>';
    if (p.price_note_ar && !p.old_price) out += ' <small style="opacity:.7;font-size:12px">· ' + esc(p.price_note_ar) + '</small>';
    return out + '</div>';
  }

  function driverTile(p, i) {
    return '<div class="bk mm-driver" data-product="driver-card" data-i="' + i + '" data-price="' + p.price + '">' +
      '<img class="mm-driver-cover" src="covers/driver-card.webp" alt="صفحة سائق وملصق السيارة" width="960" height="570" loading="lazy"><div class="bkb">' +
      '<h3><a href="' + esc(p.product_url) + '" style="color:inherit">' + esc(p.name_ar) + '</a></h3>' +
      '<span class="bkl">' + esc(p.label_ar) + '</span><p class="bkm">' + esc(p.desc_ar) + '</p>' +
      '<div class="bkp">' + p.price + ' ' + T.cur + '</div><p class="bkm">' + esc(p.price_note_ar) + '</p>' +
      '<details class="mm-driver-en"><summary>Français / English</summary>' +
      '<p class="bkm" lang="fr" dir="ltr"><b>' + p.price + ' MAD</b> · ' + esc(p.price_note_fr) + '</p>' +
      '<p class="bkm" lang="en" dir="ltr"><b>' + p.price + ' MAD</b> · ' + esc(p.price_note_en) + '</p></details>' +
      '<a class="btn" href="' + esc(p.wa) + '" target="_blank" rel="noopener noreferrer">' + T.order + '</a></div></div>';
  }

  function tile(p, i) {
    if (p.id === 'driver-card' && p.order_mode === 'whatsapp_only') return driverTile(p, i);
    var href = p.app_href || p.wa;
    var wide = /^banner-/.test(p.img || '');
    var h = '<div class="bk' + (wide ? ' wide' : '') + '" data-i="' + i + '" data-price="' +
      (p.price === null || p.price === undefined ? '' : p.price) + '" data-type="' + esc(p.type || '') + '">';
    h += p.img ? '<img src="covers/' + esc(p.img) + '" alt="' + esc(p.name_ar) + '" loading="lazy">'
               : '<div class="catph">MASTERMIND</div>';
    h += '<div class="bkb"><h3>' + esc(p.name_ar) + '</h3>';
    if (p.label_ar) h += '<span class="bkl">' + esc(p.label_ar) + '</span>';
    if (p.desc_ar) h += '<p class="bkm">' + esc(p.desc_ar) + '</p>';
    if (p.hook_ar) h += '<p class="bkt">' + esc(p.hook_ar) + '</p>';
    h += priceHtml(p);
    if (p.part_of === 'network') {
      h += '<div class="bkt2"><span>هذا ضمن تكوين التسويق الشبكي · 9 وحدات · غير متوفر الآن</span></div>';
    }
    if (p.packs_ar) h += '<details class="catt">' + p.packs_ar + '</details>';
    if (p.soon || p.no_sale) {
      /* منتج مازال فالإنتاج ولا موقوف: ما كاين حتى رابط طلب، وغير سطر واضح */
      h += '<div class="mm-soonitem" style="margin-top:10px;font-size:13.5px;font-weight:800;color:#8a6a1f;' +
        'background:#fbf3dd;border:1px solid #e2cd96;border-radius:999px;padding:8px 12px;text-align:center">' +
        esc(T.soonItem) + '</div>';
    } else if (href) {
      h += '<a class="btn" href="' + esc(href) + '"' + (p.app_href ? '' : ' target="_blank" rel="noopener"') + '>' +
        (p.app_href ? (p.cat === 'assess' ? T.open : T.course) : T.order) + '</a>';
    }
    return h + '</div></div>';
  }

  function select(id, label, opts) {
    var h = '<label>' + label + ' <select id="' + id + '">';
    opts.forEach(function (o) { h += '<option value="' + o[0] + '">' + o[1] + '</option>'; });
    return h + '</select></label>';
  }

  function render() {
    var h = '<div class="mm-bar" role="group" aria-label="' + T.cats + '">';
    doc.categories.forEach(function (c) {
      var n = doc.products.filter(function (p) { return p.cat === c.id; }).length;
      h += '<button type="button" class="mm-chip" data-cat="' + esc(c.id) + '" aria-pressed="false">' +
        esc(c.ar) + ' <span>' + (n || T.soon) + '</span></button>';
    });
    h += '</div>';
    doc.categories.forEach(function (c) {
      var list = doc.products.filter(function (p) { return p.cat === c.id; });
      h += '<div class="mm-panel" data-cat="' + esc(c.id) + '">';
      h += '<h2 class="bkh">' + esc(c.ar) + ' <small class="catn">' + list.length + '</small></h2>';
      if (!list.length) {
        h += '<div class="mm-soon"><b>' + T.soon + '</b>' + T.soonText + '</div></div>';
        return;
      }
      var types = {};
      list.forEach(function (p) { if (p.type) types[p.type] = 1; });
      var tools = '<div class="mm-tools' + (Object.keys(types).length ? '' : ' mm-tools--one') + '">' + select('mm-sort-' + c.id, T.sort, [
        ['default', T.sortDefault], ['cheap', T.sortCheap], ['dear', T.sortDear]
      ]);
      if (Object.keys(types).length) {
        var topts = [['', T.anyType]];
        [['paper', T.paper], ['digital', T.digital]].forEach(function (o) { if (types[o[0]]) topts.push(o); });
        tools += select('mm-type-' + c.id, T.type, topts);
      }
      tools += '</div>';
      h += tools + '<div class="bk-grid">' + list.map(tile).join('') + '</div></div>';
    });
    root.innerHTML = h;
    root.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== root && !(t.classList && t.classList.contains('mm-chip'))) t = t.parentNode;
      if (!t || t === root) return;
      setCat(t.getAttribute('data-cat'));
    });
    root.addEventListener('change', function (e) {
      if (e.target && e.target.tagName === 'SELECT') apply(e.target.closest('.mm-panel'));
    });
    var requested = new URLSearchParams(location.search).get('category');
    setCat(doc.categories.some(function (c) { return c.id === requested; }) ? requested : doc.categories[0].id);
  }

  function items(panel) { return [].slice.call(panel.querySelectorAll('.bk')); }

  function apply(panel) {
    if (!panel) return;
    var cat = panel.getAttribute('data-cat');
    var sortEl = document.getElementById('mm-sort-' + cat);
    var typeEl = document.getElementById('mm-type-' + cat);
    var sort = sortEl ? sortEl.value : 'default';
    var type = typeEl ? typeEl.value : '';
    var grid = panel.querySelector('.bk-grid');
    var list = items(panel), shown = 0;
    list.forEach(function (a) {
      var ok = !(type && (a.getAttribute('data-type') || '') !== type);
      a.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    if (sort === 'cheap' || sort === 'dear') {
      list.map(function (a, i) {
        var v = a.getAttribute('data-price');
        return { a: a, p: v === '' ? null : parseFloat(v), i: i };
      }).sort(function (x, y) {
        if (x.p === null && y.p === null) return x.i - y.i;
        if (x.p === null) return 1;
        if (y.p === null) return -1;
        return sort === 'cheap' ? x.p - y.p : y.p - x.p;
      }).forEach(function (k) { grid.appendChild(k.a); });
    } else {
      list.slice().sort(function (x, y) { return (+x.getAttribute('data-i')) - (+y.getAttribute('data-i')); })
        .forEach(function (a) { grid.appendChild(a); });
    }
    var empty = panel.querySelector('.mm-empty');
    if (!empty) {
      empty = document.createElement('div');
      empty.className = 'mm-empty';
      empty.textContent = T.none;
      panel.appendChild(empty);
    }
    empty.style.display = shown ? 'none' : '';
  }

  function setCat(cat) {
    active = cat;
    [].slice.call(root.querySelectorAll('.mm-panel')).forEach(function (p) {
      var on = p.getAttribute('data-cat') === cat;
      p.classList.toggle('on', on);
      if (on) apply(p);
    });
    [].slice.call(root.querySelectorAll('.mm-chip')).forEach(function (c) {
      c.setAttribute('aria-pressed', c.getAttribute('data-cat') === cat ? 'true' : 'false');
    });
  }

  function load() {
    function fromCache() {
      try {
        var raw = localStorage.getItem(CACHE);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    }
    return fetch(SITE_DATA, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.products || !d.products.length) throw new Error('empty');
        try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (e) {}
        return d;
      })
      .catch(function () {
        var cached = fromCache();
        if (cached) return cached;
        return fetch(SNAP, { cache: 'no-cache' }).then(function (r) { return r.json(); });
      });
  }

  function fail() {
    root.innerHTML = '<div class="mm-load">' + T.failed +
      '<br><button type="button" id="mm-store-retry">' + T.retry + '</button></div>';
    var b = document.getElementById('mm-store-retry');
    if (b) b.addEventListener('click', boot);
  }

  function boot() {
    root = document.getElementById('mm-store-root');
    if (!root) return;
    css();
    load().then(function (d) {
      if (!d || !d.products || !d.products.length) return fail();
      doc = d;
      render();
    }).catch(fail);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
