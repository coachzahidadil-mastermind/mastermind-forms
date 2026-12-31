/* بوابة الحساب: ما كاين حتى محتوى فالتطبيق حتى يدير القارئ حساب.
   Supabase Auth: إيميل دابا، و Google / Facebook منين يتفعّلو.
   الجلسة كتخزن فـlocalStorage "mm_user" (at, rt, exp, email, name, uid). */
(function () {
  var SB = 'https://eerwbqkdhujuehwrbbbg.supabase.co';
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var LOGO = SELF ? SELF.replace(/gate\.js(\?.*)?$/, 'logo-2.png') : 'logo-2.png';
  var PHOTO = SELF ? SELF.replace(/gate\.js(\?.*)?$/, 'founder-banner.jpg') : 'founder-banner.jpg';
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
  /* Coming back from Google: Supabase hands the session back in the URL hash.
     Take it, keep it the same way the password form does, and clean the address. */
  function fromHash() {
    var h = location.hash || '';
    if (h.indexOf('access_token=') < 0) return false;
    var p = {};
    h.replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) { try { p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { } }
    });
    if (!p.access_token) return false;
    write({ at: p.access_token, rt: p.refresh_token || null,
            exp: Date.now() + ((parseInt(p.expires_in, 10) || 3600) * 1000),
            email: '', name: '', uid: '' });
    try { if (p.refresh_token) localStorage.setItem('mm_rt', p.refresh_token); } catch (e) { }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    /* the name and address live behind the token */
    fetch(SB + '/auth/v1/user', { headers: { apikey: KEY, Authorization: 'Bearer ' + p.access_token } })
      .then(function (r) { return r.json(); })
      .then(function (u) {
        if (!u || !u.id) return;
        var s2 = read() || {};
        s2.email = u.email || s2.email || '';
        s2.name = (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || s2.name || '';
        s2.uid = u.id;
        write(s2);
      }).catch(function () { });
    return true;
  }
  fromHash();

  if (valid()) return;

  /* A signed-in user must never be shown the signup card. Two other places keep a
     session: the member panel stores its refresh token in mm_rt, and this gate's own
     session (mm_user) can be past its hour while still refreshable. Try both before
     building the gate; only build it when there is no session to restore. */
  function adopt(j, mail) {
    if (!j || !j.access_token) return false;
    write({ at: j.access_token, rt: j.refresh_token || null, exp: Date.now() + ((j.expires_in || 3600) * 1000),
            email: (j.user && j.user.email) || mail || (read() || {}).email || '', name: (j.user && j.user.user_metadata && j.user.user_metadata.full_name) || (read() || {}).name || '', uid: j.user && j.user.id });
    try { if (j.refresh_token) localStorage.setItem('mm_rt', j.refresh_token); } catch (e) { }
    return true;
  }
  function restore(done) {
    var rt = null, s0 = read();
    try { rt = localStorage.getItem('mm_rt'); } catch (e) { }
    if (!rt && s0 && s0.rt) rt = s0.rt;
    if (!rt) { done(false); return; }
    fetch(SB + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: rt })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) { if (res.ok && adopt(res.j, null)) { done(true); return; } try { localStorage.removeItem('mm_rt'); } catch (e) { } done(false); })
      .catch(function () { done(false); });
  }

  var T = {
    head: 'أنشئ حسابك في دقيقة',
    sub: 'للدخول إلى التطبيق تحتاج إلى حساب. دقيقة واحدة تكفي، ثم تجد كل شيء مفتوحاً.',
    google: 'Google', facebook: 'Facebook', email: 'البريد الإلكتروني',
    soon: 'قريباً',
    soonNote: 'هذا الخيار قريب إن شاء الله. ادخل الآن بالبريد الإلكتروني.',
    name: 'الاسم الكامل', mail: 'البريد الإلكتروني', pass: 'كلمة السر',
    go: 'أنشئ الحساب', have: 'لديك حساب من قبل؟ ادخل', back: 'رجوع',
    login: 'دخول', loginGo: 'دخول',
    headLogin: 'ادخل إلى حسابك', subLogin: 'اكتب البريد الإلكتروني وكلمة السر، تجد كل شيء مفتوحاً.', forgot: 'نسيت كلمة السر؟',
    needName: 'اكتب اسمك.', needMail: 'اكتب بريداً إلكترونياً صحيحاً.', needPass: 'كلمة السر تحتاج إلى 6 أحرف على الأقل.',
    sent: 'أرسلنا إليك بريداً إلكترونياً لتأكيد الحساب. افتح البريد واضغط على الرابط، ثم ارجع هنا.',
    bad: 'لم نتمكن من ذلك. تحقق من المعلومات وأعد المحاولة.',
    net: 'لا يوجد اتصال. أعد المحاولة.',
    trust: 'حسابك محفوظ، ولا نشاركه مع أي أحد.',
    consent: 'أوافق على معالجة معطياتي الشخصية حسب <a href="https://mastermindacademyglobal.com/ar/privacy/" target="_blank" rel="noopener" style="color:#F3D98B">الإشعار بالمعلومات</a>',
    needConsent: 'يجب أن توافق على الإشعار بالمعلومات قبل إنشاء الحساب.',
    notice: 'https://mastermindacademyglobal.com/ar/privacy/'
  };
  var T_FR = {
    head: 'Créez votre compte en une minute',
    sub: "Pour entrer dans l'application, il faut un compte. Une minute suffit, ensuite tout est ouvert.",
    google: 'Google', facebook: 'Facebook', email: 'E-mail',
    soon: 'bientôt',
    soonNote: 'Cette option arrive bientôt. Pour le moment, entrez avec votre e-mail.',
    name: 'Nom complet', mail: 'Adresse e-mail', pass: 'Mot de passe',
    go: 'Créer le compte', have: 'Vous avez déjà un compte ? Connectez-vous', back: 'Retour',
    login: 'Se connecter', loginGo: 'Connexion',
    headLogin: 'Connectez-vous', subLogin: 'Entrez votre e-mail et votre mot de passe, et tout s\'ouvre.', forgot: 'Mot de passe oublié ?',
    needName: 'Écrivez votre nom.', needMail: 'Écrivez une adresse e-mail valide.', needPass: 'Le mot de passe doit faire au moins 6 caractères.',
    sent: "Nous vous avons envoyé un e-mail pour confirmer le compte. Ouvrez-le, cliquez sur le lien, puis revenez ici.",
    bad: "Nous n'avons pas pu. Vérifiez les informations et réessayez.",
    net: 'Pas de connexion. Réessayez.',
    trust: 'Votre compte est protégé et nous ne le partageons avec personne.',
    consent: "J'accepte le traitement de mes données personnelles selon <a href=\"https://mastermindacademyglobal.com/fr/privacy/\" target=\"_blank\" rel=\"noopener\" style=\"color:#F3D98B\">la notice d'information</a>",
    needConsent: "Vous devez accepter la notice d'information avant de créer le compte.",
    notice: 'https://mastermindacademyglobal.com/fr/privacy/'
  };
  var LANG = ((document.documentElement.lang || 'ar') + '').toLowerCase().indexOf('fr') === 0 ? 'fr' : 'ar';
  if (LANG === 'fr') T = T_FR;

  var E = {
    ar: {
      exists: 'هذا الحساب موجود من قبل. ادخل به.',
      badcreds: 'البريد الإلكتروني أو كلمة السر غير متطابقين. أعد المحاولة، أو غيّر كلمة السر.',
      unconfirmed: 'يجب تأكيد البريد الإلكتروني قبل الدخول. افتح البريد الذي أرسلناه إليك.',
      weak: 'كلمة السر ضعيفة: ستة أحرف على الأقل.',
      bademail: 'البريد الإلكتروني غير صحيح.',
      rate: 'محاولات كثيرة. انتظر بضع دقائق وأعد المحاولة.',
      disabled: 'التسجيل متوقف حالياً. أعد المحاولة لاحقاً.',
      unknown: 'لم نتمكن من إدخالك. أعد المحاولة.'
    },
    fr: {
      exists: 'Ce compte existe déjà. Connectez-vous avec.',
      badcreds: "L'e-mail ou le mot de passe ne correspondent pas. Réessayez, ou changez le mot de passe.",
      unconfirmed: "Confirmez d'abord votre e-mail. Ouvrez le message que nous vous avons envoyé.",
      weak: 'Mot de passe trop faible : six caractères au minimum.',
      bademail: "L'adresse e-mail n'est pas valide.",
      rate: 'Trop de tentatives. Patientez quelques minutes et réessayez.',
      disabled: "L'inscription est fermée pour le moment. Réessayez plus tard.",
      unknown: "Nous n'avons pas pu vous connecter. Réessayez."
    }
  };
  function authCode(j) {
    var code = ((j && (j.error_code || j.code)) || '') + ' ';
    var raw = ((j && (j.msg || j.error_description || j.message)) || '') + '';
    var s = (code + raw).toLowerCase();
    if (/already[_ ]?registered|user_already_exists/.test(s)) return 'exists';
    if (/invalid[_ ]?credentials|invalid login credentials|invalid_grant/.test(s)) return 'badcreds';
    if (/email[_ ]?not[_ ]?confirmed/.test(s)) return 'unconfirmed';
    if (/weak[_ ]?password|password should be|password is too short/.test(s)) return 'weak';
    if (/email_address_invalid|invalid[_ ]?email|validation_failed/.test(s)) return 'bademail';
    if (/rate[_ ]?limit|over_email_send_rate_limit|over_request_rate_limit|too many/.test(s)) return 'rate';
    if (/signup[_ ]?disabled|signups not allowed/.test(s)) return 'disabled';
    return 'unknown';
  }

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
    var st=document.createElement('style');st.textContent='\n.g-founder{display:block;background:#0F3D2E;border:1px solid rgba(198,160,74,.5);border-radius:14px;padding:10px 12px;margin:0 0 14px}\n.g-founder img{width:100%;height:auto;border-radius:10px;border:1.5px solid #C6A04A;display:block;margin-bottom:8px}\n.g-founder b{display:block;color:#F7F1E1;font-size:15px}\n.g-founder small{display:block;color:#E7D6A6;font-size:11.5px;font-weight:700;margin:2px 0 3px;line-height:1.5}\n.g-founder i{display:block;color:#fff;font-size:12.5px;font-style:normal;font-weight:700;line-height:1.5}';document.head.appendChild(st);
    g.innerHTML =
      '<div class="g-wrap">' +
        '<div class="g-brand"><img src="' + LOGO + '" alt=""><div><b>أكاديمية ماستر مايند</b><small>MASTERMIND ACADEMY</small></div></div>' +
        '<div class="g-founder"><img src="' + PHOTO + '" width="800" height="297" alt="زهيد عادل — MASTERMIND ACADEMY"><div><b>زهيد عادل</b><small>مؤسس MASTERMIND ACADEMY وصاحب منهجية MASTERMIND</small><i>من الفكرة إلى الوعي، ومن الوعي إلى التغيير.</i></div></div>' +
        '<h1>' + T.head + '</h1>' +
        '<p class="sub">' + T.sub + '</p>' +
        '<div id="mm-gate-choose">' +
          '<button class="g-btn g-google" type="button" id="mm-gate-google">' + iconG() + T.google + '</button>' +
          '<button class="g-btn g-fb" type="button" disabled>' + iconF() + T.facebook + '<span class="soon">' + T.soon + '</span></button>' +
          '<button class="g-btn g-mail" type="button" id="mm-gate-mail">' + iconM() + T.email + '</button>' +
          '<p class="g-note" id="mm-gate-note"></p>' +
        '</div>' +
        '<form id="mm-gate-form" style="display:none" novalidate>' +
          '<label for="mm-g-name">' + T.name + '</label><input id="mm-g-name" autocomplete="name" placeholder="اسمك">' +
          '<label for="mm-g-mail">' + T.mail + '</label><input id="mm-g-mail" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="email@example.com">' +
          '<label for="mm-g-pass">' + T.pass + '</label><input id="mm-g-pass" type="password" autocomplete="new-password" dir="ltr" placeholder="••••••">' +
          '<label id="mm-g-consentwrap" style="display:flex;gap:8px;align-items:flex-start;font-weight:400;margin-top:14px;font-size:13px;line-height:1.7;color:#CFC7AE">'
            + '<input id="mm-g-consent" type="checkbox" required style="width:auto;margin-top:4px;flex:none">'
            + '<span>' + T.consent + '</span></label>'
          + '<button class="g-btn g-mail" type="submit" id="mm-g-go" style="margin-top:16px">' + T.go + '</button>' +
          '<div class="g-msg" id="mm-g-msg"></div>' +
          '<button class="g-alt" type="button" id="mm-g-login">' + T.have + '</button>' +
          '<a class="g-alt" id="mm-g-forgot" href="/app/reset/" style="display:none">' + T.forgot + '</a>' +
        '</form>' +
        '<div class="g-trust">' + T.trust + '</div>' +
      '</div>';
    document.body.appendChild(g);

    var note = document.getElementById('mm-gate-note');
    g.querySelector('#mm-gate-google').addEventListener('click', function () {
      note.textContent = '...';
      location.href = SB + '/auth/v1/authorize?provider=google&redirect_to=' +
        encodeURIComponent(location.origin + location.pathname);
    });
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
        showName(false);
        setHead('login');
        document.getElementById('mm-g-go').textContent = T.login;
        this.textContent = T.back;
        msg.textContent = '';
      } else {
        mode = 'signup';
        showName(true);
        setHead('signup');
        document.getElementById('mm-g-go').textContent = T.go;
        this.textContent = T.have;
        msg.textContent = '';
      }
    });

    function setHead(m) {
      var fg = document.getElementById('mm-g-forgot');
      if (fg) fg.style.display = (m === 'login') ? 'block' : 'none';
      var h = document.querySelector('#mm-gate h1');
      var sub = document.querySelector('#mm-gate p.sub');
      if (h) h.textContent = (m === 'login' && T.headLogin) ? T.headLogin : T.head;
      if (sub) sub.textContent = (m === 'login' && T.subLogin) ? T.subLogin : T.sub;
    }

    function showName(on) {
      var inp = document.getElementById('mm-g-name');
      var lab = document.querySelector('label[for="mm-g-name"]');
      inp.style.display = on ? 'block' : 'none';
      if (lab) lab.style.display = on ? 'block' : 'none';
      var cw = document.getElementById('mm-g-consentwrap');
      if (cw) cw.style.display = on ? 'flex' : 'none';
    }

    function toLogin(mail) {
      mode = 'login';
      showName(false);
      setHead('login');
      document.getElementById('mm-g-go').textContent = T.login;
      document.getElementById('mm-g-login').textContent = T.back;
      if (mail) document.getElementById('mm-g-mail').value = mail;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('mm-g-name').value.trim();
      var mail = document.getElementById('mm-g-mail').value.trim();
      var pass = document.getElementById('mm-g-pass').value;
      if (mode === 'signup' && name.length < 2) { fail(T.needName); return; }
      if (mode === 'signup') { var ck = document.getElementById('mm-g-consent'); if (!ck || !ck.checked) { fail(T.needConsent); return; } }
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
          if (!res.ok) {
            var code = authCode(j);
            if (code === 'exists') {
              toLogin(mail);
              fail(E[LANG].exists);
              document.getElementById('mm-g-pass').focus();
              return;
            }
            fail(E[LANG][code] || E[LANG].unknown);
            return;
          }
          if (mode === 'signup') { try { fetch(SB + '/rest/v1/rpc/log_consent', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_email: mail, p_version: '2026-12-22', p_url: T.notice, p_source: 'gate-signup' }) }); } catch (x) {} }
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

  var started = false;
  function boot() {
    if (started) return; started = true;
    restore(function (signedIn) {
      if (signedIn) { document.dispatchEvent(new CustomEvent('mm-user-in')); return; }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
    });
  }
  boot();
})();
