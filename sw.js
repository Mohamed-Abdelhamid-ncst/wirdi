const version='wirdi-2.1',assets=['./','style.css','plus.css','data.js','library.js','app.js','plus.js','Hafs_20.woff2','am.ttf','t.ttf','b.ttf','seal.svg','view.svg','mark.svg','manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('wirdi-')&&k!=version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||!assets.some(a=>new URL(a,location.href).pathname==u.pathname))return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true})))})
