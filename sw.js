const CACHE="street-evolution-v7";
const FILES=["./","./index.html","./style.css","./main.js","./game.js","./world.js","./traffic.js","./driving.js","./vehicle3d.js","./manifest.webmanifest","./icons/icon.svg","./icons/icon-192.svg","./icons/icon-512.svg"];

self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));
});

self.addEventListener("activate",event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);
  const communityAsset=url.origin==="https://models.vinish.dev" && url.pathname.endsWith(".glb");
  const threeRuntime=url.origin==="https://cdn.jsdelivr.net" && url.pathname.startsWith("/npm/three@0.180.0/");
  if(url.origin!==location.origin&&!communityAsset&&!threeRuntime)return;
  event.respondWith(
    fetch(event.request).then(response=>{
      if(response.ok){
        const copy=response.clone();
        caches.open(CACHE).then(cache=>cache.put(event.request,copy));
      }
      return response;
    }).catch(()=>caches.match(event.request).then(cached=>cached||((communityAsset||threeRuntime)?Promise.reject(new Error("3D asset not cached for offline use")):caches.match("./index.html"))))
  );
});
