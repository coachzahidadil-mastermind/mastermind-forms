/* MASTERMIND ACADEMY — أسعار التقييمات المدفوعة: المكان الوحيد لتغيير الثمن.
   عدّل PRICE أو BUNDLE هنا فقط، ويسري على الصفحتين وعلى المتجر. */
window.MM = (function(){
  var SB = "https://eerwbqkdhujuehwrbbbg.supabase.co";
  var KEY = "sb_publishable_j4eacf86PVpf9CHcmPLXMg_LTQjW3fQ";
  var CUR = "درهم";
  var PRICE = 69;          // ثمن التقييم الواحد
  var BUNDLE = 119;        // ثمن التقييمين معا
  var NAMES = {purpose:"مقياس التوجيه في الحياة", personality:"بوصلة الشخصية"};
  var SLUGS = ["purpose","personality"];
  var ST = {awaiting_transfer:"في انتظار التحويل", proof_sent:"تم إرسال إثبات الدفع", under_review:"قيد التحقق", confirmed:"تم تأكيد الدفع", rejected:"مرفوض"};

  function api(p,o){
    o = o || {};
    o.headers = Object.assign({apikey:KEY}, o.headers || {});
    return fetch(SB+p, o);
  }
  function rpc(n,b){
    return api("/rest/v1/rpc/"+n,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b||{})})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); });
  }
  function upload(path, file){
    return api("/storage/v1/object/receipts/"+path,{method:"POST",headers:{"Content-Type":file.type},body:file})
      .then(function(r){ return r.ok; }).catch(function(){ return false; });
  }
  function status(o){
    if(!o || !o.no) return Promise.reject(0);
    return rpc("get_order_status",{p_order_no:o.no,p_token:o.tk}).then(function(a){ return a && a[0]; });
  }
  function get(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
  function set(k,v){ try{ v ? localStorage.setItem(k,JSON.stringify(v)) : localStorage.removeItem(k); }catch(e){} }
  function order(slug){ return get("mm_paid_order_"+slug); }
  function saveOrder(slug,o){ set("mm_paid_order_"+slug,o); }
  function bundleOrder(){ return get("mm_paid_bundle_order"); }
  function saveBundleOrder(o){ set("mm_paid_bundle_order",o); }
  function lock(slug,no){ set("mm_paid_unlocked_"+slug,{no:no,at:Date.now()}); }
  function lockBundle(no){ set("mm_paid_bundle_unlocked",{no:no,at:Date.now()}); }
  function locked(slug){ return !!(get("mm_paid_unlocked_"+slug) || get("mm_paid_bundle_unlocked")); }
  function price(){ return PRICE; }
  function bundlePrice(){ return BUNDLE; }
  function priceText(){ return PRICE+" "+CUR; }
  function bundleText(){ return BUNDLE+" "+CUR; }
  function bundleProgram(){ return NAMES.purpose+" + "+NAMES.personality+" — التقرير الكاملان"; }
  function program(slug){ return NAMES[slug]+" — التقرير الكامل"; }
  return {SB:SB, KEY:KEY, CUR:CUR, NAMES:NAMES, SLUGS:SLUGS,
    api:api, rpc:rpc, upload:upload, status:status,
    order:order, saveOrder:saveOrder, bundleOrder:bundleOrder, saveBundleOrder:saveBundleOrder,
    lock:lock, lockBundle:lockBundle, locked:locked,
    price:price, bundlePrice:bundlePrice, priceText:priceText, bundleText:bundleText,
    program:program, bundleProgram:bundleProgram, stLabel:function(s){ return ST[s] || "قيد المراجعة"; }};
})();
