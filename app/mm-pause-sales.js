/* إيقاف البيع مؤقتاً فالتطبيق — واجهة فقط. كيتحيد كل زر شراء/سلة وكيبان سطر واحد.
   البيع كيتفتح 1 يناير: الكارطة كتقول التاريخ، ماشي «موقوف مؤقتاً».
   نهار 1 يناير كيتبدل غير SALES_OPEN فـtools/gen-store.py (السيت) وكيتحيد هاد الملف من التطبيق. */
(function () {
  var AR = !/^\/fr\//.test(location.pathname);
  var NOTE = AR ? 'الشراء من 1 يناير' : 'En vente à partir du 1er janvier';
  var BUY = /(أضف إلى السلة|أضف للسلة|اشترِ|اشتري|اشتر|شري|شراء|سلة|Acheter|Ajouter au panier|Commander|Panier)/i;
  var busy = false;

  function style() {
    if (document.getElementById('mm-pause-style-app')) return;
    var s = document.createElement('style');
    s.id = 'mm-pause-style-app';
    s.textContent = '[data-add],.mm-add,.ppx-add,[data-mm-cart],[data-mm-cart-count],[data-mm-cart-link]{display:none !important}' +
      '.mm-pause{display:block;font-family:"El Messiri","Cairo",sans-serif;font-size:14px;color:#8a6a1f;' +
      'background:#fbf3dd;border:1px solid #e2cd96;border-radius:999px;padding:7px 12px;margin:10px 0 0;text-align:center}';
    document.head.appendChild(s);
  }

  /* إلا كان المنتج كيقول أصلاً «غير متوفر الآن» ما كنزيدوش سطر الشراء */
  function soonish(el) {
    return /غير متوفر|Indisponible/i.test(el.innerText || '');
  }

  function mark(card) {
    if (!card || card.querySelector(':scope > .mm-pause')) return;
    if (soonish(card)) return;
    var p = document.createElement('div');
    p.className = 'mm-pause';
    p.textContent = NOTE;
    card.appendChild(p);
  }

  function run() {
    if (busy) return;
    busy = true;
    try {
      style();
      document.querySelectorAll('a,button,[role="button"]').forEach(function (el) {
        var t = (el.innerText || el.value || '').trim();
        if (!t || t.length > 40) return;
        if (BUY.test(t)) {
          el.style.display = 'none';
          el.setAttribute('aria-hidden', 'true');
          var card = el.closest('.bkh,article,.card,.catc,.pcard') || el.parentElement;
          mark(card);
        }
      });
      document.querySelectorAll('.bkh,article.catc').forEach(mark);
    } finally {
      busy = false;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  setTimeout(run, 700);
  setTimeout(run, 1800);
  new MutationObserver(function () { if (!busy) run(); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
