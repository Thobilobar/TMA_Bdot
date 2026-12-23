const CACHE='bouncing-dot-hexshift-v7';
const FILES=['./','./index.html','./game.css','./game.js','./adsgram.js','./manifest.webmanifest','./icon.svg','./hero-ring.svg','./arena-bg.webp','./hero-art.webp'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('bouncing-dot-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
  // A new worker precaches the complete release before it activates. Serve that
  // version instantly, even on a slow connection; browser SW update checks pick
  // up the next release in the background on navigation.
  event.respondWith((async()=>{
    const cached=await caches.match(request,{ignoreSearch:true})||(request.mode==='navigate'?await caches.match('./index.html'):null);
    if(cached)return cached;
    try{const response=await fetch(request);if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)));}return response;}
    catch(_){return Response.error();}
  })());
});
