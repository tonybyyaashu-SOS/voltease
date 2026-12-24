const V="voltease-v4",STATIC=V+"-static",RT=V+"-rt";
const SHELL=["./","index.html","manifest.json","icon-192.png","icon-512.png","icon-maskable-512.png","hero.jpg","thumb.png","intro.jpg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(STATIC).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>!x.startsWith(V)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const CDN=["cdn.jsdelivr.net","unpkg.com","fonts.googleapis.com","fonts.gstatic.com"];
async function netFirst(req){
 const c=await caches.open(STATIC);
 try{const r=await Promise.race([fetch(req),new Promise((_,j)=>setTimeout(()=>j(new Error("slow")),3500))]);if(r&&r.ok)c.put(req,r.clone());return r}
 catch(e){return (await c.match(req))||(await c.match("index.html"))||Response.error()}
}
async function swr(req,name){
 const c=await caches.open(name),hit=await c.match(req);
 const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==="opaque"))c.put(req,r.clone());return r}).catch(()=>null);
 return hit||(await net)||Response.error();
}
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const u=new URL(r.url);
 if(u.origin===location.origin){
  if(r.mode==="navigate"||/\.(html|json)$/.test(u.pathname)||u.pathname.endsWith("/")){e.respondWith(netFirst(r));return}
  if(/\.(png|jpg|jpeg|webp|svg|ico|js|css)$/.test(u.pathname)){e.respondWith(swr(r,STATIC));return}
  return;
 }
 if(CDN.includes(u.hostname)){e.respondWith(swr(r,RT))}
});
