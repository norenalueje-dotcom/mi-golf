/* ---------- Campos de cualquier país desde OpenStreetMap ----------
   1) Buscar el campo por nombre (Nominatim, servicio de OpenStreetMap).
   2) Bajar lo que haya dibujado dentro de su contorno: hoyos (golf=hole, con ref = número y par), greens (golf=green) y tees (golf=tee).
      Primero con Overpass; si falla, con la API principal de OpenStreetMap (todo lo de un rectángulo).
   3) Montar el campo: número de hoyos, par, metros (largo de la línea del hoyo), centro, entrada y fondo de cada green, salida.
   Lo que falte (hándicap de cada hoyo, valoración y slope) se completa con la foto de la tarjeta o a mano. */
const OVERPASS=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function osmSearch(q){const u='https://nominatim.openstreetmap.org/search?format=jsonv2&limit=10&extratags=1&polygon_geojson=0&q='+encodeURIComponent(q);
  const r=await fetch(u,{headers:{'Accept-Language':LANG}});if(!r.ok)throw new Error('search');const a=await r.json();
  const golf=a.filter(x=>x.type==='golf_course'||(x.extratags&&x.extratags.leisure==='golf_course')||/golf/i.test(x.display_name));
  return (golf.length?golf:a).map(x=>({name:x.name||x.display_name.split(',')[0],where:x.display_name.split(',').slice(1,4).join(',').trim(),lat:+x.lat,lon:+x.lon,
    bb:x.boundingbox.map(Number),osm:(x.osm_type||'')[0]+(x.osm_id||''),golf:x.type==='golf_course'}))}
function osmBbox(c){let [s,n,w,e]=c.bb;const pad=.002;if(n-s<.004){s=c.lat-.006;n=c.lat+.006}if(e-w<.004){w=c.lon-.008;e=c.lon+.008}return[s-pad,w-pad,n+pad,e+pad]}
async function osmFetchOverpass(bb){const q=`[out:json][timeout:25];(way["golf"~"^(hole|green|tee)$"](${bb.join(',')});node["golf"="pin"](${bb.join(',')}););out body;>;out skel qt;`;
  for(const u of OVERPASS){try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
      const r=await fetch(u,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ctl.signal});clearTimeout(t);
      if(!r.ok)continue;const j=await r.json();if(j&&Array.isArray(j.elements))return j.elements}catch(e){}}
  return null}
async function osmFetchApi(bb){const [s,w,n,e]=bb;const r=await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${w},${s},${e},${n}`);if(!r.ok)throw new Error('api '+r.status);const j=await r.json();return j.elements}
async function osmElements(c){const bb=osmBbox(c);let el=await osmFetchOverpass(bb);if(!el)el=await osmFetchApi(bb);return el}
/* Convertir los elementos en hoyos */
function osmBuild(el){const node=new Map();el.forEach(x=>{if(x.type==='node')node.set(x.id,[x.lat,x.lon])});
  const pts=w=>(w.nodes||[]).map(id=>node.get(id)).filter(Boolean);
  const ways=el.filter(x=>x.type==='way'&&x.tags&&x.tags.golf);
  const holes=ways.filter(w=>w.tags.golf==='hole').map(w=>({ref:parseInt(w.tags.ref,10),par:parseInt(w.tags.par,10)||null,hcp:parseInt(w.tags.handicap||w.tags.hcp,10)||null,line:pts(w),name:w.tags.name||''})).filter(h=>h.line.length>=2);
  const cen=p=>{const n=p.length-(p.length>2&&p[0][0]===p[p.length-1][0]&&p[0][1]===p[p.length-1][1]?1:0);let a=0,b=0;for(let i=0;i<n;i++){a+=p[i][0];b+=p[i][1]}return[a/n,b/n]};
  const greens=ways.filter(w=>w.tags.golf==='green').map(w=>{const p=pts(w);return{p,c:cen(p)}}).filter(g=>g.p.length>=3);
  const tees=ways.filter(w=>w.tags.golf==='tee').map(w=>{const p=pts(w);return{p,c:cen(p)}}).filter(t=>t.p.length>=2);
  const len=l=>{let s=0;for(let i=1;i<l.length;i++)s+=hav(l[i-1],l[i]);return s};
  const near=(arr,ll,max)=>{let best=null,bd=max;arr.forEach(x=>{const d=hav(x.c,ll);if(d<bd){bd=d;best=x}});return best};
  const out={};
  holes.filter(h=>Number.isFinite(h.ref)&&h.ref>0&&h.ref<=27).forEach(h=>{if(out[h.ref])return;const a=h.line[0],z=h.line[h.line.length-1];
    const G=near(greens,z,60),T=near(tees,a,60);const g={};
    if(G){g.c=G.c;/* entrada y fondo: extremos del green en la dirección de llegada */const pv=h.line[h.line.length-2]||a,ax=toXY(pv,G.c),L=Math.hypot(ax[0],ax[1])||1,u=[ax[0]/L,ax[1]/L];
      let lo=1e9,hi=-1e9,pl=1e9,ph=-1e9;G.p.forEach(p=>{const v=toXY(G.c,p),t=v[0]*u[0]+v[1]*u[1],q=-v[0]*u[1]+v[1]*u[0];lo=Math.min(lo,t);hi=Math.max(hi,t);pl=Math.min(pl,q);ph=Math.max(ph,q)});
      g.f=fromXY(G.c,u[0]*lo,u[1]*lo);g.b=fromXY(G.c,u[0]*hi,u[1]*hi);g.dm=[Math.round(hi-lo),Math.round(ph-pl)]}
    else g.c=z;
    g.t=T?T.c:a;Object.keys(g).forEach(k=>{if(Array.isArray(g[k])&&g[k].length===2&&typeof g[k][0]==='number'&&k!=='dm')g[k]=[+g[k][0].toFixed(6),+g[k][1].toFixed(6)]});g.osm=1;
    out[h.ref]={par:h.par,hcp:h.hcp,m:Math.round(len(h.line)),gps:g,green:!!G}});
  return{holes:out,n:Object.keys(out).length,greens:greens.length,tees:tees.length}}
/* Pantalla: buscar y traer */
function osmState(){return S.osm=S.osm||{q:'',busy:false,res:null,msg:'',pick:null,data:null}}
async function osmDoSearch(){const O=osmState(),q=O.q.trim();if(q.length<3){toast('Escribe al menos 3 letras');return}O.busy='s';O.msg='';O.res=null;O.pick=null;O.data=null;render();
  try{O.res=await osmSearch(q);if(!O.res.length)O.msg='No he encontrado ningún campo con ese nombre. Prueba con el nombre y la ciudad.'}catch(e){O.msg='No se ha podido buscar. Revisa la conexión.'}O.busy=false;render()}
async function osmDoPick(i){const O=osmState(),c=O.res&&O.res[i];if(!c)return;O.pick=c;O.busy='g';O.msg='';O.data=null;render();
  try{const el=await osmElements(c);O.data=osmBuild(el)}catch(e){O.msg='No se ha podido leer el mapa de ese campo. Prueba otra vez en un rato.'}O.busy=false;render()}
function osmCreate(){const O=osmState(),c=O.pick,D=O.data;if(!c)return;const N=D&&D.n>=9?(D.n>=18?18:9):18;
  const id='osm-'+(c.osm||Date.now().toString(36));if(S.courses[id]){toast('Ese campo ya está en la app');S.mas='main';S.view='mas';render();return}
  const holes=range(1,N).map(n=>{const h=D&&D.holes[n];return{par:h&&h.par||4,hcp:h&&h.hcp||null}});
  const m=range(1,N).map(n=>{const h=D&&D.holes[n];return h&&h.m?h.m:null});
  const gps={};range(1,N).forEach(n=>{const h=D&&D.holes[n];if(h&&h.gps){const g=Object.assign({},h.gps);delete g.osm;gps[n]=g}});
  const now=Date.now();S.courses[id]={id,name:c.name.slice(0,60),club:'',source:'osm',url:'https://www.openstreetmap.org/'+({n:'node',w:'way',r:'relation'}[c.osm[0]]||'way')+'/'+c.osm.slice(1),n:N,holes,
    tees:[{name:'Tee',m,rating:{}}],gps,loc:[c.lat,c.lon],updatedAt:now,_dirty:true};
  queueSave('courses',id,100);if(typeof catPush==='function'&&typeof canEditCat==='function'&&canEditCat(id))catPush(id,S.courses[id]);
  S.osm=null;const E=S.courses[id];S.view='mas';S.mas='edit';S.edit={id,isNew:false,name:E.name,n:N,holes:clone(E.holes),tees:clone(E.tees),busy:false,msg:'',fromOsm:true};
  toast('Campo creado. Completa barras, hándicaps y valoración (la foto de la tarjeta lo hace sola).');render();window.scrollTo(0,0)}
function vOsm(){const O=osmState();const D=O.data;
  const list=O.res?O.res.map((c,i)=>`<li><button class="ri" data-a="osmPick" data-i="${i}"><span class="ri-c"><b class="notr">${esc(c.name)}</b><small class="notr">${esc(c.where)}</small></span><span class="ri-r">›</span></button></li>`).join(''):'';
  const found=O.pick?`<section class="card"><h2 class="notr">${esc(O.pick.name)}</h2>${O.busy==='g'?'<p class="lbl">Leyendo el mapa del campo…</p>':D?`<p class="lbl">${D.n?`En OpenStreetMap hay ${D.n} hoyos dibujados, ${D.greens} greens y ${D.tees} tees.`:'En OpenStreetMap el campo está, pero sin hoyos dibujados.'}</p>
     ${D.n?`<div class="scroll"><table class="st"><thead><tr><th>Hoyo</th><th>Par</th><th>${UNITS==='yd'?'Yardas':'Metros'}</th><th>Green</th></tr></thead><tbody>${Object.keys(D.holes).map(Number).sort((a,b)=>a-b).map(n=>{const h=D.holes[n];return `<tr><th>${n}</th><td>${h.par||'–'}</td><td>${h.m?h.m+' m':'–'}</td><td>${h.green?'✓':'centro aprox.'}</td></tr>`}).join('')}</tbody></table></div>`:''}
     <p class="hint">${D.n?'Al crearlo tendrás ya el GPS con centro, entrada y fondo de cada green. Después, completa barras, hándicap de cada hoyo y valoración con la foto de la tarjeta, y corrige lo que quieras a mano.':'Se crea con 18 hoyos vacíos centrado en el campo: rellena la tarjeta (con foto o a mano) y marca los greens en el mapa con la varita.'}</p>
     <button class="btn pri big" data-a="osmCreate">Crear el campo</button>`:''}</section>`:'';
  return `<header class="hd"><button class="btn ghost sm" data-a="osmBack">‹ Más</button><h1>Buscar en el mapa</h1></header>
  <section class="card"><p class="lbl">Campos de cualquier país, con los datos de OpenStreetMap. En muchos campos (sobre todo de EE. UU. y Reino Unido) vienen los hoyos, el par y los greens dibujados.</p>
   <div class="row"><input class="in left" id="osmQ" data-osm="q" value="${esc(O.q)}" placeholder="Nombre del campo y ciudad" enterkeyhint="search"><button class="btn pri" data-a="osmSearch">${O.busy==='s'?'Buscando…':'Buscar'}</button></div>
   ${O.msg?`<p class="note">${esc(O.msg)}</p>`:''}${list?`<ul class="cl">${list}</ul>`:''}</section>${found}
  <p class="hint">Datos © colaboradores de OpenStreetMap (ODbL).</p>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;if(!/^osm/.test(a))return;
  if(a==='osmOpen'){osmState();S.view='mas';S.mas='osm';render();window.scrollTo(0,0)}else if(a==='osmBack'){S.mas='main';render()}else if(a==='osmSearch')osmDoSearch();else if(a==='osmPick')osmDoPick(+b.dataset.i);else if(a==='osmCreate')osmCreate()});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.osm==='q')osmState().q=t.value});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='osmQ'){e.preventDefault();osmState().q=e.target.value;osmDoSearch()}});
