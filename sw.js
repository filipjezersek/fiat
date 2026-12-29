// Shrani aplikacijo na napravo, da se odpre tudi brez interneta.
// Kljukice gredo naravnost v Google tabelo in tu niso shranjene.
const SHRAMBA='fiat-1';
const DATOTEKE=['./','slog.css','app.js','manifest.json','as-400.woff2','as-500.woff2','as-700.woff2','as-800.woff2','ikona-192.png'];

self.addEventListener('install',e=>e.waitUntil(caches.open(SHRAMBA).then(c=>c.addAll(DATOTEKE.map(d=>new Request(d,{cache:'reload'})))).then(()=>self.skipWaiting())));

self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(q=>q.startsWith('fiat-')&&q!==SHRAMBA).map(q=>caches.delete(q)))).then(()=>self.clients.claim())));

self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(/\.(woff2|png)$/.test(u.pathname)?najprejShramba(e.request):najprejSplet(e));
});

async function najprejShramba(z){
 return (await caches.match(z,{ignoreSearch:true}))||fetch(z);
}

// Najprej nova različica s spleta. Če je ni v štirih sekundah, zadnja shranjena.
async function najprejSplet(e){
 const c=await caches.open(SHRAMBA),stran=e.request.mode==='navigate';
 const splet=fetch(e.request,{cache:'no-cache'}).then(o=>{if(o.ok&&!o.redirected)e.waitUntil(c.put(stran?'./':e.request,o.clone()));return o});
 splet.catch(()=>{});
 try{return await Promise.race([splet,new Promise((_,x)=>setTimeout(x,4000))])}
 catch{return (await c.match(stran?'./':e.request,{ignoreSearch:true}))||splet}
}
