const cacheName='elazarg-setlist-v30'
const assets=["./","privacy.html", "180.png", "192.png", "512.png", "skin.css","stage.css","player.js","metadata.js","instruments.js","library.js","rehearsal.js","takes.js","app.js","guest.js","mobile.js","perform.js","edit.js","plans.js","band.js","session.js","connected.html","pace.js","drive.js", "app.webmanifest", "eng.traineddata.gz", "fflate.js", "format.js", "fingers.js", "heb.traineddata.gz", "import.js", "index.html", "layout.css", "pdf.min.js", "pdf.worker.min.js", "shapes.js", "tesseract-core-lstm.wasm.js", "tesseract.min.js", "worker.min.js", "chords-license.txt", "fflate-license.txt", "ocr-license.txt", "pdf-license.txt"]
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('elazarg-setlist-')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(cacheName).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
})
