/* مدخل العضوية في التطبيق: بطاقة في الرئيسية ومدخل في القائمة.
   غير مسجّل: «أنشئ حسابك». مسجّل: «مساحتي» مع البرنامج المطلوب. */
(function () {
  var d = document;
  function member() {
    try {
      var m = JSON.parse(localStorage.getItem('mm_member') || 'null');
      if (m && m.name) return m;
    } catch (e) { }
    /* signed in through the account gate or the member panel, without a completed order */
    try {
      var u = JSON.parse(localStorage.getItem('mm_user') || 'null');
      if (u && u.at && Date.now() < (u.exp || 0) - 60000 && (u.email || u.name)) {
        return { name: u.name || u.email, program: '', phone: '', email: u.email || '', signedIn: true };
      }
    } catch (e) { }
    try {
      if (localStorage.getItem('mm_rt')) return { name: '', program: '', phone: '', signedIn: true };
    } catch (e) { }
    return null;
  }
  function style() {
    if (d.getElementById('mm-member-css')) return;
    var st = d.createElement('style');
    st.id = 'mm-member-css';
    st.textContent =
      '.mm-mcard{margin:14px 0;background:#FFFBF0;border:1px solid #E3D8BA;border-radius:18px;padding:15px 16px;' +
      'border-inline-start:4px solid #C9A24B;box-shadow:0 10px 26px rgba(15,61,46,.08)}' +
      '.mm-mcard b{display:block;font-size:16px;color:#0F3D2E;line-height:1.5}' +
      '.mm-mcard p{margin:2px 0 10px;font-size:13.5px;color:#5E6B63;line-height:1.75}' +
      '.mm-mcard a{display:inline-block;background:linear-gradient(180deg,#E4C777,#C9A24B);color:#10281F;' +
      'text-decoration:none;font-weight:800;border-radius:999px;padding:11px 18px;font-size:15px}' +
      '.mm-mlink{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 2px;' +
      'color:#F3D98B;text-decoration:none;font-weight:800;font-size:15.5px}';
    (d.head || d.documentElement).appendChild(st);
  }
  function card() {
    var home = d.getElementById('v-home');
    if (!home || home.querySelector('.mm-mcard')) return;
    var m = member();
    style();
    var box = d.createElement('div');
    box.className = 'mm-mcard';
    var b = d.createElement('b');
    var p = d.createElement('p');
    var a = d.createElement('a');
    if (m) {
      b.textContent = 'مساحتي';
      var sub = m.program || 'حسابك جاهز';
      if (m.phone) sub += ' · ' + m.phone;
      p.textContent = sub;
      a.textContent = 'افتح مساحتي';
      a.href = 'member/';
    } else {
      b.textContent = 'أنشئ حسابك في دقيقة';
      p.textContent = 'الاسم ورقم الهاتف والبرنامج الذي تريده. المدرب كيتصل بيك وكيفعّل، وكتلقى بلاصتك هنا.';
      a.textContent = 'أنشئ حسابك';
      a.href = 'join/';
    }
    box.appendChild(b); box.appendChild(p); box.appendChild(a);
    var anchor = home.querySelector('h1') || home.firstChild;
    if (anchor && anchor.nextSibling) home.insertBefore(box, anchor.nextSibling);
    else home.appendChild(box);
  }
  function menu() {
    var m = d.getElementById('mmm');
    if (!m || m.querySelector('.mm-mlink')) return;
    style();
    var mem = member();
    var a = d.createElement('a');
    a.className = 'mm-mlink';
    a.href = mem ? 'member/' : 'join/';
    a.textContent = mem ? 'مساحتي' : 'أنشئ حسابك';
    m.appendChild(a);
  }
  function build() { card(); menu(); }
  build();
  try {
    var mo = new MutationObserver(build);
    mo.observe(d.documentElement, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); build(); }, 20000);
  } catch (e) {
    var n = 0;
    (function t() { build(); if (n++ > 40) return; setTimeout(t, 400); })();
  }
})();
