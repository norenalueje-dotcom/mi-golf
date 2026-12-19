// Mi golf · Service worker: guarda la app en el móvil para que abra aunque el servidor no responda
// (sin cobertura o cuando la operadora bloquea Cloudflare durante el fútbol).
// · La página: primero la red, pero si en 3 s no contesta, la copia guardada.
// · Archivos con ?v= (cambian de nombre en cada versión), la librería de Supabase y las fuentes: de la copia, y si no está, de la red.
// · Los datos (Supabase), /api/ y los mapas no pasan por aquí.
const CACHE='migolf-app-v1';
const SHELL_RE=/(src|href)="([^"]+)"/g;
async function precache(){const c=await caches.open(CACHE);let html;
  try{const r=await fetch('./',{cache:'no-store'});if(!r.ok)return;html=await r.clone().text();await c.put('./',r)}catch(e){return}
  const urls=new Set(['manifest.webmanifest?v=2','icono-192.png?v=2','icono-180.png?v=2','icono-512.png']);let m;
  while((m=SHELL_RE.exec(html)))if(!/^(https?:|#|mailto:)/.test(m[2])||/fonts\.googleapis|cdn\.jsdelivr/.test(m[2]))urls.add(m[2]);
  urls.add('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  await Promise.all([...urls].map(u=>c.match(u).then(hit=>hit||fetch(u,{mode:/^https?:/.test(u)?'cors':'same-origin'}).then(r=>{if(r.ok)return c.put(u,r)}).catch(()=>{}))));
  /* Quitar versiones viejas de nuestros archivos */
  const keep=new Set([...urls].map(u=>new URL(u,self.registration.scope).href));
  for(const req of await c.keys()){const u=new URL(req.url);if(u.origin===location.origin&&u.searchParams.has('v')&&!keep.has(u.href))await c.delete(req)}}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(precache())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);await self.clients.claim()})())});
const timeout=(p,ms)=>new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);ko(e)})});
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
  const same=u.origin===location.origin;
  if(same&&u.pathname.startsWith('/api/'))return;
  const root=new URL(self.registration.scope).pathname;
  if(req.mode==='navigate'&&same&&(u.pathname===root||u.pathname===root+'index.html')){
    e.respondWith((async()=>{const c=await caches.open(CACHE);
      try{const r=await timeout(fetch(req),3000);if(r.ok){c.put('./',r.clone());/* versión nueva: guardar sus archivos */precache()}return r}
      catch(err){return (await c.match('./'))||(await c.match(req))||Response.error()}})());return}
  const cacheable=(same&&(u.searchParams.has('v')||/\.(png|webmanifest)$/.test(u.pathname)))||/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  if(!cacheable)return;
  e.respondWith((async()=>{const c=await caches.open(CACHE),hit=await c.match(req);if(hit)return hit;
    try{const r=await fetch(req);if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}catch(err){return hit||Response.error()}})())});
