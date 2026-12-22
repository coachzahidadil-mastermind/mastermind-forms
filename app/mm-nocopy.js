/* No copying, sharing stays.
   The rule (Dec 11): nothing on the site may be copied or downloaded, sharing is fine,
   screenshots are not our problem.

   What this does, on every page:
   - a small mark in the footer: a struck-through copy icon and one line of text;
   - text and images cannot be selected or dragged out, the context menu is closed on content;
   - the copy and cut events are refused.

   What it must never break: inputs, textareas, selects, contenteditable fields, the admin
   panel, the audio and video players, and every share / WhatsApp control. Those are all
   excluded below. */
(function () {
  var AR = /\/ar\//.test(location.pathname) || !/\/fr\//.test(location.pathname);
  var LINE = AR ? 'النسخ والتحميل ممنوع — المشاركة مسموحة'
                : 'Copie et téléchargement interdits — le partage est permis';
  var FREE = 'input,textarea,select,option,[contenteditable],[contenteditable="true"],' +
             '.admin,.admin-panel,#admin,.mm-ps-m,.mm-ps-m *,.ppx-m,.editable,.mm-allow';

  function free(el) {
    return !!(el && el.closest && el.closest(FREE));
  }

  function style() {
    if (document.getElementById('mm-nocopy-style')) return;
    var s = document.createElement('style');
    s.id = 'mm-nocopy-style';
    s.textContent =
      'body{-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none}' +
      'img{-webkit-user-drag:none;-khtml-user-drag:none;-moz-user-drag:none;-o-user-drag:none}' +
      FREE.split(',').map(function (x) { return x.trim(); }).join(',') +
      '{-webkit-user-select:text !important;user-select:text !important}' +
      '.mm-nocopy{display:flex;align-items:center;justify-content:center;gap:9px;' +
      'margin:14px auto 0;padding:11px 14px 0;border-top:1px solid rgba(198,160,74,.35);' +
      'color:#6b5a2e;font-size:12.5px;line-height:1.5;font-weight:700;max-width:520px;text-align:center}' +
      '.mm-nocopy svg{flex:0 0 auto;width:19px;height:19px;opacity:.9}' +
      '.mm-nocopy span{letter-spacing:.01em}' +
      '.mm-nocopy--bare{margin:26px auto 30px;padding:0;border:0}'+
      '.mm-nocopy--gate{color:#E7DFC7;border-top-color:rgba(198,160,74,.45);margin:22px auto 0;max-width:340px}'+
      '.mm-nocopy--gate svg{opacity:.95}';
    document.head.appendChild(s);
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#C6A04A" stroke-width="1.6" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="9" y="9" width="11" height="11" rx="2"></rect>' +
    '<path d="M15 5.5A2 2 0 0 0 13 4H6a2 2 0 0 0-2 2v7a2 2 0 0 0 1.5 1.94"></path>' +
    '<path d="M3 3l18 18" stroke="#0F3D2E"></path></svg>';

  function badge() {
    if (document.querySelector('.mm-nocopy')) return;
    var d = document.createElement('div');
    d.className = 'mm-nocopy';
    d.setAttribute('role', 'note');
    d.innerHTML = ICON + '<span>' + LINE + '</span>';
    var inFoot = document.querySelector('.foot .mmf-in, .foot .mmf-brand, .mmf-in, .mmf-brand');
    if (inFoot && inFoot.parentNode) {
      if (inFoot.classList.contains('mmf-brand')) inFoot.parentNode.insertBefore(d, inFoot);
      else inFoot.appendChild(d);
    } else {
      d.className = 'mm-nocopy mm-nocopy--bare';
      document.body.appendChild(d);
    }
  }

  function guard() {
    document.addEventListener('contextmenu', function (e) {
      if (free(e.target)) return;
      if (e.target && e.target.closest && e.target.closest('audio,video')) return;
      e.preventDefault();
    }, true);
    document.addEventListener('dragstart', function (e) {
      if (free(e.target)) return;
      if (e.target && e.target.tagName === 'IMG') e.preventDefault();
    }, true);
    document.addEventListener('copy', function (e) {
      if (free(e.target)) return;
      e.preventDefault();
    }, true);
    document.addEventListener('cut', function (e) {
      if (free(e.target)) return;
      e.preventDefault();
    }, true);
    document.addEventListener('selectstart', function (e) {
      if (free(e.target)) return;
      if (e.target && e.target.closest && e.target.closest('audio,video')) return;
      e.preventDefault();
    }, true);
    Array.prototype.forEach.call(document.images, function (img) {
      img.setAttribute('draggable', 'false');
    });
  }


  /* Sharing stays open. Pages that carry mm-protect.js already define MMShare; the rest
     of the site calls it from the share control, so it has to exist everywhere. */
  if (!window.MMShare) {
    window.MMShare = function (url, title) {
      url = url || location.href;
      var b = document.querySelector('[data-mm-share]');
      function done(t) {
        if (!b) return;
        var o = b.getAttribute('data-mm-label') || b.textContent;
        b.setAttribute('data-mm-label', o);
        b.textContent = t;
        setTimeout(function () { b.textContent = o; }, 1800);
      }
      if (navigator.share) {
        return navigator.share({ title: title || document.title, url: url }).catch(function () {});
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(url).then(function () { done(AR ? 'تم نسخ الرابط ✓' : 'Lien copié ✓'); })
          .catch(function () { window.open(url, '_blank'); });
      }
      window.open('https://wa.me/?text=' + encodeURIComponent((title ? title + ' — ' : '') + url), '_blank');
    };
  }


  /* the app shows a full-screen sign-up gate to a visitor without an account: the footer
     mark would sit behind it, so the same discreet line goes inside the gate too */
  function gateBadge() {
    var gate = document.getElementById('mm-gate');
    if (!gate || gate.querySelector('.mm-nocopy')) return;
    var d = document.createElement('div');
    d.className = 'mm-nocopy mm-nocopy--gate';
    d.setAttribute('role', 'note');
    d.innerHTML = ICON + '<span>' + LINE + '</span>';
    gate.appendChild(d);
  }

  function start() { style(); badge(); guard(); gateBadge(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  // the footer is rebuilt by mm-footer.js after hydration: put the mark back
  window.addEventListener('load', function () {
    setTimeout(function () { badge(); gateBadge(); }, 700);
    setTimeout(function () { badge(); gateBadge(); }, 2200);
  });
})();
