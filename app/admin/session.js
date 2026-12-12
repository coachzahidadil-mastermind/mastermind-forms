/* One admin code for the Academy app and its private panels.
   The code is the password of a dedicated admin account on each database.
   Nothing secret lives in this file: the email below is public on purpose,
   the code is typed by the owner and never stored in the app.
   Session record: localStorage "mm_admin" = {v:1, a:{at,rt,exp}, b:{at,rt,exp}}
   a = the Academy app database, b = the coaching CRM database. */
(function (g) {
  var KEY = 'mm_admin', VER = 1;
  var CFG = {
    a: { url: 'https://eerwbqkdhujuehwrbbbg.supabase.co', key: 'sb_publishable_j4eacf86PVpf9CHcmPLXMg_LTQjW3fQ' },
    b: { url: 'https://eyvihtunrwxtmdhpjvua.supabase.co', key: 'sb_publishable_UwFRZEPxF6tkw3jsDoreqw_7sFf3hHp' },
    email: 'admin@mastermindacademyglobal.com'
  };
  function read() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return (o && o.v === VER) ? o : null; }
    catch (e) { return null; }
  }
  function write(o) { try { o.v = VER; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function rec(w) { var o = read(); return (o && o[w] && o[w].at) ? o[w] : null; }
  function keep(w, j) {
    var o = read() || {};
    o[w] = { at: j.access_token, rt: j.refresh_token || (o[w] && o[w].rt) || null,
             exp: Date.now() + ((j.expires_in || 3600) * 1000) };
    write(o);
  }
  function post(url, key, body) {
    return fetch(url, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok) throw new Error((j && (j.error_description || j.msg || j.message)) || ('HTTP ' + r.status));
          return j;
        });
      });
  }
  /* one code, both databases */
  function login(code) {
    return Promise.all(['a', 'b'].map(function (w) {
      return post(CFG[w].url + '/auth/v1/token?grant_type=password', CFG[w].key, { email: CFG.email, password: code })
        .then(function (j) { keep(w, j); return w; });
    }));
  }
  /* a valid access token, refreshed (and rotated) when it is near expiry */
  function token(w) {
    var r = rec(w);
    if (!r) return Promise.reject(new Error('no session'));
    if (r.exp && Date.now() < r.exp - 120000) return Promise.resolve(r.at);
    if (!r.rt) return Promise.reject(new Error('expired'));
    return post(CFG[w].url + '/auth/v1/token?grant_type=refresh_token', CFG[w].key, { refresh_token: r.rt })
      .then(function (j) { keep(w, j); return j.access_token; });
  }
  function get(w) { var r = rec(w); return r ? { at: r.at, rt: r.rt, exp: r.exp } : null; }
  function has(w) { return !!rec(w); }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  g.MMSession = { cfg: CFG, has: has, get: get, token: token, login: login, clear: clear };
})(window);
