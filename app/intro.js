/* MASTERMIND ACADEMY — شاشة أول فتح: الشعار في الوسط، وعند الضغط تنبت الدوائر.
   تظهر مرة واحدة لكل جهاز (localStorage). لإظهارها من جديد: ?intro=1 */
(function () {
  var KEY = 'mm_intro_v1';
  var force = /[?&]intro=1/.test(location.search);
  var seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (seen && !force) return;
  if (!force && location.hash && location.hash !== '#home') return;

  var ICON = {
    assess: '<path d="M9 4h6M9 4a2 2 0 0 0-2 2v1h10V6a2 2 0 0 0-2-2"/><rect x="5" y="7" width="14" height="14" rx="2.4"/><path d="M9.2 13.6l2 2 3.8-4"/>',
    programs: '<rect x="4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.6"/>',
    store: '<path d="M4.4 5.2A2.2 2.2 0 0 1 6.6 3h12.9v18H6.6a2.2 2.2 0 0 1-2.2-2.2z"/><path d="M8.6 3v18"/><path d="M12.2 8.4h4"/>',
    cards: '<rect x="3" y="6" width="18" height="12" rx="2.6"/><path d="M3 10.4h18"/><path d="M7 14.6h3.4"/>',
    ai: '<path d="M11.2 3.2l1.7 4.4 4.4 1.7-4.4 1.7-1.7 4.4-1.7-4.4L5.1 9.3l4.4-1.7z"/><path d="M17.8 14.6l.85 2.05 2.05.85-2.05.85-.85 2.05-.85-2.05-2.05-.85 2.05-.85z"/>',
    contact: '<path d="M20.2 11.6a7.6 7.6 0 0 1-11.2 6.7L4 19.9l1.6-4.6a7.6 7.6 0 1 1 14.6-3.7z"/><path d="M8.9 11.4h.01M12 11.4h.01M15.1 11.4h.01"/>'
  };

  var ITEMS = [
    { t: 'تقييم مجاني', h: '#assess', k: 'assess' },
    { t: 'البرامج والخدمات', h: '#programs', k: 'programs' },
    { t: 'المتجر والكتب', h: '#store', k: 'store' },
    { t: 'البطاقات', h: '#cards', k: 'cards' },
    { t: 'ماستر مايند AI', h: '#ai', k: 'ai' },
    { t: 'تواصل', h: '#contact', k: 'contact' }
  ];

  var css = `
  @font-face{font-family:'MM Label';src:url('fonts/kufam-arabic.woff2') format('woff2');font-weight:700;font-display:swap;unicode-range:U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC, U+102E0-102FB, U+10E60-10E7E, U+10EC2-10EC7, U+10EC9-10EEE, U+10EF0-10EFF, U+1EE00-1EE03, U+1EE05-1EE1F, U+1EE21-1EE22, U+1EE24, U+1EE27, U+1EE29-1EE32, U+1EE34-1EE37, U+1EE39, U+1EE3B, U+1EE42, U+1EE47, U+1EE49, U+1EE4B, U+1EE4D-1EE4F, U+1EE51-1EE52, U+1EE54, U+1EE57, U+1EE59, U+1EE5B, U+1EE5D, U+1EE5F, U+1EE61-1EE62, U+1EE64, U+1EE67-1EE6A, U+1EE6C-1EE72, U+1EE74-1EE77, U+1EE79-1EE7C, U+1EE7E, U+1EE80-1EE89, U+1EE8B-1EE9B, U+1EEA1-1EEA3, U+1EEA5-1EEA9, U+1EEAB-1EEBB, U+1EEF0-1EEF1}
  @font-face{font-family:'MM Label';src:url('fonts/kufam-latin.woff2') format('woff2');font-weight:700;font-display:swap;unicode-range:U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD}
  #mmi{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;
    justify-content:center;background:radial-gradient(125% 85% at 50% 32%,#134936 0%,#0A2E22 52%,#061A13 100%);
    color:#F6F0E0;font-family:inherit;direction:rtl;opacity:1;transition:opacity .3s ease;overflow:hidden}
  #mmi.out{opacity:0;pointer-events:none}
  #mmi,#mmi *{-webkit-tap-highlight-color:transparent;-webkit-tap-highlight-color:rgba(0,0,0,0);
    -webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
  #mmi button{-webkit-appearance:none;appearance:none;outline:none;font-family:inherit}
  #mmi button::-moz-focus-inner{border:0;padding:0}
  #mmi button:focus,#mmi button:active,#mmi button:focus:not(:focus-visible){outline:none;box-shadow:none}
  #mmi button:focus-visible,#mmi .skip:focus-visible{outline:2px solid rgba(201,162,75,.92);outline-offset:4px}
  #mmi .skip{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);inset-inline-start:14px;
    background:rgba(10,46,34,.6);border:1px solid rgba(201,162,75,.6);color:#E9D79C;border-radius:999px;
    padding:8px 18px;font:600 13px/1 inherit;letter-spacing:.02em;cursor:pointer}
  #mmi .stage{position:relative;width:min(88vw,352px);aspect-ratio:1/1;margin-bottom:6px}
  #mmi .glow{position:absolute;left:50%;top:50%;width:54%;height:54%;transform:translate(-50%,-50%);
    border-radius:50%;background:radial-gradient(circle,rgba(201,162,75,.09),rgba(201,162,75,0) 70%);pointer-events:none}
  #mmi .core{position:absolute;left:50%;top:50%;width:33%;aspect-ratio:1/1;padding:0;cursor:pointer;
    border-radius:50%;border:1.5px solid #C9A24B;
    background:radial-gradient(circle at 50% 34%,#FCF8EC,#F0E5CB 60%,#DCC9A0);
    display:grid;place-items:center;transform:translate(-50%,-50%);
    box-shadow:0 0 0 4px rgba(201,162,75,.10),0 0 0 5.5px rgba(201,162,75,.50),
      inset 0 0 0 1px rgba(201,162,75,.50),inset 0 0 16px rgba(201,162,75,.16),0 0 18px rgba(201,162,75,.22);
    animation:mmi-breathe 3.6s ease-in-out infinite}
  #mmi .core img{width:86%;height:auto;display:block;pointer-events:none}
  @keyframes mmi-breathe{
    0%,100%{transform:translate(-50%,-50%) scale(1);
      box-shadow:0 0 0 4px rgba(201,162,75,.10),0 0 0 5.5px rgba(201,162,75,.50),inset 0 0 0 1px rgba(201,162,75,.50),inset 0 0 16px rgba(201,162,75,.16),0 0 16px rgba(201,162,75,.20)}
    50%{transform:translate(-50%,-50%) scale(1.05);
      box-shadow:0 0 0 5px rgba(201,162,75,.08),0 0 0 6.5px rgba(201,162,75,.62),inset 0 0 0 1px rgba(201,162,75,.58),inset 0 0 20px rgba(201,162,75,.20),0 0 28px rgba(201,162,75,.30)}}
  #mmi .o{position:absolute;width:28%;aspect-ratio:1/1;border-radius:50%;box-sizing:border-box;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
    text-align:center;padding:7px 5px;overflow:hidden;cursor:pointer;opacity:0;
    background:radial-gradient(120% 120% at 50% 0%,#16553D 0%,#0C3325 56%,#07231A 100%);
    border:1px solid rgba(201,162,75,.72);
    box-shadow:0 10px 22px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,246,214,.10),
      inset 0 0 16px rgba(201,162,75,.10);
    transform:translate(-50%,-50%) scale(.15);
    transition:transform .44s cubic-bezier(.2,1.3,.35,1),opacity .3s ease}
  #mmi .o::before{content:'';position:absolute;inset:3.5px;border-radius:50%;
    border:.75px solid rgba(201,162,75,.42);pointer-events:none}
  #mmi .o::after{content:'';position:absolute;inset:-25% -65%;pointer-events:none;
    background:linear-gradient(100deg,rgba(255,247,220,0) 38%,rgba(255,247,220,.55) 50%,rgba(255,247,220,0) 62%);
    transform:translateX(-140%);mix-blend-mode:screen;opacity:0}
  #mmi.open .o{opacity:1;transform:translate(-50%,-50%) scale(1)}
  #mmi.open .o::after{animation:mmi-shim 1.05s ease-out both;
    animation-delay:calc(620ms + var(--i) * 70ms)}
  @keyframes mmi-shim{
    0%{transform:translateX(-140%);opacity:0}
    12%{opacity:.9}
    88%{opacity:.9}
    100%{transform:translateX(140%);opacity:0}}
  #mmi .o .ic{position:relative;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;
    background:linear-gradient(160deg,#FBF3DA 0%,#E3C377 45%,#B0812F 100%);
    box-shadow:0 1px 4px rgba(0,0,0,.35),inset 0 0 0 .5px rgba(255,255,255,.55)}
  #mmi .o .ic svg{width:13px;height:13px;display:block;stroke:#0A2E22;fill:none;
    stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  #mmi .o .lb{position:relative;display:block;
    font-family:'MM Label','Segoe UI',Tahoma,Arial,sans-serif;font-weight:700;
    font-size:clamp(11px,3.2vw,12.5px);line-height:1.32;letter-spacing:0;padding:2px 0;
    background-image:linear-gradient(180deg,#FDF7E4 0%,#EBCB84 48%,#BE8B33 100%);
    -webkit-background-clip:text;background-clip:text;color:transparent;
    -webkit-text-fill-color:transparent;
    filter:drop-shadow(0 0 7px rgba(201,162,75,.30)) drop-shadow(0 1px 1px rgba(0,0,0,.5));
    overflow-wrap:break-word;word-break:normal;hyphens:none}
  #mmi .hint{margin:14px 0 0;font:600 12.5px/1.4 inherit;color:rgba(246,240,224,.72);letter-spacing:.01em}
  @media (prefers-reduced-motion:reduce){
    #mmi .core{animation:none}
    #mmi .o{transition:opacity .2s ease}
    #mmi.open .o::after{animation:none}}

  `;

  var wrap = null, marked = false;

  var AUD = null;
  function audio() {
    if (AUD === null) {
      try {
        AUD = new Audio('intro.mp3');
        AUD.preload = 'auto';
        AUD.setAttribute('playsinline', '');
        window.__mmiAudio = AUD;
      } catch (e) { AUD = false; }
    }
    return AUD || null;
  }
  function startAudio() {
    var a = audio(); if (!a) return;
    if (!a.paused) return;
    try { var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  }
  function stopAudio() {
    var a = audio(); if (!a) return;
    try { a.pause(); a.currentTime = 0; } catch (e) {}
  }

  function mark() {
    if (marked) return;
    marked = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  function close(after) {
    mark();
    stopAudio();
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
    img.src = 'seal.png?v=2';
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
      var b = el('button', 'o');
      b.type = 'button';
      b.setAttribute('aria-label', it.t);
      b.style.setProperty('--i', i);
      b.style.left = 'calc(50% + ' + (R * Math.cos(a)).toFixed(2) + '%)';
      b.style.top = 'calc(50% + ' + (R * Math.sin(a)).toFixed(2) + '%)';
      b.style.transitionDelay = (90 + i * 60) + 'ms, 0ms';
      var ic = el('span', 'ic');
      ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[it.k] + '</svg>';
      b.appendChild(ic);
      var lb = el('span', 'lb');
      var parts = it.t.split(' ');
      var lines = parts.length > 1 ? parts : [it.t];
      lines.forEach(function (ln, li) {
        if (li) lb.appendChild(document.createElement('br'));
        lb.appendChild(document.createTextNode(ln));
      });
      b.appendChild(lb);
      b.onclick = function () { pick(it); };
      stage.appendChild(b);
    });

    var hint = el('p', 'hint', 'اضغط الشعار لاكتشاف الأكاديمية');

    wrap.appendChild(skip);
    wrap.appendChild(stage);
    wrap.appendChild(hint);
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(wrap);

    function kick(e) {
      if (e && e.target && e.target.closest && e.target.closest('.skip')) return;
      startAudio();
    }
    wrap.addEventListener('pointerdown', kick, { passive: true });
    wrap.addEventListener('touchstart', kick, { passive: true });
    wrap.addEventListener('click', kick);
    startAudio();

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap) close();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
