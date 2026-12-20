/* Founder block: his photo and his own words, restored from the first version of the site. */
(function(){
  if (document.getElementById('mm-founder')) return;
  var FR = (document.documentElement.lang||'ar').indexOf('fr')===0;
  var T = FR ? {
    kick:'LE COACH',
    name:'Zahid Adil',
    role:'Fondateur de MASTERMIND ACADEMY et auteur de la méthode MASTERMIND',
    line:'De l idee a la conscience, de la conscience au changement.',
    body:'Coach et fondateur de Mastermind Academy au Maroc : il accompagne les personnes dans la comprehension de leur propre esprit avant de changer leur vie.',
    cta:'Prendre rendez-vous', about:'En savoir plus'
  } : {
    kick:'المدرب',
    name:'زهيد عادل',
    role:'مؤسس MASTERMIND ACADEMY وصاحب منهجية MASTERMIND',
    line:'من الفكرة إلى الوعي، ومن الوعي إلى التغيير.',
    body:'كوتش ومؤسس أكاديمية ماستر مايند (Mastermind Academy) بالمغرب، يرافق الأشخاص في فهم عقولهم قبل تغيير حياتهم.',
    cta:'احجز جلسة', about:'عن المدرب'
  };
  var CSS=''
  +'.mm-founder{background:radial-gradient(120% 120% at 82% 0%,#17553F,#0F3D2E 58%,#0A2A1F);color:#F5EFE2;padding:34px 18px 38px;margin:0}'
  +'.mm-founder .in{max-width:1080px;margin:0 auto;display:grid;grid-template-columns:1fr;gap:22px;align-items:center}'
  +'@media(min-width:820px){.mm-founder .in{grid-template-columns:300px 1fr;gap:44px}.mm-founder[dir="rtl"] .in{grid-template-columns:1fr 300px}.mm-founder .ph{max-width:300px}}'
  +'.mm-founder .ph{position:relative;width:100%;max-width:246px;margin:0 auto;border-radius:20px;overflow:hidden;border:2px solid #C6A04A;box-shadow:0 18px 44px rgba(0,0,0,.42),inset 0 0 0 1px rgba(198,160,74,.35)}'
  +'.mm-founder .ph img{display:block;width:100%;height:auto}'
  +'.mm-founder .kick{color:#C6A04A;font-weight:800;font-size:12px;letter-spacing:.2em;margin:0 0 8px}'
  +'.mm-founder h2{font-size:clamp(24px,4.6vw,34px);line-height:1.3;font-weight:800;margin:0 0 6px;color:#F7F1E1}'
  +'.mm-founder .role{color:#E7D6A6;font-weight:700;font-size:15px;margin:0 0 14px}'
  +'.mm-founder .line{font-size:clamp(18px,3.2vw,24px);font-weight:800;line-height:1.6;margin:0 0 12px;color:#fff}'
  +'.mm-founder .body{font-size:15.5px;line-height:1.85;color:rgba(245,239,226,.86);margin:0 0 18px;max-width:52ch}'
  +'.mm-founder .acts{display:flex;flex-wrap:wrap;gap:10px}'
  +'.mm-founder a.b1,.mm-founder a.b2{display:inline-block;border-radius:999px;padding:13px 22px;font-weight:800;font-size:15px;text-decoration:none;line-height:1}'
  +'.mm-founder a.b1{background:linear-gradient(180deg,#E4C777,#C6A04A);color:#10281F}'
  +'.mm-founder a.b2{border:1px solid rgba(198,160,74,.7);color:#F5EFE2}';
  function build(){
    if(document.getElementById('mm-founder'))return;
    var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
    var sec=document.createElement('section');sec.className='mm-founder';sec.id='mm-founder';
    sec.setAttribute('dir',FR?'ltr':'rtl');
    sec.innerHTML='<div class="in">'
      +'<div class="ph"><img src="/zahid-adil-480.jpg" srcset="/zahid-adil-480.jpg 480w, /zahid-adil.jpg 640w" sizes="(max-width:820px) 78vw, 330px" width="640" height="717" alt="'+T.name+'" loading="lazy" decoding="async"></div>'
      +'<div class="tx"><p class="kick">'+T.kick+'</p><h2>'+T.name+'</h2><p class="role">'+T.role+'</p>'
      +'<p class="line">'+T.line+'</p><p class="body">'+T.body+'</p>'
      +'<div class="acts"><a class="b1" href="/'+(FR?'fr':'ar')+'/book/">'+T.cta+'</a><a class="b2" href="/'+(FR?'fr':'ar')+'/about/">'+T.about+'</a></div></div></div>';
    var a=anchor();
    if(a&&a.after==='inside'){a.node.insertBefore(sec,a.node.firstChild);return}
    if(a&&a.after){a.node.parentNode.insertBefore(sec,a.node.nextSibling);return}
    if(a){a.node.parentNode.insertBefore(sec,a.node);return}
    document.body.insertBefore(sec,document.body.firstChild);
  }
  function anchor(){
    var home=document.getElementById('v-home');
    if(home)return {node:home,after:'inside'};
    var hero=document.querySelector('section.hero, .hero');
    if(hero)return {node:hero,after:true};
    var m=document.querySelector('main');
    if(m)return {node:m,after:false};
    return null;
  }
  function place(){
    if(document.getElementById('mm-founder'))return;
    var a=anchor();if(!a)return;
    var sec=document.getElementById('mm-founder');
    if(!sec){build();return}
    if(a.after==='inside')a.node.insertBefore(sec,a.node.firstChild);
    else if(a.after)a.node.parentNode.insertBefore(sec,a.node.nextSibling);
    else a.node.parentNode.insertBefore(sec,a.node);
  }
  function start(){
    build();
    var n=0,t=setInterval(function(){n++;place();if(n>16)clearInterval(t)},450);
    setTimeout(function(){clearInterval(t)},8000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
  else start();
  setTimeout(start,1400);setTimeout(start,3200);
})();
