/* MASTERMIND ACADEMY — content protection.
   Casual copying off, downloads and printing blocked, sharing left open.
   It cannot stop a screenshot or a phone photo, and it does not pretend to. */
(function () {
  var d = document;
  if (d.getElementById('mm-protect-style')) return;
  var st = d.createElement('style');
  st.id = 'mm-protect-style';
  st.textContent =
    'html.mm-protect,html.mm-protect body{-webkit-user-select:none;-moz-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html.mm-protect img,html.mm-protect svg{-webkit-user-drag:none;user-drag:none}' +
    'html.mm-protect ::selection{background:transparent}' +
    /* a faint tiled stamp over content: the academy mark and the buyer reference */
    'html.mm-protect body::after{content:"";position:fixed;inset:0;z-index:2147483000;pointer-events:none;' +
    'background-image:var(--mm-wm,none);background-repeat:repeat;background-size:320px 200px;opacity:.055}' +
    '@media print{html.mm-protect body>*{display:none!important}' +
    'html.mm-protect body::before{content:"هذه النسخة محمية. الطباعة والحفظ ممنوعان.";display:block;padding:40px;font:20px/1.6 sans-serif;color:#0F3D2E;text-align:center}' +
    'html.mm-protect body::after{display:none}}';
  d.head.appendChild(st);
  d.documentElement.classList.add('mm-protect');

  d.addEventListener('contextmenu', function (e) {
    if (e.target && e.target.closest && e.target.closest('.mm-allow')) return;
    e.preventDefault();
  }, true);
  d.addEventListener('dragstart', function (e) { e.preventDefault(); }, true);
  d.addEventListener('selectstart', function (e) {
    if (e.target && e.target.closest && e.target.closest('.mm-allow')) return;
    e.preventDefault();
  }, true);
  d.addEventListener('copy', function (e) { e.preventDefault(); });
  d.addEventListener('cut', function (e) { e.preventDefault(); });
  d.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === 'p' || k === 's' || k === 'c' || k === 'u' || k === 'a')) {
      if (e.target && e.target.closest && e.target.closest('.mm-allow')) return;
      e.preventDefault();
    }
  }, true);
  /* sharing stays open: a share link is not the content itself */
  window.MMShare = function (url, title) {
    url = url || location.href;
    if (navigator.share) return navigator.share({ title: title || document.title, url: url }).catch(function () {});
    if (navigator.clipboard) return navigator.clipboard.writeText(url).then(function () {
      var b = document.querySelector('[data-mm-share]');
      if (b) { var o = b.textContent; b.textContent = 'تم نسخ الرابط ✓'; setTimeout(function () { b.textContent = o; }, 1800); }
    });
  };
})();
