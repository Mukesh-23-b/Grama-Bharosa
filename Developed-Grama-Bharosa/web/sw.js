const files=['/','/style.css','/app.js','/art.webp'],current='grama3'
self.oninstall=e=>e.waitUntil(caches.open(current).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{if(e.request.method==='GET'&&files.includes(new URL(e.request.url).pathname))e.respondWith(caches.open(current).then(async c=>(await c.match(e.request))||fetch(e.request)))}
