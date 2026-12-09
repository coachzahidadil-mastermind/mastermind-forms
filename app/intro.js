/* MASTERMIND ACADEMY — شاشة أول فتح: الشعار في الوسط، وعند الضغط تنبت الدوائر.
   تظهر مرة واحدة لكل جهاز (localStorage). لإظهارها من جديد: ?intro=1 */
(function () {
  var KEY = 'mm_intro_v1';
  var force = /[?&]intro=1/.test(location.search);
  var seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (seen && !force) return;
  if (!force && location.hash && location.hash !== '#home') return;

  var ITEMS = [
    { t: 'تقييم مجاني', h: '#assess' },
    { t: 'البرامج والخدمات', h: '#programs' },
    { t: 'المتجر والكتب', h: '#store' },
    { t: 'البطاقات', h: '#cards' },
    { t: 'ماستر مايند AI', h: '#ai' },
    { t: 'تواصل', h: '#contact' }
  ];

  var css = `
  #mmi{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;
    justify-content:center;background:radial-gradient(125% 85% at 50% 32%,#134936 0%,#0A2E22 52%,#061A13 100%);
    color:#F6F0E0;font-family:inherit;direction:rtl;opacity:1;transition:opacity .3s ease;overflow:hidden}
  #mmi.out{opacity:0;pointer-events:none}
  #mmi .skip{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);inset-inline-start:14px;
    background:rgba(10,46,34,.6);border:1px solid rgba(201,162,75,.6);color:#E9D79C;border-radius:999px;
    padding:8px 18px;font:600 13px/1 inherit;letter-spacing:.02em;cursor:pointer}
  #mmi .stage{position:relative;width:min(88vw,352px);aspect-ratio:1/1;margin-bottom:6px}
  #mmi .glow{position:absolute;left:50%;top:50%;width:64%;height:64%;transform:translate(-50%,-50%);
    border-radius:50%;background:radial-gradient(circle,rgba(201,162,75,.20),rgba(201,162,75,0) 70%);pointer-events:none}
  #mmi .core{position:absolute;left:50%;top:50%;width:33%;aspect-ratio:1/1;padding:0;cursor:pointer;
    border-radius:50%;border:2px solid #C9A24B;background:radial-gradient(circle at 50% 36%,#FCF8EC,#EFE4C9 62%,#DCC9A0);
    display:grid;place-items:center;box-shadow:0 0 0 7px rgba(201,162,75,.10),0 0 30px rgba(201,162,75,.30);
    transform:translate(-50%,-50%);animation:mmi-breathe 3.6s ease-in-out infinite}
  #mmi .core img{width:88%;height:auto;display:block;pointer-events:none}
  @keyframes mmi-breathe{
    0%,100%{transform:translate(-50%,-50%) scale(1);box-shadow:0 0 0 7px rgba(201,162,75,.10),0 0 26px rgba(201,162,75,.26)}
    50%{transform:translate(-50%,-50%) scale(1.055);box-shadow:0 0 0 11px rgba(201,162,75,.06),0 0 46px rgba(201,162,75,.42)}}
  #mmi .o{position:absolute;width:26.5%;aspect-ratio:1/1;border-radius:50%;display:grid;place-items:center;
    text-align:center;padding:9px;box-sizing:border-box;overflow:hidden;text-decoration:none;cursor:pointer;opacity:0;
    overflow-wrap:break-word;word-break:normal;hyphens:none;
    background:linear-gradient(180deg,#124634,#0A2E22);border:1px solid rgba(201,162,75,.75);color:#F6F0E0;
    font:700 clamp(9px,2.45vw,11px)/1.3 inherit;
    box-shadow:0 8px 20px rgba(0,0,0,.38),inset 0 0 12px rgba(201,162,75,.10);
    transform:translate(-50%,-50%) scale(.15);
    transition:transform .44s cubic-bezier(.2,1.3,.35,1),opacity .3s ease}
  #mmi.open .o{opacity:1;transform:translate(-50%,-50%) scale(1)}
  #mmi .hint{margin:14px 0 0;font:600 12.5px/1.4 inherit;color:rgba(246,240,224,.72);letter-spacing:.01em}
  @media (prefers-reduced-motion:reduce){
    #mmi .core{animation:none}
    #mmi .o{transition:opacity .2s ease}
  }`;

  var wrap = null, marked = false;

  function mark() {
    if (marked) return;
    marked = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  function close(after) {
    mark();
    if (!wrap) { if (after) after(); return; }
    var w = wrap;
    w.classList.add('out');
    document.documentElement.style.overflow = '';
    setTimeout(function () {
      if (w.parentNode) w.parentNode.removeChild(w);
      if (wrap === w) wrap = null;
      if (after) after();
    }, 320);
  }

  function pick(it) {
    var h = it.h;
    close(function () {
      if (h === '#assess') { location.href = 'assess/all/'; return; }
      if (h === '#ai') {
        if (location.hash === '#home') { if (window.go) window.go('home'); }
        else location.hash = 'home';
        setTimeout(function () {
          var t = document.getElementById('mmai');
          if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' });
          else window.scrollTo(0, 0);
        }, 430);
        return;
      }
      var v = h.slice(1);
      if (('#' + (location.hash || '#home').slice(1)) === h) { if (window.go) window.go(v); }
      else location.hash = v;
    });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function build() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    wrap = el('div');
    wrap.id = 'mmi';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'اكتشف الأكاديمية');

    var skip = el('button', 'skip', 'تخطي');
    skip.type = 'button';
    skip.onclick = function () { close(); };

    var stage = el('div', 'stage');
    stage.appendChild(el('div', 'glow'));

    var core = el('button', 'core');
    core.type = 'button';
    core.setAttribute('aria-label', 'افتح مقترحات الأكاديمية');
    var img = document.createElement('img');
    img.src = 'seal.png';
    img.alt = '';
    img.width = 700;
    img.height = 700;
    core.appendChild(img);
    core.onclick = function () {
      wrap.classList.add('open');
      hint.textContent = 'اختر ما يناسبك';
    };
    stage.appendChild(core);

    var R = 36, n = ITEMS.length;
    ITEMS.forEach(function (it, i) {
      var a = (-90 + i * (360 / n)) * Math.PI / 180;
      var b = el('button', 'o', it.t);
      b.type = 'button';
      b.style.left = 'calc(50% + ' + (R * Math.cos(a)).toFixed(2) + '%)';
      b.style.top = 'calc(50% + ' + (R * Math.sin(a)).toFixed(2) + '%)';
      b.style.transitionDelay = (90 + i * 60) + 'ms, 0ms';
      b.onclick = function () { pick(it); };
      stage.appendChild(b);
    });

    var hint = el('p', 'hint', 'اضغط الشعار لاكتشاف الأكاديمية');

    wrap.appendChild(skip);
    wrap.appendChild(stage);
    wrap.appendChild(hint);
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(wrap);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap) close();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
