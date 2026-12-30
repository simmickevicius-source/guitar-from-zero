// Newest page when online, saved page when offline or slow.
const C='guitar-v1',CORE=['./','manifest.webmanifest','icons/icon-192.png','fonts/rubik-latin-400-normal.woff2','fonts/rubik-latin-500-normal.woff2','fonts/rubik-latin-700-normal.woff2','fonts/rubik-latin-ext-400-normal.woff2','fonts/rubik-latin-ext-500-normal.woff2','fonts/rubik-latin-ext-700-normal.woff2','fonts/shrikhand-latin-400-normal.woff2','fonts/shrikhand-latin-ext-400-normal.woff2'];
const PAGE=new URL('./',self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('guitar-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const tell=async()=>{for(const c of await self.clients.matchAll({type:'window'}))c.postMessage('new')};
const fresh=async()=>{const r=await fetch(PAGE,{cache:'no-cache'});if(!r.ok)throw 0;const c=await caches.open(C),old=await c.match(PAGE),t=await r.clone().text(),changed=!old||await old.text()!==t;await c.put(PAGE,r.clone());return{r,changed}};
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(fresh().then(x=>x.changed&&tell()).catch(()=>{}))});
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
 if(q.mode==='navigate'){if(u.pathname!==new URL(PAGE).pathname&&!u.pathname.endsWith('/index.html'))return;let late=false;const net=fresh().then(x=>{if(late&&x.changed)setTimeout(tell,1500);return x.r});e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{const saved=await caches.match(PAGE);if(!saved)return net;return Promise.race([net.catch(()=>saved),new Promise(r=>setTimeout(()=>{late=true;r(saved)},3000))])})());return}
 e.respondWith(caches.match(q).then(m=>m||fetch(q).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(q,k))}return r})))});
