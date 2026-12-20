/* تثبيت التطبيق على الشاشة الرئيسية.
   يلتقط beforeinstallprompt ويعرض شريطاً بزر تثبيت حقيقي،
   ويستجيب لرابط ?install=1 القادم من زر الموقع أو من رمز الـQR:
   إن كان التثبيت متاحاً يعرض الزر فوراً، وإلا يشرح الخطوات حسب المتصفح. */
(function () {
  var T = {
    install: 'تثبيت التطبيق',
    title: 'ثبّت تطبيق الأكاديمية',
    sub: 'يفتح من الشاشة الرئيسية بدون متصفح، ويشتغل بدون إنترنت.',
    close: 'إغلاق',
    how: 'لتثبيت التطبيق: قائمة المتصفح ⋮ ثم «إضافة إلى الشاشة الرئيسية».',
    ios: 'لتثبيت التطبيق: زر المشاركة في سفاري ثم «إضافة إلى الشاشة الرئيسية».',
    desktop: 'لتثبيت التطبيق: أيقونة التثبيت في شريط العنوان، أو قائمة المتصفح ثم «تثبيت».'
  };
  var KEY = 'mm_install_dismissed';
  var bip = null;
  var bar = null;
  var hideTimer = null;
  function seen(){ try { return sessionStorage.getItem('mm_install_seen') === '1'; } catch (e) { return false; } }
  function markSeen(){ try { sessionStorage.setItem('mm_install_seen', '1'); } catch (e) {} }
  var auto = /[?&]install=1\b/.test(location.search);

  function standalone() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function dismissed() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function remember() {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isAndroid() { return /Android/i.test(navigator.userAgent); }

  function style() {
    if (document.getElementById('mm-install-css')) return;
    var st = document.createElement('style');
    st.id = 'mm-install-css';
    st.textContent =
      '#mmInstall{position:fixed;inset-inline:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:100001;' +
      'background:#0F3D2E;color:#F6F0E0;border:1px solid rgba(201,162,75,.65);border-radius:16px;padding:14px 16px;' +
      'box-shadow:0 14px 34px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center;max-width:560px;margin-inline:auto}' +
      '#mmInstall .mm-it{flex:1 1 auto;min-width:0}' +
      '#mmInstall b{display:block;color:#F3D98B;font-size:15px;font-weight:800;line-height:1.5}' +
      '#mmInstall small{display:block;color:#CFC7AE;font-size:12.5px;line-height:1.7;margin-top:2px}' +
      '#mmInstall button{font:inherit;font-weight:800;border:0;cursor:pointer}' +
      '#mmInstall .mm-igo{background:linear-gradient(180deg,#E4C777,#C9A24B);color:#10281F;border-radius:999px;' +
      'padding:11px 16px;font-size:14px;white-space:nowrap}' +
      '#mmInstall .mm-ix{background:none;color:#CFC7AE;font-size:20px;line-height:1;padding:4px 6px}' +
      '#mmInstall.mm-how{align-items:flex-start}';
    (document.head || document.documentElement).appendChild(st);
  }

  function hide() {
    if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
    bar = null;
  }

  function show(mode) {
    style();
    hide();
    bar = document.createElement('div');
    bar.id = 'mmInstall';
    if (mode === 'how') bar.className = 'mm-how';
    var box = document.createElement('div');
    box.className = 'mm-it';
    var b = document.createElement('b');
    var s = document.createElement('small');
    if (mode === 'how') {
      b.textContent = T.title;
      s.textContent = isIOS() ? T.ios : (isAndroid() ? T.how : T.desktop);
    } else {
      b.textContent = T.title;
      s.textContent = T.sub;
    }
    box.appendChild(b);
    box.appendChild(s);
    bar.appendChild(box);
    if (mode !== 'how') {
      var go = document.createElement('button');
      go.type = 'button';
      go.className = 'mm-igo';
      go.textContent = T.install;
      go.addEventListener('click', function () {
        if (!bip) { show('how'); return; }
        var ev = bip;
        bip = null;
        ev.prompt();
        ev.userChoice.then(function (r) {
          if (r && r.outcome === 'accepted') { remember(); hide(); }
          else { hide(); }
        }, function () { hide(); });
      });
      bar.appendChild(go);
    }
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'mm-ix';
    x.setAttribute('aria-label', T.close);
    x.textContent = '\u00d7';
    x.addEventListener('click', function () { remember(); hide(); });
    bar.appendChild(x);
    (document.body || document.documentElement).appendChild(bar);
    /* the auto bar steps aside after a few seconds so it never sits on top of a page button */
    if (mode !== 'how') { clearTimeout(hideTimer); hideTimer = setTimeout(hide, 9000); }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    bip = e;
    if (dismissed() || standalone() || seen()) return;
    markSeen();
    show('install');
  });

  window.addEventListener('appinstalled', function () {
    remember();
    hide();
    var has = false;
    try { has = !!localStorage.getItem('mm_member'); } catch (e) {}
    if (!has && /\/app\/(index\.html)?$/.test(location.pathname)) location.href = 'join/';
  });

  /* ?install=1: القادم من زر الموقع أو من رمز الـQR */
  if (auto && !standalone()) {
    setTimeout(function () {
      if (bip) { show('install'); return; }
      if (!dismissed()) show('how');
    }, 1400);
  }

  if (standalone()) {
    document.documentElement.setAttribute('data-standalone', '1');
  }
})();
