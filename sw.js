/* Keeps a copy of everything so the app opens and works with no internet.
   Pages and code: newest first, saved copy if offline. Sounds, fonts and icons: saved copy first. */
const NAME='arthbhed-1';
const pages=['./','index.html','demo.html','style.css','demo.css','install.css','core.js','app.js','demo.js','fx.js','ear.js','install.js','results.json','manifest.webmanifest'];
const media=['fonts/anek-devanagari.woff2','fonts/instrument-sans.woff2','icons/icon-192.png','icons/icon-512.png','icons/apple-180.png',
 ...'a-say a-q a-1 a-2 a-ans a-r1 a-r2 a-o1 a-o2 b-say b-q b-1 b-2 b-ans b-r1 b-r2 b-o1 b-o2 c-say c-1 c-2 c-ans c-r1 c-r2 c-o1 c-o2 d-say d-r1 d-o1'.split(' ').map(n=>`audio/${n}.mp3`),
 ...['a','b'].flatMap(s=>[0,1,2,3].flatMap(v=>[0,1].flatMap(y=>['s','r','f'].map(t=>`live/${s}${v}${y}${t}.mp3`))))];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll([...pages,...media])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('arthbhed-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
const keep=(q,r)=>{if(r.ok&&r.status===200){const copy=r.clone();caches.open(NAME).then(c=>c.put(q,copy))}return r};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/api/'))return;
 const saved=()=>caches.match(e.request,{ignoreSearch:true});
 e.respondWith(/\.(mp3|woff2|png)$/.test(u.pathname)?saved().then(r=>r||fetch(e.request).then(r=>keep(e.request,r))):fetch(e.request).then(r=>keep(e.request,r)).catch(()=>saved().then(r=>r||Response.error())))});
