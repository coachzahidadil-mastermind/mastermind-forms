/* معاينة بطاقات التقييمات المدفوعة في المتجر — لا تظهر إلا مع ?preview=paid
   الأسعار تُقرأ من assess/paid.js (المكان الوحيد لتغييرها). */
(function(){
  if(!/[?&]preview=paid\b/.test(location.search)) return;
  function boot(){
    var MM = window.MM;
    if(!MM) return;
    var hs = document.querySelectorAll('h2.bkh'), grid = null;
    for(var i=0;i<hs.length;i++){ if(hs[i].textContent.trim()==='التقييمات'){ grid = hs[i].nextElementSibling; break; } }
    if(!grid) return;
    function tile(img, alt, title, meta, blurb, price, href){
      return '<div class="bk"><img src="covers/'+img+'" alt="'+alt+'" loading="lazy"><div class="bkb">'
        + '<h3>'+title+'</h3><span class="bkl">سلسلة مقاييس ماسترمايند</span>'
        + '<p class="bkm">'+meta+'</p><p class="bkt">'+blurb+'</p>'
        + '<div class="bkp">'+price+'</div><a class="btn" href="'+href+'">ابدأ الآن</a></div></div>';
    }
    var html = tile('assess-personality.jpg','بوصلة الشخصية — التقييم التفاعلي','بوصلة الشخصية — التقييم التفاعلي',
        '24 عبارة تفاعلية · 4 محاور · 16 نمطا · التقرير الكامل بعد الدفع',
        'أربعة محاور تقرأ بها ميلك، وستة عشر نمطا، وتقرير يشرح كيف تعمل وما يستنزفك.',
        MM.priceText(), 'assess/personality/')
      + tile('assess-purpose.jpg','مقياس التوجيه في الحياة — التقييم التفاعلي','مقياس التوجيه في الحياة — التقييم التفاعلي',
        '24 عبارة تفاعلية · 6 أبعاد · التقرير الكامل بعد الدفع',
        'قيمك ومعناك وأولوياتك وأثرك: تقرير يعيد ترتيب بوصلتك الداخلية.',
        MM.priceText(), 'assess/purpose/')
      + tile('assess-bundle.jpg','التقريران معا — بوصلة الشخصية والتوجيه في الحياة','التقريران معا — حزمة التقييمين',
        'تقريران كاملان · بوصلة الشخصية + التوجيه في الحياة',
        'من يشتري الاثنين معا يوفّر: تقريران كاملان بثمن واحد.',
        MM.bundleText(), 'assess/personality/?pick=bundle');
    grid.insertAdjacentHTML('afterbegin', html);
  }
  if(window.MM){ boot(); }
  else { var s=document.createElement('script'); s.src='assess/paid.js'; s.onload=boot; document.head.appendChild(s); }
})();
