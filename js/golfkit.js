/* ---------- GolfKit (prueba): datos de campos de una API de pago, solo para la administradora ----------
   La clave no está aquí: las consultas pasan por /api/golfkit/… (worker.js), que la guarda en Cloudflare.
   Esta pantalla sirve para ver qué trae GolfKit de un campo antes de decidir cómo importarlo. */
function gkState(){return S.gk=S.gk||{q:'',busy:false,msg:'',res:null,pick:null,raw:{},cost:0,ready:null}}
async function gkCall(tool,args){const st=window.GolfStore,s=st&&st.auth&&await st.auth.session();if(!s)throw {msg:'Entra con tu cuenta primero.'};
  const r=await fetch('/api/golfkit/'+tool,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+s.access_token},body:JSON.stringify(args||{})});
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok)throw {msg:(j&&(j.error&&(j.error.message||j.error)||j.message))||('Error '+r.status)};
  const G=gkState();if(j&&j.usage&&j.usage.costMicros)G.cost+=j.usage.costMicros;if(j&&j.usage&&j.usage.balanceMicros!=null)G.balance=j.usage.balanceMicros;
  G.raw[tool+(args&&args.hole?'_'+args.hole:'')]=j;return j&&j.data}
const gkUsd=m=>(m/1e6).toLocaleString('es-ES',{minimumFractionDigits:3,maximumFractionDigits:3})+' $';
async function gkCheck(){const G=gkState();try{const r=await fetch('/api/golfkit-status',{cache:'no-store'});const j=await r.json();G.ready=!!j.key}catch(e){G.ready=false}render()}
/* Buscar por zona: «43.53, -5.66» (coordenadas) o el botón «Cerca de mí». Trae todos los campos en ese radio, se llamen como se llamen. */
const gkCoords=q=>{const m=q.match(/^\s*(-?\d{1,2}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)\s*$/);if(!m)return null;const la=+m[1].replace(',','.'),lo=+m[2].replace(',','.');return Math.abs(la)<=90&&Math.abs(lo)<=180?[la,lo]:null};
function gkNear(){const G=gkState();if(!navigator.geolocation){G.msg='Este navegador no da la ubicación. Escribe las coordenadas, por ejemplo 43.53, -5.66';render();return}
  G.busy='s';G.msg='';render();navigator.geolocation.getCurrentPosition(p=>{G.busy=false;gkSearch([p.coords.latitude,p.coords.longitude])},()=>{G.busy=false;G.msg='No se ha podido leer tu ubicación. Escribe las coordenadas, por ejemplo 43.53, -5.66';render()},{timeout:15000,maximumAge:600000})}
async function gkSearch(at){const G=gkState(),q=G.q.trim(),ll=Array.isArray(at)?at:gkCoords(q);if(!ll&&q.length<3){toast('Escribe al menos 3 letras');return}G.busy='s';G.msg='';G.res=null;G.pick=null;render();
  try{const d=await gkCall('search_courses',ll?{latitude:ll[0],longitude:ll[1],radiusKm:40,limit:20}:{query:q,limit:10});G.res=(d&&(d.results||d.courses))||[];if(!G.res.length)G.msg='GolfKit no tiene ningún campo con ese nombre.'}catch(e){G.msg=e.msg||('No se ha podido buscar: '+(e&&e.message||e))}G.busy=false;render()}
async function gkPick(i){const G=gkState(),c=G.res&&G.res[i];if(!c)return;G.pick=c;G.busy='g';G.msg='';render();const id=c.courseId!=null?c.courseId:c.id;
  try{await gkCall('get_course',{courseId:id});await gkCall('list_tees',{courseId:id});await gkCall('list_holes',{courseId:id})}catch(e){G.msg=e.msg||'No se ha podido leer el campo.'}G.busy=false;render()}
async function gkHole(n){const G=gkState(),c=G.pick;if(!c)return;const id=c.courseId!=null?c.courseId:c.id;G.busy='h';render();
  try{await gkCall('get_hole',{courseId:id,hole:n});await gkCall('get_green',{courseId:id,hole:n})}catch(e){G.msg=e.msg||'No se ha podido leer el hoyo.'}G.busy=false;render()}
async function gkCard(){const G=gkState(),c=G.pick;if(!c)return;const id=c.courseId!=null?c.courseId:c.id;
  const tees=G.raw.list_tees&&G.raw.list_tees.data;const t=tees&&(tees.tees||tees.results||tees)[0];const name=t&&(t.name||t.tee);if(!name){G.msg='No hay barras para pedir la tarjeta.';render();return}
  G.busy='c';render();try{await gkCall('get_tee_scorecard',{courseId:id,tee:String(name).slice(0,40)})}catch(e){G.msg=e.msg||'No se ha podido leer la tarjeta.'}G.busy=false;render()}
function gkDownload(){const G=gkState();downloadFile('golfkit-'+((G.pick&&G.pick.name)||'campo').replace(/[^\wáéíóúñ -]/gi,'').slice(0,40)+'.json',JSON.stringify(G.raw,null,1),'application/json')}
function vGk(){const G=gkState();if(G.ready===null){gkCheck();return '<p class="lbl">Cargando…</p>'}
  const hd=`<header class="hd"><button class="btn ghost sm" data-a="gkBack">‹ Más</button><h1>GolfKit (prueba)</h1></header>`;
  if(!G.ready)return hd+`<section class="card"><p>Falta la clave de GolfKit en Cloudflare: mi-golf › Settings › Variables and Secrets › Secret <b>GOLFKIT_KEY</b>.</p><button class="btn" data-a="gkRecheck">Comprobar otra vez</button></section>`;
  const list=G.res?G.res.map((c,i)=>`<li><button class="ri" data-a="gkPick" data-i="${i}"><span class="ri-c"><b class="notr">${esc(c.name||'?')}</b><small class="notr">${esc([c.city,c.region||c.state,c.country].filter(Boolean).join(', ')||('id '+(c.courseId!=null?c.courseId:c.id)))}${c.distanceKm!=null?' · '+String(Math.round(c.distanceKm*10)/10).replace('.',',')+' km':''}</small></span><span class="ri-r">›</span></button></li>`).join(''):'';
  const keys=Object.keys(G.raw);
  const pick=G.pick?`<section class="card"><h2 class="notr">${esc(G.pick.name||'')}</h2>${G.busy==='g'?'<p class="lbl">Leyendo el campo…</p>':''}
    <div class="row"><button class="btn sm" data-a="gkHole" data-n="1"${G.busy?' disabled':''}>Probar hoyo 1 (0,002 $)</button><button class="btn sm" data-a="gkCard"${G.busy?' disabled':''}>Tarjeta completa (0,010 $)</button></div>
    ${keys.map(k=>`<details><summary class="notr">${esc(k)}</summary><pre class="notr" style="white-space:pre-wrap;font-size:11px;max-height:320px;overflow:auto">${esc(JSON.stringify(G.raw[k]&&G.raw[k].data,null,1))}</pre></details>`).join('')}
    <div class="row"><button class="btn pri" data-a="gkDl"${keys.length?'':' disabled'}>Descargar lo recibido (JSON)</button></div></section>`:'';
  return hd+`<section class="card"><p class="lbl">Prueba de GolfKit: busca un campo y mira qué datos trae antes de importarlo. Cada consulta cuesta muy poco y se descuenta de tu saldo.</p>
   <div class="row"><input class="in left" id="gkQ" data-gk="q" value="${esc(G.q)}" placeholder="Nombre del campo, o coordenadas (43.53, -5.66)" enterkeyhint="search"><button class="btn pri" data-a="gkSearch">${G.busy==='s'?'Buscando…':'Buscar'}</button><button class="btn" data-a="gkNear"${G.busy?' disabled':''}>Cerca de mí (40 km)</button></div>
   <p class="hint">Si por el nombre no sale, busca por zona: trae todos los campos que GolfKit tiene en 40 km a la redonda.</p>
   ${G.msg?`<p class="note">${esc(G.msg)}</p>`:''}${list?`<ul class="cl">${list}</ul>`:''}
   <p class="hint">Gastado en esta pantalla: ${gkUsd(G.cost)}${G.balance!=null?` · Saldo: ${gkUsd(G.balance)}`:''}</p></section>${pick}`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;if(!/^gk/.test(a))return;
  if(a==='gkOpen'){gkState();S.view='mas';S.mas='gk';render();window.scrollTo(0,0)}else if(a==='gkBack'){S.mas='main';render()}else if(a==='gkRecheck'){gkState().ready=null;render()}
  else if(a==='gkSearch')gkSearch();else if(a==='gkNear')gkNear();else if(a==='gkPick')gkPick(+b.dataset.i);else if(a==='gkHole')gkHole(+b.dataset.n);else if(a==='gkCard')gkCard();else if(a==='gkDl')gkDownload()});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.gk==='q')gkState().q=t.value});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='gkQ'){e.preventDefault();gkState().q=e.target.value;gkSearch()}});
