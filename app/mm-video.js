/* One video player for the whole site, and no way to download the file.

   Every video is served as HLS: the page carries no .mp4 link, only the playlist.
   Safari plays the playlist natively; every other browser gets hls.js, loaded from our
   own /vendor/hls.min.js the first time a page actually needs it.

   The download route is closed on the player itself as well: no download control,
   no picture-in-picture, no right click. Screen recording cannot be stopped by anyone,
   and this script does not pretend otherwise. */
(function () {
  var HLS_SRC = '/app/vendor/hls.min.js';
  var loading = null;

  function loadHls(cb) {
    if (window.Hls) return cb();
    if (loading) { loading.push(cb); return; }
    loading = [cb];
    var s = document.createElement('script');
    s.src = HLS_SRC;
    s.onload = function () { var q = loading; loading = null; q.forEach(function (f) { f(); }); };
    s.onerror = function () { loading = null; };
    document.head.appendChild(s);
  }

  function harden(v) {
    /* a shell that still asks for the old file by name is pointed at the playlist instead;
       the original file is kept so a clip without a playlist can still play */
    var s = v.getAttribute('src') || '';
    if (/\.mp4$/.test(s) && !v.getAttribute('data-hls')) {
      v.setAttribute('data-hls', s.replace(/\.mp4$/, '_hls/index.m3u8'));
      v.setAttribute('data-mp4', s);
      v.removeAttribute('src');
    }
    v.setAttribute('controlsList', 'nodownload noremoteplayback');
    v.setAttribute('disablePictureInPicture', '');
    v.setAttribute('disableRemotePlayback', '');
    v.removeAttribute('download');
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    v.setAttribute('draggable', 'false');
  }

  function attach(v, src) {
    if (v._hls) return;
    /* not every clip has a playlist: when the playlist is missing or refuses to load,
       the player falls back to the original file instead of showing a dead black box */
    var mp4 = v.getAttribute('data-mp4') || '';
    function fallback() {
      if (!mp4 || v._fb) return;
      v._fb = true;
      try { if (v._hls) { v._hls.destroy(); v._hls = null; } } catch (e) { }
      v.src = mp4;
    }
    if (!(window.Hls && window.Hls.isSupported())) {
      v.src = src;
      v.addEventListener('error', fallback, { once: true });
      return;
    }
    var h = new window.Hls({ maxBufferLength: 20, enableWorker: true });
    h.on(window.Hls.Events.ERROR, function (evt, data) { if (data && data.fatal) fallback(); });
    h.loadSource(src);
    h.attachMedia(v);
    v._hls = h;
    v.addEventListener('error', fallback, { once: true });
    /* a playlist that answers 4xx can be retried by the player for a long time without ever
       being called fatal: if nothing has loaded after a few seconds, take the original file */
    var guard = setTimeout(function () {
      if (!v._fb && v.readyState === 0 && v.currentTime === 0) fallback();
    }, 7000);
    function stopGuard() { clearTimeout(guard); }
    v.addEventListener('loadeddata', stopGuard, { once: true });
    v.addEventListener('playing', stopGuard, { once: true });
    if (mp4) v.addEventListener('error', stopGuard, { once: true });
  }

  function mount(v) {
    var src = v.getAttribute('data-hls');
    if (!src) return;
    if (v._hls) return;
    if (window.Hls) { attach(v, src); return; }
    loadHls(function () { attach(v, src); });
  }

  function run() {
    Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) {
      harden(v);
      if (v.getAttribute('data-hls')) mount(v);
    });
  }
  /* React shells rebuild their own video element after load: mount it when it appears */
  function watch() {
    if (!window.MutationObserver) return;
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes || [], function (n) {
          if (!n || n.nodeType !== 1) return;
          if (n.tagName === 'VIDEO') { harden(n); if (n.getAttribute('data-hls')) mount(n); }
          if (n.querySelectorAll) Array.prototype.forEach.call(n.querySelectorAll('video'), function (v) {
            harden(v); if (v.getAttribute('data-hls')) mount(v);
          });
        });
      });
    }).observe(document.body, {
      childList: true, subtree: true,
      attributes: true, attributeFilter: ['src']
    });
    /* a shell can also set the attribute on the element it already rendered: check again */
    var n = 0, t = setInterval(function () {
      run();
      if (++n > 8) clearInterval(t);
    }, 900);
  }
  function boot() { run(); watch(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
