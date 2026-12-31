'use strict';
const version='prostoria-static-h24';
const assets=['/offline.html','/img/prostoria.svg','/img/app-192.png','/img/app-512.png'];
self.addEventListener('install',event=>event.waitUntil(
 caches.open(version).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('prostoria-static-')&&key!==version)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin)return;
 if(req.mode==='navigate'){
  const fresh=['/','/index.html','/storefront','/storefront.html','/cities','/cities.html'].includes(u.pathname);
  event.respondWith(fetch(req,fresh?{cache:'no-cache'}:{}).catch(()=>caches.open(version).then(c=>c.match('/offline.html'))));
 }else if(!u.search&&(/^\/vendor\/(?:leaflet\.(?:js|css)|lucide\.js|fonts\/[A-Za-z0-9_-]+\.woff2)$/.test(u.pathname)||u.pathname==='/img/peak.jpg')){
  event.respondWith((async()=>{
   const cache=await caches.open(version);
   const hit=await cache.match(u.pathname);
   if(hit)return hit;
   const response=await fetch(u.pathname,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
   if(response.ok&&response.type==='basic'&&!/private|no-store/i.test(response.headers.get('Cache-Control')||'')){
    try{await cache.put(u.pathname,response.clone())}catch{}
   }
   return response
  })())
 }else if(!u.search&&assets.includes(u.pathname)){
  event.respondWith(caches.open(version).then(async c=>await c.match(u.pathname)||fetch(req)));
 }
});
