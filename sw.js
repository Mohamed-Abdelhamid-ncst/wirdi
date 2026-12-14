const version='wirdi-4.0',assets=['preferences.js','preferences.css','./','catalog.js','listen.js','listen.css','style.css','plus.css','data.js','library.js','app.js','plus.js','Hafs_20.woff2','am.ttf','t.ttf','b.ttf','seal.svg','view.svg','mark.svg','manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^wirdi-\d/.test(k)&&k!=version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||!assets.some(a=>new URL(a,location.href).pathname==u.pathname))return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true})))})

