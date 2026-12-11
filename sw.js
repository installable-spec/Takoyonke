const CACHE="takoyonke-v19";
const CORE=["./","./index.html","./config.js","./cloud.js","https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.min.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-maskable-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin&&u.hostname!=="cdn.jsdelivr.net")return; // never cache Supabase data
  // network first, but on a slow signal show the saved copy after 1.5s so reloading stays quick
  const net=fetch(e.request).then(r=>{
    if(r&&(r.status===200||r.type==="opaque")){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}
    return r;
  });
  const saved=()=>caches.match(e.request);
  e.respondWith(Promise.race([net,new Promise(res=>setTimeout(res,1500)).then(()=>saved().then(r=>r||net))])
    .catch(()=>saved().then(r=>r||caches.match("./index.html"))));
  e.waitUntil(net.catch(()=>{}));
});
