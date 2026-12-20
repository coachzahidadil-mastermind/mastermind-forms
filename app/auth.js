/* One place that keeps a reader's session alive.
   A live token is used as is; an expired one is refreshed from mm_rt before any page
   decides that the visitor is a stranger. Signed-out visitors are told to sign in,
   never asked for the owner code. */
(function () {
  var SB = 'https://eerwbqkdhujuehwrbbbg.supabase.co';
  var KEY = 'sb_publishable_j4eacf86PVpf9CHcmPLXMg_LTQjW3fQ';
  function read() { try { return JSON.parse(localStorage.getItem('mm_user') || 'null'); } catch (e) { return null; } }
  function write(o) { try { o.v = 1; localStorage.setItem('mm_user', JSON.stringify(o)); } catch (e) { } }
  function live(s) { return !!(s && s.at && (!s.exp || Date.now() < s.exp - 60000)); }
  function current() { var s = read(); return live(s) ? s.at : ''; }
  var pending = null;
  function refresh() {
    if (pending) return pending;
    var s = read(), rt = (s && s.rt) || '';
    try { if (!rt) rt = localStorage.getItem('mm_rt') || ''; } catch (e) { }
    if (!rt) return Promise.resolve('');
    pending = fetch(SB + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: rt })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.access_token) return '';
      var cur = read() || {};
      write({
        at: j.access_token, rt: j.refresh_token || rt,
        exp: Date.now() + ((j.expires_in || 3600) * 1000),
        email: (j.user && j.user.email) || cur.email || '',
        name: cur.name || '', uid: (j.user && j.user.id) || cur.uid || ''
      });
      try { localStorage.setItem('mm_rt', j.refresh_token || rt); } catch (e) { }
      return j.access_token;
    }).catch(function () { return ''; }).then(function (t) { pending = null; return t; });
    return pending;
  }
  function token() { var t = current(); if (t) return Promise.resolve(t); return refresh(); }
  window.MMAuth = {
    current: current,
    refresh: refresh,
    token: token,
    signedIn: function () { return !!read(); },
    signInUrl: '/app/'
  };
})();
