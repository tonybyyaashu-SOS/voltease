const PREFIX="voltease-",V=PREFIX+"v8",STATIC=V+"-static",RT=V+"-rt";
const SHELL=["./","offline.html","manifest.json","icon-192.png","icon-512.png","icon-maskable-512.png","hero.jpg","thumb.png","intro.jpg"];
const CDN=["cdn.jsdelivr.net","unpkg.com","fonts.googleapis.com","fonts.gstatic.com"];
/* never stored: admin, diagnostics, APK info */
const LIB="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
const PRIVATE=/\/(admin\.html|check\.html|apk\.json)$/;

self.addEventListener("install",e=>{e.waitUntil(caches.open(STATIC)
 .then(c=>Promise.allSettled(SHELL.map(u=>c.add(new Request(u,{cache:"reload"})))))
 .then(()=>caches.open(RT)).then(c=>c.add(LIB).catch(()=>{}))
 .then(()=>self.skipWaiting()))});

/* delete only VoltEase caches: github.io shares one origin across repos */
self.addEventListener("activate",e=>{e.waitUntil(caches.keys()
 .then(k=>Promise.all(k.filter(x=>x.startsWith(PREFIX)&&x!==STATIC&&x!==RT).map(x=>caches.delete(x))))
 .then(()=>self.clients.claim()))});

async function page(e){
 const req=e.request,u=new URL(req.url),c=await caches.open(STATIC);
 /* cache key drops the query, so login codes are never stored */
 let path=u.pathname;if(path.endsWith("/index.html"))path=path.slice(0,-10);
 const key=u.origin+path;
 const net=fetch(req.url,{cache:"no-cache",credentials:"same-origin"}).then(async r=>{if(r.ok&&!r.redirected)await c.put(key,r.clone());return r});
 e.waitUntil(net.catch(()=>{}));
 const slow=new Promise(res=>setTimeout(res,12000));
 try{const r=await Promise.race([net,slow]);if(r)return r;return (await c.match(key))||await net}
 catch(x){return (await c.match(key))||(await c.match("offline.html"))||Response.error()}
}
async function swr(e,name){
 const req=e.request,c=await caches.open(name),hit=await c.match(req);
 const net=fetch(req).then(async r=>{if(r.ok||r.type==="opaque")await c.put(req,r.clone());return r});
 e.waitUntil(net.catch(()=>{}));
 return hit||net.catch(()=>Response.error());
}
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const u=new URL(r.url);
 if(u.origin===location.origin){
  if(!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  if(PRIVATE.test(u.pathname))return;
  if(r.mode==="navigate"){e.respondWith(page(e));return}
  if(/\.(png|jpg|jpeg|webp|svg|ico|js|css|json)$/.test(u.pathname)&&!u.search)e.respondWith(swr(e,STATIC));
  return;
 }
 /* Supabase is not listed, so auth and booking data are never cached */
 if(CDN.includes(u.hostname))e.respondWith(swr(e,RT));
});

self.addEventListener("push",e=>{
 let d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.registration.showNotification(d.title||"VoltEase",{body:d.body||"",icon:"icon-192.png",badge:"badge.png",data:{url:d.url||"./"}}));
});
self.addEventListener("notificationclick",e=>{
 e.notification.close();
 const url=new URL(e.notification.data.url,self.registration.scope).href;
 e.waitUntil(url.startsWith(self.registration.scope)?self.clients.openWindow(url):Promise.resolve());
});
