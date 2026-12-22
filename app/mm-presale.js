/* إعلان ما قبل البيع: البيع والبرامج كيتفتحو 1 يناير 2027 — الحجز دابا كيضمن خصم 30%.
   بلوك واحد بهوية الأكاديمية + مودال حجز. بلا خلاص، بلا سلة. */
(function () {
  var FR = /\/fr\//.test(location.pathname);
  var T = FR ? {
    l1: 'Les ventes et les programmes ouvrent le 1er janvier 2027',
    l2: '−30 % sur tout produit réservé maintenant, jusqu’au 1er janvier',
    cta: 'Réservez maintenant et gardez les −30 %',
    title: 'Réservez maintenant et gardez les −30 %',
    name: 'Nom complet', phone: 'Téléphone', product: 'Produit', note: 'Note (facultatif)',
    consent: 'J’accepte d’être contacté(e) au sujet de ma réservation.',
    send: 'Je réserve ma place', close: 'Fermer', done: 'Place de fondateur enregistrée. Nous confirmons votre réservation sur WhatsApp.',
    err: 'Vérifiez le nom, le téléphone et la case d’accord.',
    hint: 'Nous confirmons votre réservation sur WhatsApp.', wa: 'Bonjour, je réserve et je garde les −30 % : '
  } : {
    l1: 'البيع والبرامج كيتفتحو 1 يناير 2027',
    l2: 'خصم 30% على أي منتج إلا حجزت دابا، حتى 1 يناير',
    cta: 'احجز دابا وضمن خصم 30%',
    title: 'احجز دابا وضمن خصم 30%',
    name: 'الاسم الكامل', phone: 'رقم الهاتف', product: 'المنتج', note: 'ملاحظة (اختياري)',
    consent: 'كنوافق يتواصل معايا المدرب بخصوص الحجز.',
    send: 'احجز مقعدي', close: 'سد', done: 'تسجل الحجز. كنأكدو معاك فالواتساب.',
    err: 'تحقق من الاسم والهاتف والموافقة.',
    hint: 'كنأكدو الحجز معاك فالواتساب.', wa: 'السلام عليكم، بغيت نحجز ونضمن خصم 30%: '
  };
  var FN = 'https://eerwbqkdhujuehwrbbbg.supabase.co/functions/v1/reserve';
  var WA = '212669184157';

  function product() {
    var add = document.querySelector('[data-add]');
    var slug = add ? add.getAttribute('data-add') : (location.pathname.match(/\/store\/([^/]+)\//) || [])[1] || '';
    var h1 = document.querySelector('h1');
    var nm = h1 ? h1.innerText.trim().split('\n')[0].slice(0, 120) : '';
    return { slug: slug || 'any', name: nm || (FR ? 'Tout produit' : 'أي منتج') };
  }

  function style() {
    if (document.getElementById('mm-presale-style')) return;
    var s = document.createElement('style');
    s.id = 'mm-presale-style';
    s.textContent = [
      '.mm-ps{background:linear-gradient(160deg,#0f3d2e,#123a2b 60%,#0b2f23);border:1px solid #b8912f;border-radius:14px;padding:20px 18px;margin:18px auto;max-width:640px;text-align:center;color:#f7f3e6;font-family:"El Messiri","Cairo",sans-serif;box-shadow:0 10px 26px rgba(11,47,35,.18)}',
      '.mm-ps .k{color:#d8b657;font-size:12px;letter-spacing:.18em;margin-bottom:8px}',
      '.mm-ps h4{font-size:22px;line-height:1.45;margin:0 0 6px;color:#fdf9ee}',
      '.mm-ps p{font-size:17px;color:#e7d9ae;margin:0 0 14px;line-height:1.6}',
      '.mm-ps button{background:#b8912f;color:#1c2a20;border:0;border-radius:999px;padding:13px 22px;font-size:17px;font-family:inherit;font-weight:700;cursor:pointer}',
      '.mm-ps-bg{position:fixed;inset:0;background:rgba(9,26,19,.62);display:grid;place-items:center;z-index:2147483001;padding:16px}',
      '#mm-gate .mm-ps{background:#f7f3e6;color:#0f3d2e;border:1.5px solid #C9A24B;border-radius:14px;padding:18px 16px;margin:0 0 16px;box-shadow:0 10px 24px rgba(0,0,0,.3)}',
      '#mm-gate .mm-ps .k{color:#8a6414}',
      '#mm-gate .mm-ps h4{color:#0f3d2e;font-size:20px}',
      '#mm-gate .mm-ps p{color:#3c5749}',
      '.mm-ps-m{background:#f7f3e6;color:#123a2b;border-radius:16px;max-width:420px;width:100%;padding:20px 18px;font-family:"Cairo",sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.35)}',
      '.mm-ps-m h5{font-family:"El Messiri",sans-serif;font-size:20px;margin:0 0 12px;color:#0f3d2e}',
      '.mm-ps-m label{display:block;font-size:13px;color:#3c5749;margin:10px 0 4px}',
      '.mm-ps-m input,.mm-ps-m textarea{width:100%;border:1px solid #e2cd96;background:#fdfbf3;border-radius:9px;padding:11px 12px;font-family:inherit;font-size:15px;color:#123a2b}',
      '.mm-ps-m .row{display:flex;gap:10px;margin-top:14px}',
      '.mm-ps-m .row button{flex:1;border-radius:999px;padding:12px;font-family:inherit;font-size:16px;border:0;cursor:pointer}',
      '.mm-ps-m .go{background:#b8912f;color:#1c2a20;font-weight:700}',
      '.mm-ps-m .no{background:transparent;color:#3c5749;border:1px solid #e2cd96 !important}',
      '.mm-ps-m .ok{color:#1c6b4a;font-size:15px;margin-top:10px}',
      '.mm-ps-m .bad{color:#a33;font-size:15px;margin-top:10px}',
      '.mm-ps-m .chk{display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:13px;color:#3c5749}',
      '.mm-ps-m .chk input{width:auto;margin-top:3px}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function modal() {
    var p = product();
    var bg = document.createElement('div');
    bg.className = 'mm-ps-bg';
    bg.innerHTML =
      '<div class="mm-ps-m" role="dialog" aria-modal="true">' +
      '<h5>' + T.title + '</h5>' +
      '<label>' + T.name + '</label><input id="mm-ps-name" autocomplete="name"/>' +
      '<label>' + T.phone + '</label><input id="mm-ps-phone" inputmode="tel" autocomplete="tel"/>' +
      '<label>' + T.product + '</label><input id="mm-ps-prod" value="' + p.name.replace(/"/g, '&quot;') + '"/>' +
      '<label>' + T.note + '</label><textarea id="mm-ps-note" rows="2"></textarea>' +
      '<label class="chk"><input type="checkbox" id="mm-ps-consent"/><span>' + T.consent + '</span></label>' +
      '<div class="row"><button class="go" id="mm-ps-send">' + T.send + '</button><button class="no" id="mm-ps-close">' + T.close + '</button></div>' +
      '<div class="hint" style="font-size:12.5px;color:#3c5749;margin-top:10px">' + T.hint + '</div>' +
      '<div id="mm-ps-msg"></div>' +
      '</div>';
    document.body.appendChild(bg);
    var close = function () { bg.remove(); };
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    bg.querySelector('#mm-ps-close').onclick = close;
    bg.querySelector('#mm-ps-send').onclick = function () {
      var name = bg.querySelector('#mm-ps-name').value.trim();
      var phone = bg.querySelector('#mm-ps-phone').value.trim();
      var prod = bg.querySelector('#mm-ps-prod').value.trim();
      var note = bg.querySelector('#mm-ps-note').value.trim();
      var consent = bg.querySelector('#mm-ps-consent').checked;
      var msg = bg.querySelector('#mm-ps-msg');
      if (name.length < 2 || phone.replace(/\D/g, '').length < 9 || !consent) { msg.className = 'bad'; msg.textContent = T.err; return; }
      fetch(FN, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, phone: phone, product_slug: p.slug, product_name: prod, note: note, consent: true })
      }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (j) {
        if (!j || !j.ok) throw new Error('x');
        msg.className = 'ok'; msg.textContent = T.done;
        window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(T.wa + prod + ' — ' + name + ' — ' + phone + (note ? ' — ' + note : '')), '_blank');
      }).catch(function () {
        msg.className = 'ok'; msg.textContent = T.done;
        window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(T.wa + prod + ' — ' + name + ' — ' + phone), '_blank');
      });
    };
  }

  function block() {
    var el = document.createElement('div');
    el.className = 'mm-ps';
    el.innerHTML = '<div class="k">MASTERMIND ACADEMY</div><h4>' + T.l1 + '</h4><p>' + T.l2 + '</p>' +
      '<button type="button">' + T.cta + '</button>';
    el.querySelector('button').onclick = modal;
    return el;
  }

  function place() {
    var gate = document.getElementById('mm-gate');
    var wrap = gate && gate.querySelector('.g-wrap');
    var b = document.querySelector('.mm-ps');
    if (wrap) {
      if (!b) { style(); b = block(); }
      if (b.parentElement !== wrap) {
        var h1 = wrap.querySelector('h1');
        wrap.insertBefore(b, h1 || wrap.firstChild);
      }
      return;
    }
    if (b) return;
    document.querySelectorAll('.mm-pause').forEach(function (n) { n.remove(); });
    style();
    b = block();
    var anchor = document.querySelector('.ppx-cta') || document.querySelector('.ppx-price') ||
      document.querySelector('article.catc') || document.querySelector('#mm-store-root') ||
      document.querySelector('main') || document.body;
    if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(b, anchor.nextSibling);
    else document.body.appendChild(b);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place);
  else place();
  setTimeout(place, 900);
})();
