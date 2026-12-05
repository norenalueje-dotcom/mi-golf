// Mi golf · GPS: distancias al green y mapa satélite para marcar greens y medir
'use strict';
/* Los puntos de cada green se guardan en el campo: course.gps[hoyo] = {c:[lat,lon], f:[…], b:[…]} (centro, entrada, fondo). */
const GPS={on:LS.get('golf:gps')===1,id:null,pos:null,err:'',help:false,last:0,t:0};
const GPS_K={c:'Centro',f:'Entrada',b:'Fondo'};
const LEAF='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/';
const ESRI='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const HOME={'rfeg-la-barganiza':[43.4405,-5.7515]};

function hav(a,b){const R=6371000,t=Math.PI/180,dLa=(b[0]-a[0])*t,dLo=(b[1]-a[1])*t;
  const x=Math.sin(dLa/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(x)))}
const courseOf=r=>r&&S.courses[r.courseId]||null;
function greenPts(r,n){const c=courseOf(r);return c&&c.gps&&c.gps[n]||null}
const myLL=()=>GPS.pos?[GPS.pos.lat,GPS.pos.lon]:null;
/* Distancias desde donde estás. Sin entrada/fondo marcados, se estiman con la profundidad del green de tu libro. */
function gpsDist(r,n){const g=greenPts(r,n),me=myLL();if(!g||!g.c||!me)return null;
  const c=hav(me,g.c),dm=gDims(n),half=dm?dm.d/2:null;
  const f=g.f?hav(me,g.f):half!=null?c-half:null,b=g.b?hav(me,g.b):half!=null?c+half:null;
  const h=r.holes[n],pd=h&&h.pin&&h.pin.d;let p=null;if(pd!=null&&f!=null){p=f+pd;if(b!=null)p=Math.min(p,b)}
  return{c,f,b,p,est:!(g.f&&g.b)}}
const m0=x=>x==null?'–':String(Math.max(0,Math.round(x)));

function gpsInner(r,n){
  if(!GPS.on)return `<button class="gpsbtn pri" data-a="gpsOn">Activar GPS</button><span class="gpsmsg">Distancias al green desde donde estás</span><button class="gpsbtn" data-a="mapOpen">Mapa</button>`;
  if(GPS.err==='denied')return `<button class="gpsmsg lnk" data-a="gpsHelp">Sin permiso de ubicación · ${GPS.help?'ocultar':'cómo activarlo'}</button><button class="gpsbtn" data-a="gpsOn">Reintentar</button><button class="gpsbtn" data-a="mapOpen">Mapa</button>
    ${GPS.help?`<p class="gpshelp">En el iPhone: Ajustes › Privacidad y seguridad › Localización › activada, y en Safari (o en «Sitios web de Safari») elige «Al usar la app». En la web, toca «aA» › Ajustes del sitio web › Ubicación › Permitir. Luego recarga la página.</p>`:''}`;
  const g=greenPts(r,n);
  if(!g||!g.c)return `<span class="gpsmsg">Falta marcar el centro de este green</span><button class="gpsbtn pri" data-a="mapOpen">Marcar</button>`;
  const d=gpsDist(r,n);
  if(!d)return `<span class="gpsmsg">${esc(GPS.err||'Buscando tu posición…')}</span><button class="gpsbtn" data-a="mapOpen">Mapa</button>`;
  const acc=GPS.pos.acc,old=Date.now()-GPS.pos.t>30000,weak=acc>25;
  return `<span class="gpsd${old?' old':''}" aria-live="off"><span class="gd"><small>Entrada${d.est&&!g.f?'≈':''}</small><b>${m0(d.f)}</b></span><span class="gd c"><small>Centro</small><b>${m0(d.c)}</b></span><span class="gd"><small>Fondo${d.est&&!g.b?'≈':''}</small><b>${m0(d.b)}</b></span>${d.p!=null?`<span class="gd p"><small>Bandera≈</small><b>${m0(d.p)}</b></span>`:''}</span>
   <button class="gpsbtn" data-a="mapOpen" aria-label="Abrir el mapa. Precisión del GPS ${Math.round(acc)} metros"><small class="${weak?'weak':''}">±${Math.round(acc)} m</small>Mapa</button>`}
function gpsStrip(r,n){return `<div class="gpsb" id="gpsb">${gpsInner(r,n)}</div>`}
function gpsPaint(){if(typeof PTR!=='undefined'&&PTR){clearTimeout(GPS.t);GPS.t=setTimeout(gpsPaint,300);return}const el=document.getElementById('gpsb'),r=S.playId&&S.rounds[S.playId];if(el&&r){const v=gpsInner(r,S.hole);if(el.innerHTML!==v)el.innerHTML=v}if(MAP.open)mapPaint()}
function gpsTick(now){clearTimeout(GPS.t);const w=800-(Date.now()-GPS.last);if(now||w<=0){GPS.last=Date.now();gpsPaint()}else GPS.t=setTimeout(()=>{GPS.last=Date.now();gpsPaint()},w)}

function gpsWatch(){if(GPS.id!=null)return;if(!navigator.geolocation){GPS.err='Este navegador no da la ubicación';return}
  GPS.id=navigator.geolocation.watchPosition(p=>{GPS.pos={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy||0,t:Date.now()};GPS.err='';gpsTick()},
    e=>{if(e.code===1){GPS.err='denied';gpsUnwatch()}else if(!GPS.pos)GPS.err=e.code===3?'Buscando señal…':'No se puede leer la ubicación';gpsTick(true)},
    {enableHighAccuracy:true,maximumAge:2000,timeout:20000})}
function gpsUnwatch(){if(GPS.id!=null&&navigator.geolocation)navigator.geolocation.clearWatch(GPS.id);GPS.id=null}
/* Solo se escucha el GPS con la pantalla del hoyo o el mapa a la vista, para no gastar batería */
function gpsAfter(){const need=GPS.on&&document.visibilityState==='visible'&&(MAP.open||!!document.getElementById('gpsb'));if(need)gpsWatch();else gpsUnwatch()}
document.addEventListener('visibilitychange',gpsAfter);

/* ---------- mapa satélite ---------- */
const MAP={open:false,n:1,mode:'medir',m:null,lay:null,meas:null};
function loadLeaflet(){if(window.L)return Promise.resolve();if(loadLeaflet.p)return loadLeaflet.p;
  return loadLeaflet.p=new Promise((ok,ko)=>{const l=document.createElement('link');l.rel='stylesheet';l.href=LEAF+'leaflet.css';l.integrity='sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H';l.crossOrigin='anonymous';document.head.appendChild(l);
    const s=document.createElement('script');s.src=LEAF+'leaflet.js';s.integrity='sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH';s.crossOrigin='anonymous';s.onload=()=>ok();s.onerror=()=>{loadLeaflet.p=null;s.remove();ko(new Error('leaflet'))};document.head.appendChild(s)})}
function mapEl(){let ov=document.getElementById('mapov');if(ov)return ov;ov=document.createElement('div');ov.id='mapov';ov.className='mapov';ov.hidden=true;
  ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Mapa del hoyo');
  ov.innerHTML=`<div class="mbar"><button class="btn sm" data-a="mapHole" data-v="-1" aria-label="Hoyo anterior">‹</button><b id="mapTitle"></b><button class="btn sm" data-a="mapHole" data-v="1" aria-label="Hoyo siguiente">›</button><button class="btn sm pri" data-a="mapClose">Cerrar</button></div>
   <div class="seg mseg" id="mapSeg"></div><div id="lmap"><p class="hint">Cargando el mapa…</p></div><div class="minfo" id="mapInfo"></div>`;
  document.body.appendChild(ov);return ov}
async function mapOpen(){const r=S.playId&&S.rounds[S.playId];if(!r)return;if(!courseOf(r)){toast('No encuentro el campo de esta vuelta');return}
  MAP.open=true;MAP.n=S.hole;const g=greenPts(r,MAP.n);MAP.mode=g&&g.c?'medir':'c';MAP.meas=null;
  const ov=mapEl();ov.hidden=false;document.body.classList.add('noscroll');mapPaint();gpsAfter();
  try{await loadLeaflet()}catch(e){document.getElementById('lmap').innerHTML='<p class="hint">No se ha podido cargar el mapa. Revisa la conexión y vuelve a abrirlo.</p>';return}
  if(!MAP.open)return;
  if(!MAP.m){const box=document.getElementById('lmap');box.innerHTML='';
    MAP.m=L.map(box,{zoomControl:false,attributionControl:true,maxZoom:21});L.control.zoom({position:'bottomright'}).addTo(MAP.m);
    L.tileLayer(ESRI,{maxNativeZoom:19,maxZoom:21,attribution:'Imágenes © Esri, Maxar, Earthstar Geographics'}).addTo(MAP.m);
    MAP.lay=L.layerGroup().addTo(MAP.m);MAP.m.on('click',e=>mapTap([e.latlng.lat,e.latlng.lng]))}
  setTimeout(()=>{if(MAP.m){MAP.m.invalidateSize();mapCenter(true)}},30)}
function mapClose(){MAP.open=false;const ov=document.getElementById('mapov');if(ov)ov.hidden=true;document.body.classList.remove('noscroll');gpsAfter();softRender()}
function mapCenter(first){const r=S.rounds[S.playId];if(!r||!MAP.m)return;const g=greenPts(r,MAP.n)||{},me=myLL();
  if(g.c){const pts=[g.c,g.f,g.b].filter(Boolean);if(me&&hav(me,g.c)<600)pts.push(me);if(pts.length>1)MAP.m.fitBounds(pts,{padding:[50,50],maxZoom:19});else MAP.m.setView(g.c,18);return}
  if(me&&first){MAP.m.setView(me,17);return}
  const prev=r.list.map(k=>greenPts(r,k)).filter(x=>x&&x.c).pop();
  if(first||!prev)MAP.m.setView(prev?prev.c:(HOME[r.courseId]||me||[40.4,-3.7]),prev||HOME[r.courseId]?17:(me?17:6))}
function mapTap(ll){const r=S.rounds[S.playId];if(!r)return;
  if(MAP.mode==='medir'){MAP.meas=ll;mapPaint();return}
  setGreenPt(r,MAP.n,MAP.mode,ll);
  if(MAP.mode==='c'){const g=greenPts(r,MAP.n);if(!(g&&g.f&&g.b))toast('Centro guardado. Entrada y fondo son opcionales');else toast('Centro guardado')}else toast(GPS_K[MAP.mode]+' guardado');
  mapPaint()}
function setGreenPt(r,n,k,ll){const c=courseOf(r);if(!c)return;c.gps=c.gps&&typeof c.gps==='object'?c.gps:{};const g=c.gps[n]=c.gps[n]||{};
  if(ll)g[k]=[+ll[0].toFixed(6),+ll[1].toFixed(6)];else delete g[k];if(!Object.keys(g).length)delete c.gps[n];
  c.updatedAt=Date.now();c._dirty=true;queueSave('courses',c.id,300)}
function mapPaint(){const r=S.rounds[S.playId];if(!r||!MAP.open)return;const n=MAP.n,g=greenPts(r,n)||{},me=myLL();
  const t=document.getElementById('mapTitle');if(t)t.textContent='Hoyo '+n+' · Par '+((r.info[n-1]||{}).par||4);
  const sg=document.getElementById('mapSeg');if(sg)sg.innerHTML=[['medir','Medir'],['c','Centro'],['f','Entrada'],['b','Fondo']].map(([v,l])=>`<button data-a="mapMode" data-v="${v}" aria-pressed="${MAP.mode===v}">${l}${v!=='medir'&&g[v]?' ✓':''}</button>`).join('');
  let info='';
  if(MAP.mode==='medir'){
    if(MAP.meas){const toC=g.c?hav(MAP.meas,g.c):null,fromMe=me?hav(me,MAP.meas):null;
      info=`<p>${fromMe!=null?`Desde ti hasta ahí: <b>${m0(fromMe)} m</b>`:'Activa el GPS para medir desde donde estás'}${toC!=null?` · De ahí al centro: <b>${m0(toC)} m</b>`:''}</p>`}
    else info=`<p>${g.c?'Toca en el mapa un punto (una calle, un búnker…) para ver cuánto hay hasta él y de él al green.':'Este green no está marcado. Elige «Centro» y tócalo en el mapa.'}</p>`}
  else info=`<p>Toca en el mapa ${MAP.mode==='c'?'el <b>centro</b>':MAP.mode==='f'?'la <b>entrada</b> (el borde delantero)':'el <b>fondo</b> (el borde de atrás)'} del green del hoyo ${n}. Amplía con dos dedos para afinar.</p>
    <div class="mrow">${me?`<button class="btn sm" data-a="mapHere">Usar mi posición${GPS.pos?' (±'+Math.round(GPS.pos.acc)+' m)':''}</button>`:''}${g[MAP.mode]?`<button class="btn sm danger" data-a="mapClear">Borrar ${GPS_K[MAP.mode].toLowerCase()}</button>`:''}</div>`;
  info+=`<div class="mrow">${GPS.on?`<span class="hint">${me?`GPS ±${Math.round(GPS.pos.acc)} m`:esc(GPS.err==='denied'?'Sin permiso de ubicación':GPS.err||'Buscando tu posición…')}</span><button class="btn sm" data-a="gpsOff">Apagar GPS</button>`:`<button class="btn sm" data-a="gpsOn">Activar GPS</button>`}</div>`;
  const mi=document.getElementById('mapInfo');if(mi&&mi.innerHTML!==info)mi.innerHTML=info;
  if(!MAP.lay||!window.L)return;MAP.lay.clearLayers();
  const dot=(ll,cls,txt)=>L.marker(ll,{icon:L.divIcon({className:'mk '+cls,html:txt,iconSize:[26,26],iconAnchor:[13,13]}),interactive:false,keyboard:false}).addTo(MAP.lay);
  if(g.f)dot(g.f,'mk-f','E');if(g.b)dot(g.b,'mk-b','F');if(g.c)dot(g.c,'mk-c','C');
  if(me){L.circle(me,{radius:GPS.pos.acc,weight:1,color:'#2b7bff',fillOpacity:.12,interactive:false}).addTo(MAP.lay);dot(me,'mk-me','')}
  if(MAP.mode==='medir'&&MAP.meas){const line=[me,MAP.meas,g.c].filter(Boolean);if(line.length>1)L.polyline(line,{color:'#fff',weight:3,dashArray:'6 6',interactive:false}).addTo(MAP.lay);dot(MAP.meas,'mk-x','+')}}

function gpsAct(a,d){const r=S.playId&&S.rounds[S.playId];
  switch(a){
  case 'gpsOn':GPS.on=true;GPS.err='';GPS.help=false;LS.set('golf:gps',1);gpsUnwatch();gpsAfter();gpsTick(true);return;
  case 'gpsOff':GPS.on=false;GPS.pos=null;GPS.err='';LS.set('golf:gps',0);gpsUnwatch();gpsTick(true);return;
  case 'gpsHelp':GPS.help=!GPS.help;gpsTick(true);return;
  case 'mapOpen':mapOpen();return;case 'mapClose':mapClose();return;
  case 'mapMode':MAP.mode=d.v;MAP.meas=null;mapPaint();return;
  case 'mapHole':{if(!r)return;const i=r.list.indexOf(MAP.n)+Number(d.v);if(i<0||i>=r.list.length)return;MAP.n=r.list[i];const g=greenPts(r,MAP.n);MAP.mode=g&&g.c?'medir':'c';MAP.meas=null;mapPaint();mapCenter(false);return}
  case 'mapHere':{const me=myLL();if(!r||!me)return;mapTap(me);return}
  case 'mapClear':if(!r)return;setGreenPt(r,MAP.n,MAP.mode,null);toast(GPS_K[MAP.mode]+' borrado');mapPaint();return}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;if(/^(gps|map)/.test(a))gpsAct(a,b.dataset)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&MAP.open)mapClose()});
