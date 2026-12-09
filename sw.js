// Static approved artwork only. No cached storefront, private data, or inventory.
const CACHE='solelab-platinum-v3';
const FILES=['featured-boot.jpg','icon.svg','solelab-logo.svg','footwear-silhouette.svg'];
const scope=new URL(self.registration.scope);
const assets=new Set(FILES.map(file=>new URL(file,scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...assets]))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('solelab-platinum-')&&key!==CACHE).map(key=>caches.delete(key))))));
const offline=()=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SOLELAB — Reconnect</title><main><h1>You are offline</h1><p>Reconnect and reload this page to view the current SOLELAB preview. No stock, orders or payment availability can be confirmed offline.</p></main></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==scope.origin||!url.href.startsWith(scope.href))return;
 if(req.mode==='navigate'){event.respondWith(fetch(req,{cache:'no-store'}).catch(offline));return;}
 if(assets.has(url.href)){event.respondWith(caches.open(CACHE).then(cache=>cache.match(req)).catch(()=>null).then(hit=>hit||fetch(req)));return;}
 // APIs, document shells and all other resources must never use the old cached storefront.
 event.respondWith(fetch(req,{cache:'no-store'}));
});
