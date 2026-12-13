/* بوابة الحساب: ما كاين حتى محتوى فالتطبيق حتى يدير القارئ حساب.
   Supabase Auth: إيميل دابا، و Google / Facebook منين يتفعّلو.
   الجلسة كتخزن فـlocalStorage "mm_user" (at, rt, exp, email, name, uid). */
(function () {
  var SB = 'https://eerwbqkdhujuehwrbbbg.supabase.co';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var LOGO = SELF ? SELF.replace(/gate\.js(\?.*)?$/, 'logo.png') : 'logo.png';
  var KEY = 'sb_publishable_j4eacf86PVpf9CHcmPLXMg_LTQjW3fQ';
  var K = 'mm_user';

  function read() { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } }
  function write(o) { try { o.v = 1; localStorage.setItem(K, JSON.stringify(o)); } catch (e) { } }
  function clear() { try { localStorage.removeItem(K); } catch (e) { } }
  function valid() { var s = read(); return !!(s && s.at && s.exp && Date.now() < s.exp - 60000); }

  window.MMUser = {
    get: read,
    has: valid,
    clear: clear,
    signOut: function () { clear(); location.reload(); }
  };
  if (valid()) return;

  var T = {
    head: 'أنشئ حسابك في دقيقة',
    sub: 'باش تدخل للتطبيق، خاصك حساب. دقيقة وحدة وكافي، ومن بعد كتلقى كلشي محلول.',
    google: 'Google', facebook: 'Facebook', email: 'الإيميل',
    soon: 'قريب',
    soonNote: 'هاد الخيار قريب إن شاء الله. دابا دخل بالإيميل.',
    name: 'الاسم الكامل', mail: 'البريد الإلكتروني', pass: 'كلمة السر',
    go: 'دير الحساب', have: 'عندك حساب من قبل؟ دخل', back: 'رجع',
    login: 'دخل', loginGo: 'دخول',
    needName: 'كتب سميتك.', needMail: 'كتب بريد إلكتروني صحيح.', needPass: 'كلمة السر خاصها 6 حروف على الأقل.',
    sent: 'صيفطنا ليك إيميل باش تأكد الحساب. حل الإيميل وكليكي على الرابط، ومن بعد رجع هنا.',
    bad: 'ما قدرناش. تحقق من المعلومات وعاود.',
    net: 'ما كاين اتصال. عاود المحاولة.',
    trust: 'الحساب ديالك محفوظ، وما كنشاركوهش مع حتى واحد.'
  };

  function css() {
    var s = document.createElement('style');
    s.textContent =
      '#mm-gate{position:fixed;inset:0;z-index:2147483000;background:linear-gradient(165deg,#145139 0%,#0F3D2E 55%,#082219 100%);color:#F6F0E0;font-family:Cairo,"Segoe UI",Tahoma,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;overflow:auto;padding:26px 18px 40px}' +
      '#mm-gate *{box-sizing:border-box}' +
      '#mm-gate .g-wrap{width:100%;max-width:420px;margin:auto}' +
      '#mm-gate .g-brand{display:flex;align-items:center;gap:12px;justify-content:center;margin:0 auto 22px;width:max-content;max-width:100%}' +
      '#mm-gate .g-brand>div{text-align:start;line-height:1.3}' +
      '#mm-gate .g-brand img{width:56px;height:56px;border-radius:14px;background:#fff;object-fit:contain;padding:3px;border:2px solid #C9A24B}' +
      '#mm-gate .g-brand b{display:block;font-size:17px;line-height:1.35;white-space:nowrap}' +
      '#mm-gate .g-brand small{display:block;color:#C9A24B;letter-spacing:.16em;font-size:10px}' +
      '#mm-gate h1{font-size:26px;line-height:1.5;text-align:center;margin:6px 0 8px;color:#F3D98B}' +
      '#mm-gate p.sub{text-align:center;font-size:14.5px;line-height:1.9;color:#D9D2BC;margin:0 0 20px}' +
      '#mm-gate .g-btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:15px;border-radius:999px;border:0;font:inherit;font-weight:800;font-size:16px;cursor:pointer;margin-bottom:10px;text-align:center}' +
      '#mm-gate .g-btn svg{width:20px;height:20px;flex:0 0 auto}' +
      '#mm-gate .g-google{background:#fff;color:#1f1f1f}' +
      '#mm-gate .g-fb{background:#1877F2;color:#fff}' +
      '#mm-gate .g-mail{background:linear-gradient(180deg,#E4C777,#C9A24B);color:#10281F}' +
      '#mm-gate .g-btn[disabled]{opacity:.55;cursor:default;position:relative}' +
      '#mm-gate .g-btn[disabled] .soon{position:absolute;inset-inline-end:12px;font-size:11px;font-weight:700;background:rgba(15,61,46,.12);color:#0F3D2E;border-radius:999px;padding:3px 9px}' +
      '#mm-gate .g-fb .soon{background:rgba(255,255,255,.22);color:#fff}' +
      '#mm-gate .g-note{font-size:12.5px;color:#C9A24B;text-align:center;min-height:18px;margin:6px 0 0}' +
      '#mm-gate label{display:block;font-size:13px;color:#CFC7AE;margin:12px 0 6px;font-weight:700}' +
      '#mm-gate input{width:100%;padding:14px;border-radius:13px;border:1px solid rgba(201,162,75,.5);background:rgba(255,255,255,.07);color:#fff;font:inherit;font-size:16px}' +
      '#mm-gate input::placeholder{color:#9FB0A6}' +
      '#mm-gate .g-msg{font-size:13.5px;text-align:center;margin-top:10px;min-height:20px;color:#F3D98B}' +
      '#mm-gate .g-msg.err{color:#F0A79B}' +
      '#mm-gate .g-alt{display:block;width:100%;background:none;border:0;color:#CFC7AE;font:inherit;font-size:13.5px;text-decoration:underline;text-underline-offset:3px;margin-top:14px;cursor:pointer}' +
      '#mm-gate .g-trust{font-size:11.5px;color:#8FA396;text-align:center;margin-top:18px;line-height:1.8}' +
      'body.mm-gated{overflow:hidden}' +
      'body.mm-gated>main,body.mm-gated>header,body.mm-gated>section{filter:blur(6px)}';
    document.head.appendChild(s);
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function build() {
    css();
    document.body.classList.add('mm-gated');
    var g = el('div', '');
    g.id = 'mm-gate';
    g.innerHTML =
      '<div class="g-wrap">' +
        '<div class="g-brand"><img src="' + LOGO + '" alt=""><div><b>أكاديمية ماستر مايند</b><small>MASTERMIND ACADEMY</small></div></div>' +
        '<h1>' + T.head + '</h1>' +
        '<p class="sub">' + T.sub + '</p>' +
        '<div id="mm-gate-choose">' +
          '<button class="g-btn g-google" type="button" disabled>' + iconG() + T.google + '<span class="soon">' + T.soon + '</span></button>' +
          '<button class="g-btn g-fb" type="button" disabled>' + iconF() + T.facebook + '<span class="soon">' + T.soon + '</span></button>' +
          '<button class="g-btn g-mail" type="button" id="mm-gate-mail">' + iconM() + T.email + '</button>' +
          '<p class="g-note" id="mm-gate-note"></p>' +
        '</div>' +
        '<form id="mm-gate-form" style="display:none" novalidate>' +
          '<label for="mm-g-name">' + T.name + '</label><input id="mm-g-name" autocomplete="name" placeholder="سميتك">' +
          '<label for="mm-g-mail">' + T.mail + '</label><input id="mm-g-mail" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="email@example.com">' +
          '<label for="mm-g-pass">' + T.pass + '</label><input id="mm-g-pass" type="password" autocomplete="new-password" dir="ltr" placeholder="••••••">' +
          '<button class="g-btn g-mail" type="submit" id="mm-g-go" style="margin-top:16px">' + T.go + '</button>' +
          '<div class="g-msg" id="mm-g-msg"></div>' +
          '<button class="g-alt" type="button" id="mm-g-login">' + T.have + '</button>' +
        '</form>' +
        '<div class="g-trust">' + T.trust + '</div>' +
      '</div>';
    document.body.appendChild(g);

    var note = document.getElementById('mm-gate-note');
    g.querySelector('.g-google').addEventListener('click', function () { note.textContent = T.soonNote; });
    g.querySelector('.g-fb').addEventListener('click', function () { note.textContent = T.soonNote; });

    var choose = document.getElementById('mm-gate-choose');
    var form = document.getElementById('mm-gate-form');
    var msg = document.getElementById('mm-g-msg');
    var mode = 'signup';

    document.getElementById('mm-gate-mail').addEventListener('click', function () {
      choose.style.display = 'none'; form.style.display = 'block';
      document.getElementById('mm-g-name').focus();
    });
    document.getElementById('mm-g-login').addEventListener('click', function () {
      if (mode === 'signup') {
        mode = 'login';
        document.getElementById('mm-g-name').parentNode.style.display = 'none';
        document.getElementById('mm-g-name').style.display = 'none';
        document.getElementById('mm-g-go').textContent = T.login;
        this.textContent = T.back;
        msg.textContent = '';
      } else {
        mode = 'signup';
        document.getElementById('mm-g-name').style.display = 'block';
        document.getElementById('mm-g-go').textContent = T.go;
        this.textContent = T.have;
        msg.textContent = '';
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('mm-g-name').value.trim();
      var mail = document.getElementById('mm-g-mail').value.trim();
      var pass = document.getElementById('mm-g-pass').value;
      if (mode === 'signup' && name.length < 2) { fail(T.needName); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { fail(T.needMail); return; }
      if (pass.length < 6) { fail(T.needPass); return; }
      var go = document.getElementById('mm-g-go');
      go.disabled = true; go.textContent = '…'; msg.className = 'g-msg'; msg.textContent = '';
      var url = mode === 'signup' ? SB + '/auth/v1/signup' : SB + '/auth/v1/token?grant_type=password';
      var body = mode === 'signup' ? { email: mail, password: pass, data: { full_name: name } } : { email: mail, password: pass };
      fetch(url, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          go.disabled = false; go.textContent = mode === 'signup' ? T.go : T.login;
          var j = res.j || {};
          if (!res.ok) { fail(j.msg || j.error_description || j.message || T.bad); return; }
          if (j.access_token) {
            write({ at: j.access_token, rt: j.refresh_token || null, exp: Date.now() + ((j.expires_in || 3600) * 1000), email: (j.user && j.user.email) || mail, name: (j.user && j.user.user_metadata && j.user.user_metadata.full_name) || name, uid: j.user && j.user.id });
            unlock();
            return;
          }
          if (mode === 'signup') { msg.className = 'g-msg'; msg.textContent = T.sent; }
          else { fail(T.bad); }
        })
        .catch(function () { go.disabled = false; go.textContent = mode === 'signup' ? T.go : T.login; fail(T.net); });
    });

    function fail(t) { msg.className = 'g-msg err'; msg.textContent = t; }
  }

  function unlock() {
    var g = document.getElementById('mm-gate');
    if (g) g.parentNode.removeChild(g);
    document.body.classList.remove('mm-gated');
    document.dispatchEvent(new CustomEvent('mm-user-in'));
  }

  function iconG() { return '<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.4 5.4 2.5 13.2l7.8 6.1C12.2 13.3 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-2.8-.4-4.1H24v8.4h12.5c-.3 2.1-1.6 5.2-4.6 7.3l7.6 5.9c4.4-4.1 6.6-10.1 6.6-17.5z"/><path fill="#FBBC05" d="M10.3 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.3.8-4.7l-7.8-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.5 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.6l-7.6-5.9c-2.1 1.4-4.8 2.4-7.6 2.4-6.4 0-11.8-3.8-13.7-9.1l-7.8 6.1C6.4 42.6 14.6 48 24 48z"/></svg>'; }
  function iconF() { return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.6 21v-7.1h2.4l.4-2.8h-2.8V9.3c0-.8.2-1.4 1.4-1.4h1.5V5.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.1H8.1v2.8h2.5V21h3z"/></svg>'; }
  function iconM() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="2.6" y="5" width="18.8" height="14" rx="3"/><path d="M3 7l9 6 9-6"/></svg>'; }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
