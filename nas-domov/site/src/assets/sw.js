const cacheName='nas-domov-shell-v18';
const shell=['./','./index.html','./style.css','./core.js','./planning.js','./excel.js','./app.js','./config.js','./icon.svg','./icon-192.png','./icon-512.png','./house.webp','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('nas-domov-shell-') && key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET' || new URL(request.url).origin!==self.location.origin) return;
  if(request.mode==='navigate') {
    event.respondWith(fetch(request).catch(()=>caches.match('./index.html')));
    return;
  }
  if(!shell.some(path=>new URL(path,self.registration.scope).href===request.url)) return;
  event.respondWith(fetch(request).then(response=>{
    if(response.ok) {
      const copy=response.clone();
      event.waitUntil(caches.open(cacheName).then(cache=>cache.put(request,copy)));
    }
    return response;
  }).catch(()=>caches.match(request)));
});
