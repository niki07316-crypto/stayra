'use strict';
const version='prostoria-static-1';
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
  event.respondWith(fetch(req).catch(()=>caches.open(version).then(c=>c.match('/offline.html'))));
 }else if(!u.search&&assets.includes(u.pathname)){
  event.respondWith(caches.open(version).then(async c=>await c.match(u.pathname)||fetch(req)));
 }
});
