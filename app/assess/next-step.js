/* من التقييم للتكوين — one suggested next step at the end of an assessment.
   The mapping lives in next-step.json (built from what each scale measures), so the pages
   carry no text and nothing is invented here. The block appears when the result appears;
   with no entry for this assessment, nothing is added. */
(function () {
  var d = document;
  var m = location.pathname.match(/\/assess\/([a-z0-9-]+)\//);
  // the free scale lives at /app/assess/ itself, with no slug after it
  var slug = m ? m[1] : (/\/assess\/?$/.test(location.pathname) ? 'free' : '');
  if (!slug) return;
  var lang = (d.documentElement.lang || 'ar').indexOf('fr') === 0 ? 'fr' : 'ar';
  var T = {
    ar: { t: 'الخطوة اللي من بعد', go: 'ابدا', or: 'ولا، ابدا باللي مفتوح دابا:' },
    fr: { t: 'Le pas d’après', go: 'Commencer', or: 'Ou commencez par ce qui est ouvert aujourd’hui :' }
  }[lang];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function url(u) { return u.replace('{lang}', lang); }

  function block(cfg) {
    var box = d.createElement('div');
    box.id = 'mm-next-step';
    box.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    box.style.cssText = 'margin:22px 0 8px;padding:16px;border:1px solid #E3D8BA;border-radius:16px;background:#FFFBF0;' +
      'font-family:inherit;color:#1B2A24';
    var c = cfg[lang];
    var price = c.p ? ' <span style="color:#8a6d1f;font-weight:800">' + esc(c.p) + '</span>' : '';
    var html = '<div style="font-size:12.5px;letter-spacing:1px;color:#8a6d1f;font-weight:800;margin-bottom:6px">' +
      esc(T.t) + '</div>' +
      '<div style="font-size:17px;font-weight:800;color:#0F3D2E;margin-bottom:4px">' + esc(c.t) + price + '</div>' +
      '<p style="margin:0 0 12px;font-size:14.5px;line-height:1.8;color:#3b4a42">' + esc(c.w) + '</p>' +
      '<a href="' + esc(url(cfg.url)) + '" style="display:inline-block;background:#0F3D2E;color:#F7F2E4;' +
      'text-decoration:none;font-weight:800;font-size:15px;border-radius:12px;padding:12px 20px">' + esc(T.go) + '</a>';
    if (cfg.alt) {
      var a = cfg.alt[lang];
      html += '<div style="margin-top:14px;padding-top:12px;border-top:1px dashed #E3D8BA;font-size:13.5px;color:#5E6B63">' +
        esc(T.or) + ' <a href="' + esc(url(cfg.alt.url)) + '" style="color:#0F3D2E;font-weight:800">' +
        esc(a.t) + (a.p ? ' — ' + esc(a.p) : '') + '</a></div>';
    }
    box.innerHTML = html;
    return box;
  }

  function place(cfg) {
    if (d.getElementById('mm-next-step')) return;
    var host = d.getElementById('rep') || d.querySelector('.rep, #report, main');
    if (!host) return;
    var b = block(cfg);
    if (host.id === 'rep') host.appendChild(b);
    else host.insertBefore(b, host.firstChild);
  }

  function go() {
    fetch('/app/assess/next-step.json', { cache: 'force-cache' })
      .then(function (r) { return r.json(); })
      .then(function (all) {
        var cfg = all[slug];
        if (!cfg) return;
        if (location.search.indexOf('nextstep=1') > -1) { place(cfg); return; }
        var done = false;
        function tryPlace() {
          if (done) return;
          var host = d.getElementById('rep');
          if (!host || host.textContent.trim().length <= 40) return;
          done = true;
          place(cfg);
        }
        // the result is written into #rep (sometimes replacing the node), so watch the document
        var obs = new MutationObserver(tryPlace);
        obs.observe(d.body, { childList: true, subtree: true, characterData: true });
        var ticks = 0;
        var iv = setInterval(function () {
          tryPlace();
          if (done || ++ticks > 120) { clearInterval(iv); if (done) obs.disconnect(); }
        }, 500);
        tryPlace();
      })
      .catch(function () { });
  }
  if (d.readyState === 'complete') setTimeout(go, 400);
  else addEventListener('load', function () { setTimeout(go, 400); });
})();
