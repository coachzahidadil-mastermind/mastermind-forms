const C="mastermind-v110";
const A=["./","index.html","ecosystem.html","mm-sectors.css","logo.png","logo-dark.png","logo-ivory.png","manifest.webmanifest","join/index.html","member/index.html","library/index.html","course/index.html","course/certificate.html","account/index.html","course/index.html","assess/index.html","assess/all/index.html","covers/assess-01.jpg","crystal/index.html","covers/crystal-01.jpg","icons/icon-192.png","icons/icon-512.png","intro.js","install.js","member-flow.js","intro.mp3","store.js","covers/driver-card.webp","data/products.json","seal.png?v=2","fonts/kufam-arabic.woff2","fonts/kufam-latin.woff2"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  const nav=e.request.mode==="navigate";
  const req=nav?new Request(e.request,{cache:"reload"}):e.request;
  e.respondWith(fetch(req).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match("index.html"))));
});
