// Mi golf · Copia de la app en el móvil, para que abra aunque el servidor no responda
// (sin cobertura o cuando la operadora bloquea Cloudflare durante el fútbol).
// · La página: primero la red, pero si en 3 s no contesta, la copia guardada.
// · Archivos con ?v= (cambian de nombre en cada versión), la librería de Supabase y las fuentes: de la copia, y si no está, de la red.
// · Iconos y manifiesto: la copia al momento y se renuevan por detrás.
// · Los datos (Supabase) y /api/ no pasan por aquí.
const CACHE='migolf-app-v2';
const ROOT=new URL(self.registration.scope).pathname;
const SUPA='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
async function precache(){const c=await caches.open(CACHE);let html;
  try{const r=await fetch(ROOT,{cache:'no-store'});if(!r.ok)return;html=await r.clone().text();await c.put(ROOT,r)}catch(e){return}
  const urls=new Set([SUPA]),re=/(src|href)="([^"]+)"/g;let m;
  while((m=re.exec(html))){const u=m[2];if(/^(#|mailto:|data:)/.test(u))continue;
    if(/^https?:/.test(u)){if(/fonts\.googleapis\.com|cdn\.jsdelivr\.net/.test(u))urls.add(u)}else if(!/\.html?(\?|$)/.test(u))urls.add(new URL(u,self.registration.scope).href)}
  await Promise.all([...urls].map(async u=>{try{const versioned=/[?&]v=/.test(u)||u===SUPA||/fonts\.googleapis/.test(u);
    if(versioned&&await c.match(u))return;const r=await fetch(u,{cache:'no-cache'});if(r.ok)await c.put(u,r)}catch(e){}}));
  /* Quitar versiones viejas de nuestros archivos */
  for(const req of await c.keys()){const u=new URL(req.url);if(u.origin===location.origin&&u.searchParams.has('v')&&!urls.has(u.href))await c.delete(req)}}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(precache())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE&&k.startsWith('migolf-app-'))await caches.delete(k);await self.clients.claim()})())});
const timeout=(p,ms)=>new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);ko(e)})});
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url),same=u.origin===location.origin;
  if(same&&u.pathname.startsWith(ROOT+'api/'))return;
  if(req.mode==='navigate'&&same&&(u.pathname===ROOT||u.pathname===ROOT+'index.html')){
    e.respondWith((async()=>{const c=await caches.open(CACHE);
      try{const r=await timeout(fetch(req),3000);if(r.ok){await c.put(ROOT,r.clone());e.waitUntil(precache())}return r}
      catch(err){return (await c.match(ROOT))||Response.error()}})());return}
  const versioned=(same&&u.searchParams.has('v'))||u.href===SUPA||/^(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)||(u.hostname==='cdn.jsdelivr.net'&&/@\d/.test(u.pathname));
  const fresh=same&&!u.searchParams.has('v')&&/\.(png|webmanifest|svg|ico)$/.test(u.pathname);
  if(!versioned&&!fresh)return;
  e.respondWith((async()=>{const c=await caches.open(CACHE),hit=await c.match(req);
    const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')c.put(req,r.clone());return r});
    if(hit){if(fresh)e.waitUntil(net.catch(()=>{}));return hit}
    try{return await net}catch(err){return Response.error()}})())});
