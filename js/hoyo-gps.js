// Mi golf · Mapa del hoyo: punto de objetivo arrastrable, arcos de distancia, layup y obstáculos (agua y búnkeres)
'use strict';
/* Origen de las medidas: tú, si estás en el hoyo (a menos de 650 m del green); si no, la salida (para preparar el hoyo en casa). */
function hgOrigin(r,n,g,me){if(me&&g.c&&hav(me,g.c)<650)return{ll:me,me:true};const t=teeOf(r,n);return t?{ll:t,me:false}:null}
const hgFlag=(r,n,g)=>pinLL(r,n)||g.c;
/* Punto a «m» metros de «a» en la dirección de «a» a «b» */
function hgAlong(a,b,m){const v=toXY(a,b),L=Math.hypot(v[0],v[1])||1;return fromXY(a,v[0]/L*m,v[1]/L*m)}
const HG_W=['PW','48','50','52','54','56','58','60'];
/* Wedge con el que quieres que te quede el siguiente golpe en un layup (por defecto, el PW) */
function hgLeaveClub(){const w=HG_W.filter(c=>S.bag.includes(c)),p=S.prof&&S.prof.layC;return w.includes(p)?p:w.includes('PW')?'PW':w[0]||null}
/* Palos para pegar desde aquí: sin putter, y sin driver si no estás en la salida */
function hgClubs(fromTee){return S.bag.filter(c=>c!=='P'&&c!=='Pt'&&(fromTee||c!=='Dr'))}
function hgNearest(D,fromTee){let best=null,bd=1e9;for(const c of hgClubs(fromTee)){const v=clubM(c),df=Math.abs(v-D);if(df<bd){bd=df;best=c}}return best}
/* Layup: si no llegas al green, dónde dejarla para que te quede un golpe completo con tu wedge */
function hgLayup(r,n,O,F){const t=teeOf(r,n),fromTee=!O.me||(t&&hav(O.ll,t)<30),D=hav(O.ll,F);
  const cl=hgClubs(fromTee);if(!cl.length)return null;const reach=Math.max(...cl.map(clubM));if(D<=reach+10)return null;
  const lc=hgLeaveClub();if(!lc)return null;let leave=clubM(lc),lay=D-leave,max=false;if(lay<30)return null;
  if(lay>reach){lay=reach;leave=D-reach;max=true}
  const target=hgAlong(O.ll,F,lay);return{D,reach,lc,leave:hav(target,F),lay:hav(O.ll,target),max,club:hgNearest(lay,fromTee),target,fromTee}}
/* Estado del modo Medir: origen, bandera, objetivo (el tuyo o el del layup) */
function hgState(r,n,g,me){if(!g.c)return null;const O=hgOrigin(r,n,g,me);if(!O)return null;const F=hgFlag(r,n,g),lp=hgLayup(r,n,O,F);
  let T=MAP.meas,auto=false,giro=false;
  /* Hoyo con dogleg: mientras no hayas pasado el giro, se mide hasta él y desde él al green */
  if(!T&&g.v&&MAP.measOffN!==n&&hav(O.ll,F)>hav(g.v,F)+25&&hav(O.ll,g.v)>15){T=g.v;auto=true;giro=true}
  if(!T&&lp&&MAP.measOffN!==n){T=lp.target;auto=true}
  return{O,F,D:giro?hav(O.ll,g.v)+hav(g.v,F):hav(O.ll,F),lp:giro?null:lp,T,auto,giro}}

/* ---------- Obstáculos ----------
   Se guardan en el campo: course.haz = [{id, t:'w' (agua), 'b' (búnker) u 'o' (fuera de límites), p:[[lat,lon],…], src:'osm', 'man' o 'cl'}].
   Agua y búnkeres son contornos cerrados; fuera de límites es una línea abierta (las estacas blancas).
   Un fuera de límites interno (regla local) lleva hs:[hoyos]: solo cuenta jugando esos hoyos; en los demás se ve en gris y no avisa. 'cl' = propuesta preparada con la foto aérea.
   Los de OpenStreetMap que quites se recuerdan en course.hazOff para no volver a traerlos al descargar otra vez. */
const hgHaz=c=>c&&Array.isArray(c.haz)?c.haz:[];
const HZ_N={w:'Agua',b:'Búnker',o:'Fuera de límites'};
const hzMin=t=>t==='o'?2:3;
function hgSave(c){c.updatedAt=Date.now();c._dirty=true;queueSave('courses',c.id,300)}
/* Bordes con un punto cada 4 m, para que un lago con pocos vértices se mida bien */
function hgDense(p,open){const out=[];for(let i=0;i<p.length-(open?1:0);i++){const a=p[i],b=p[(i+1)%p.length],d=hav(a,b),k=Math.max(1,Math.ceil(d/4));for(let j=0;j<k;j++)out.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k])}if(open&&p.length)out.push(p[p.length-1]);return out}
/* Obstáculos por delante, en un pasillo alrededor de la línea a la bandera que se abre con la distancia.
   Llegar: metros hasta el primer borde; pasar: hasta el último. */
const hzFor=(h,n)=>!h.hs||!h.hs.length||n==null||h.hs.includes(+n);
function hgAhead(c,O,F,n){const H=hgHaz(c).filter(h=>hzFor(h,n));if(!H.length)return[];const D=hav(O,F),v=toXY(O,F),L=Math.hypot(v[0],v[1])||1,ux=v[0]/L,uy=v[1]/L,out=[];
  for(const h of H){if(!h.p||h.p.length<hzMin(h.t))continue;let lo=1e9,hi=-1e9,qs=0,k=0;
    for(const p of hgDense(h.p,h.t==='o')){const w=toXY(O,p),t=w[0]*ux+w[1]*uy,q=w[0]*uy-w[1]*ux;if(t>10&&t<D+15&&Math.abs(q)<22+.1*t){lo=Math.min(lo,t);hi=Math.max(hi,t);qs+=q;k++}}
    if(k&&hi>20)out.push({h,lo,hi,q:qs/k})}
  return out.sort((a,b)=>a.lo-b.lo).slice(0,4)}
const hgSide=q=>q<-8?'izquierda':q>8?'derecha':'en medio';
function hgInPoly(ll,p){const o=p[0],P=p.map(x=>toXY(o,x)),q=toXY(o,ll);let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])ins=!ins}return ins}
/* Metros de un punto a una línea abierta (para tocar las de fuera de límites) */
function hgLineD(ll,p){let best=1e9;for(let i=0;i<p.length-1;i++){const a=toXY(ll,p[i]),b=toXY(ll,p[i+1]),dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/L2));best=Math.min(best,Math.hypot(a[0]+dx*t,a[1]+dy*t))}return best}
/* Rectángulo del campo: greenes y salidas marcados o, si no hay, alrededor de su ubicación */
function hgBbox(c){const P=[];const gp=c.gps||{};for(const k in gp){const g=gp[k];['c','f','b','t'].forEach(x=>{if(g&&Array.isArray(g[x]))P.push(g[x])})}
  if(P.length<2){const l=c.loc||(LOC[c.id]&&LOC[c.id].c)||myLL();if(!l)return null;return[l[0]-.008,l[1]-.011,l[0]+.008,l[1]+.011]}
  const la=P.map(p=>p[0]),lo=P.map(p=>p[1]),pad=.0025;return[Math.min(...la)-pad,Math.min(...lo)-pad,Math.max(...la)+pad,Math.max(...lo)+pad]}
async function hgFetch(bb){const B=bb.join(','),q=`[out:json][timeout:25];(way["golf"~"^(bunker|water_hazard|lateral_water_hazard)$"](${B});way["natural"="water"](${B});way["water"](${B});relation["natural"="water"](${B});way["leisure"="golf_course"](${B});relation["leisure"="golf_course"](${B}););out body;>;out skel qt;`;
  for(const u of OVERPASS){try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
      const r=await fetch(u,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ctl.signal});clearTimeout(t);
      if(!r.ok)continue;const j=await r.json();if(j&&Array.isArray(j.elements))return j.elements}catch(e){}}
  return osmFetchApi(bb)}
function hgBuild(el,off){const node=new Map(),way=new Map();el.forEach(x=>{if(x.type==='node')node.set(x.id,[x.lat,x.lon]);else if(x.type==='way')way.set(x.id,x)});
  const pts=w=>(w.nodes||[]).map(id=>node.get(id)).filter(Boolean);
  const kind=tg=>!tg?null:tg.leisure==='golf_course'?'o':tg.golf==='bunker'?'b':/water_hazard/.test(tg.golf||'')||tg.natural==='water'||tg.water?'w':null;
  /* El límite del campo (leisure=golf_course) se guarda como línea de fuera de límites: cerrada, con más puntos */
  const out=[],add=(id,t,p)=>{if(off.includes(id))return;if(t!=='o'&&p.length>2&&p[0][0]===p[p.length-1][0]&&p[0][1]===p[p.length-1][1])p=p.slice(0,-1);if(p.length<3)return;
    const st=Math.ceil(p.length/(t==='o'?400:60));p=p.filter((x,i)=>i%st===0).map(x=>[+x[0].toFixed(6),+x[1].toFixed(6)]);out.push({id,t,p,src:'osm'})};
  for(const w of way.values()){const t=kind(w.tags);if(t)add('w'+w.id,t,pts(w))}
  el.filter(x=>x.type==='relation'&&kind(x.tags)).forEach(rl=>{const k=kind(rl.tags);(rl.members||[]).forEach(m=>{if(m.type==='way'&&m.role!=='inner'){const w=way.get(m.ref);if(w&&!kind(w.tags))add('w'+w.id,k,pts(w))}})});
  return out.slice(0,400)}
async function hgDownload(){const r=mapR(),c=courseOf(r);if(!c)return;const bb=hgBbox(c);if(!bb){toast('No sé dónde está el campo: marca antes algún green.');return}
  MAP.hzBusy=true;mapPaint();
  try{const el=await hgFetch(bb),off=c.hazOff||[],got=hgBuild(el||[],off);c.haz=hgHaz(c).filter(h=>h.src!=='osm').concat(got);hgSave(c);
    const w=got.filter(h=>h.t==='w').length,o=got.filter(h=>h.t==='o').length,b=got.length-w-o;toast(got.length?`OpenStreetMap: ${w} de agua, ${b} búnkeres${o?' y el límite del campo como fuera de límites':' (el límite del campo no está dibujado)'}. Revísalos con la foto.`:'En OpenStreetMap no hay agua, búnkeres ni límite dibujados en este campo. Puedes dibujarlos tú.')}
  catch(e){toast('No se ha podido leer OpenStreetMap. Prueba otra vez en un rato.')}
  MAP.hzBusy=false;mapPaint()}

/* ---------- Dibujo en el mapa ---------- */
function hgDrawHaz(r){const c=courseOf(r);for(const h of hgHaz(c)){const sel=MAP.mode==='obs'&&MAP.hzSel===h.id,w=h.t==='w';
    if(h.t==='o'){if(h.p&&h.p.length>1){const on=hzFor(h,MAP.n);L.polyline(h.p,{color:'#000',weight:sel?7:5,opacity:on?.35:.15,interactive:false}).addTo(MAP.lay);L.polyline(h.p,{color:sel?'#ff5b4f':on?'#fff':'#9aa',weight:sel?4:3,opacity:on?1:.55,dashArray:on?'7 6':'2 7',interactive:false}).addTo(MAP.lay)}continue}
    L.polygon(h.p,{color:sel?'#ff5b4f':w?'#5cc8ff':'#f5e6b8',weight:sel?3:w?2:1.5,fillColor:w?'#5cc8ff':'#f5e6b8',fillOpacity:sel?.35:w?.16:.2,interactive:false}).addTo(MAP.lay)}
  {const h=MAP.mode==='obs'&&!MAP.hzDraw&&MAP.hzSel&&hgHaz(c).find(x=>x.id===MAP.hzSel);if(h&&h.p)hgVtx(c,h)}
  const d=MAP.hzDraw;if(MAP.mode==='obs'&&d&&d.pts.length){const col=d.t==='w'?'#5cc8ff':d.t==='o'?'#ffffff':'#f5e6b8';
    L.polyline(d.pts.length>2&&d.t!=='o'?d.pts.concat([d.pts[0]]):d.pts,{color:col,weight:3,dashArray:'5 5',interactive:false}).addTo(MAP.lay);
    d.pts.forEach(p=>L.circleMarker(p,{radius:5,color:'#fff',weight:2,fillColor:col,fillOpacity:1,interactive:false}).addTo(MAP.lay))}}
/* Editar un obstáculo seleccionado. En el móvil arrastrar un punto pequeño es difícil, así que se hace en dos toques:
   toca un punto (se pone rojo) y luego toca en el mapa dónde debe ir. Los puntos de en medio añaden uno nuevo.
   En el ordenador también se pueden arrastrar. Si era de OpenStreetMap pasa a ser tuyo (y el original no vuelve al descargar). */
function hgEdit(c,id,fn){let nid=id;c.haz=hgHaz(c).map(x=>{if(x.id!==id)return x;const y=Object.assign({},x,{p:x.p.map(q=>q.slice())});fn(y.p);
    if(y.src==='osm'){c.hazOff=(c.hazOff||[]).concat([x.id]);y.src='man';y.id=nid='m'+Date.now().toString(36)}return y});hgSave(c);MAP.hzSel=nid}
function hgVtx(c,h){const open=h.t==='o',P=h.p,N=P.length,r6=v=>[+v.lat.toFixed(6),+v.lng.toFixed(6)],act=MAP.hzV;
  const ic=(cls)=>L.divIcon({className:'hzv '+cls,html:'<i></i>',iconSize:[30,30],iconAnchor:[15,15]});
  /* Con un punto elegido solo se ve ese: así el siguiente toque cae en el mapa y no en otro punto */
  if(act!=null&&P[act]){const m=L.marker(P[act],{icon:ic('act'),draggable:true,keyboard:false,autoPan:false,zIndexOffset:1000}).addTo(MAP.lay);
    m.on('click',()=>{MAP.hzV=null;mapPaint()});m.on('dragstart',()=>{MAP.dragging=true});
    m.on('dragend',e=>{MAP.dragging=false;const v=r6(e.target.getLatLng());hgEdit(c,h.id,q=>{q[act]=v});MAP.hzV=null;mapPaint()});return}
  const lp=q=>MAP.m.latLngToLayerPoint(q);
  for(let i=0;i<N-(open?1:0);i++){const a=P[i],b=P[(i+1)%N],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(lp(a).distanceTo(lp(b))<46)continue;  /* solo donde hay sitio para el dedo (acerca el mapa para ver más) */
    const m=L.marker(mid,{icon:ic('mid'),draggable:true,keyboard:false,autoPan:false}).addTo(MAP.lay);
    m.on('click',()=>{hgEdit(c,h.id,q=>{q.splice(i+1,0,mid.map(z=>+z.toFixed(6)))});MAP.hzV=i+1;mapPaint()});
    m.on('dragstart',()=>{MAP.dragging=true});
    m.on('dragend',e=>{MAP.dragging=false;const v=r6(e.target.getLatLng());hgEdit(c,h.id,q=>{q.splice(i+1,0,v)});MAP.hzV=null;mapPaint()})}
  P.forEach((p,i)=>{const m=L.marker(p,{icon:ic(i===act?'act':''),draggable:true,keyboard:false,autoPan:false,zIndexOffset:i===act?1000:500}).addTo(MAP.lay);
    m.on('click',()=>{MAP.hzV=MAP.hzV===i?null:i;mapPaint()});
    m.on('dragstart',()=>{MAP.dragging=true});
    m.on('dragend',e=>{MAP.dragging=false;const v=r6(e.target.getLatLng());hgEdit(c,h.id,q=>{q[i]=v});MAP.hzV=null;mapPaint()})})}
/* Arcos de 100, 150, 200 y 250 (en tus unidades) desde el origen, solo los que quedan antes de la bandera */
function hgArcs(O,F){const K=uK(),b=brg(O,F),D=hav(O,F);
  for(const v of [100,150,200,250]){const R=v/K;if(R<40||R>D-15)continue;const pts=[];for(let a=-28;a<=28;a+=4){const t=(b+a)*Math.PI/180;pts.push(fromXY(O,Math.sin(t)*R,Math.cos(t)*R))}
    L.polyline(pts,{color:'#fff',weight:1.5,opacity:.75,dashArray:'3 6',interactive:false}).addTo(MAP.lay);
    L.marker(pts[pts.length-1],{icon:L.divIcon({className:'arcl',html:String(v),iconSize:[34,16],iconAnchor:[-2,8]}),interactive:false,keyboard:false}).addTo(MAP.lay)}}
/* Modo Medir: arcos, líneas con metros y el objetivo, que se arrastra con el dedo */
function hgDrawMedir(r,n,g,me){const st=hgState(r,n,g,me);if(!st)return false;const{O,F,T}=st,lab=(a,b)=>m0(hav(a,b))+' m';
  hgArcs(O.ll,F);
  const ln=(pts,solid)=>{const pl=L.polyline(pts,{color:'#fff',weight:3,opacity:.9,dashArray:solid?null:'6 6',interactive:false}).addTo(MAP.lay);pl.bindTooltip(lab(pts[0],pts[1]),{permanent:true,direction:'center',className:'mt'});return pl};
  if(!T){ln([O.ll,F],true);if(!O.me)L.marker(O.ll,{icon:L.divIcon({className:'mk mk-o',html:'',iconSize:[14,14],iconAnchor:[7,7]}),interactive:false,keyboard:false}).addTo(MAP.lay);return true}
  const la=ln([O.ll,T]),lb=ln([T,F]);
  const tm=L.marker(T,{icon:L.divIcon({className:'mk-tgt',html:'<i></i>',iconSize:[40,40],iconAnchor:[20,20]}),draggable:true,keyboard:false,autoPan:true,title:'Objetivo: arrástralo'}).addTo(MAP.lay);
  const upd=(pl,a,b)=>{pl.setLatLngs([a,b]);pl.setTooltipContent(lab(a,b));pl.openTooltip()};
  tm.on('dragstart',()=>{MAP.dragging=true;MAP.follow=false;mapFolBtn()});
  tm.on('drag',e=>{const p=e.target.getLatLng(),ll=[p.lat,p.lng];upd(la,O.ll,ll);upd(lb,ll,F)});
  tm.on('dragend',e=>{const p=e.target.getLatLng();MAP.dragging=false;MAP.meas=[+p.lat.toFixed(6),+p.lng.toFixed(6)];mapPaint()});
  if(!O.me)L.marker(O.ll,{icon:L.divIcon({className:'mk mk-o',html:'',iconSize:[14,14],iconAnchor:[7,7]}),interactive:false,keyboard:false}).addTo(MAP.lay);
  return true}

/* ---------- Textos del panel ---------- */
function hgInfoMedir(r,n,g,me){const st=hgState(r,n,g,me);if(!st)return null;const{O,F,T,lp,auto,giro}=st,c=courseOf(r),pin=!!pinLL(r,n);
  let s='';
  {const ti=O.me?null:teeInfo(r,n),nm=ti&&(ti.name||(ti.k==='mirror'||ti.k==='est'?teeName(r):null)),T0=((c&&c.tees)||[]).find(t=>t.name===nm);
   s+=`<p class="hgfrom">${O.me?'<span>Desde tu posición</span>':nm?`<i style="background:${T0?teeCol(T0):'#888'}"></i><span>Desde las barras</span> <b class="notr">${esc(nm)}</b>`:'<span>Desde la salida</span>'}${!O.me&&!myLL()?' <span class="mut">· en el campo, activa el GPS y se mide desde donde estés</span>':''}</p>`}
  if(T&&giro)s+=`<p><span>${O.me?'Hasta el giro':'De la salida al giro'}:</span> <b>${m0(hav(O.ll,T))} m</b> · <span>${pin?'Del giro a la bandera':'Del giro al centro'}:</span> <b>${m0(hav(T,F))} m</b> · <span>Total por la calle:</span> <b>${m0(st.D)} m</b></p>`;
  else if(T)s+=`<p><span>${O.me?'Hasta el punto':'De la salida al punto'}:</span> <b>${m0(hav(O.ll,T))} m</b> · <span>${pin?'Del punto a la bandera':'Del punto al centro'}:</span> <b>${m0(hav(T,F))} m</b> <button class="link inl" data-a="mapMeasOff">Quitar</button></p>`;
  else s+=`<p><span>${O.me?(pin?'Hasta la bandera':'Hasta el centro'):(pin?'De la salida a la bandera':'De la salida al centro')}:</span> <b>${m0(st.D)} m</b></p>`;
  if(lp){const ws=HG_W.filter(x=>S.bag.includes(x));
    s+=`<div class="hgbox"><p>${lp.max?`<span>No llegas. Con tu palo más largo</span> (<b>${esc(clubLab(lp.club))}</b>, <b>${m0(lp.lay)} m</b>) <span>te quedan</span> <b>${m0(lp.leave)} m</b>.`:`<span>Layup a</span> <b>${m0(lp.lay)} m</b> (<b>${esc(clubLab(lp.club))}</b>)<span>: te deja</span> <b>${m0(lp.leave)} m</b> <span>para tu</span> <b>${esc(clubLab(lp.lc))}</b>.`}</p>
      ${ws.length>1?`<p class="hgh">¿Con qué wedge quieres pegar el siguiente golpe? Entre paréntesis, tu distancia con cada uno.</p><div class="hgw" role="group" aria-label="Wedge para el siguiente golpe">${ws.map(x=>`<button class="btn sm" data-a="mapHzLeave" data-v="${esc(x)}" aria-pressed="${x===lp.lc}">${esc(clubLab(x))} (${dU(clubM(x))} ${uL()})</button>`).join('')}</div>`:''}
      ${!auto?`<button class="link inl" data-a="mapHzLay">Poner el objetivo en el layup</button>`:''}</div>`}
  const A=giro?(()=>{const k=hav(O.ll,T),seen=new Set();return hgAhead(c,O.ll,T,n).concat(hgAhead(c,T,F,n).map(a=>Object.assign({},a,{lo:a.lo+k,hi:a.hi+k}))).filter(a=>!seen.has(a.h.id)&&seen.add(a.h.id)).sort((x,y)=>x.lo-y.lo).slice(0,5)})():hgAhead(c,O.ll,F,n);
  if(A.length)s+=`<div class="hgbox"><p class="hgz hgh"><span></span><span>Obstáculos por delante</span><span>llegar / pasar</span></p>${A.map(a=>`<p class="hgz"><i class="hz-${a.h.t}" aria-hidden="true"></i><span>${HZ_N[a.h.t]}, ${hgSide(a.q)}</span><span><b>${dU(a.lo)}</b> / <b>${m0(a.hi)} m</b></span></p>`).join('')}</div>`;
  else if(!hgHaz(c).length)s+=`<p class="hint">Sin agua ni búnkeres en este campo. Añádelos en «Obstáculos».</p>`;
  if(!O.me){const ti=teeInfo(r,n);if(ti&&ti.k==='est')s+=`<p class="note sm">Salida estimada con los metros de la tarjeta (S?). Márcala en «Salida» para que las distancias sean exactas.</p>`;else if(ti&&(ti.k==='other'||ti.k==='old'||ti.k==='mirror')&&ti.k!=='own'&&ti.name!==teeName(r))s+=`<p class="hint">${ti.k==='mirror'?'Salida del hoyo '+(n-9)+', que mide lo mismo.':ti.k==='other'?'Salida de las barras '+esc(ti.name)+': las tuyas aún no están marcadas.':'Salida marcada sin barras.'}</p>`}
  s+=`<p class="hint">${T?'Arrastra el círculo blanco o toca otro sitio del mapa.':'Toca el mapa para poner un objetivo y arrástralo.'} Distancias en línea recta.</p>`;
  if(T&&O.me&&!MAP.r)s+=`<div class="mrow"><button class="btn sm" data-a="mapShotHere">Poner aquí ${(()=>{const hh=r.holes[n]||{shots:[]},k=shotTarget(hh);return k===0?'la salida':'el golpe '+(k+1)})()}</button></div>`;
  return s}
function hgInfoObs(r){const c=courseOf(r),H=hgHaz(c),w=H.filter(h=>h.t==='w').length,o=H.filter(h=>h.t==='o').length,b=H.length-w-o,d=MAP.hzDraw,sel=MAP.hzSel&&H.find(h=>h.id===MAP.hzSel);
  if(d)return `<p>${d.t==='o'?'Toca la línea de las estacas blancas punto a punto, de un extremo al otro':'Toca el borde '+(d.t==='w'?'del agua':'del búnker')+' punto a punto, dando la vuelta'} (${d.pts.length} ${d.pts.length===1?'punto':'puntos'}).</p>
    <div class="mrow"><button class="btn sm pri" data-a="mapHzEnd"${d.pts.length<hzMin(d.t)?' disabled':''}>Terminar</button><button class="btn sm" data-a="mapHzUndo"${d.pts.length?'':' disabled'}>Quitar el último punto</button><button class="btn sm" data-a="mapHzCancel">Cancelar</button></div>`;
  if(sel&&MAP.hzV!=null&&sel.p[MAP.hzV])return `<p><b>Punto ${MAP.hzV+1} de ${sel.p.length}</b> seleccionado (en rojo). Toca en el mapa dónde debe ir.</p>
    <div class="mrow"><button class="btn sm danger" data-a="mapHzVDel"${sel.p.length<=hzMin(sel.t)+(sel.t==='o'?0:1)?' disabled':''}>Quitar este punto</button><button class="btn sm" data-a="mapHzVOff">Cancelar</button></div>`;
  if(sel){const n=MAP.n,hs=sel.hs&&sel.hs.length?sel.hs:null;
    const sc=sel.t!=='o'?'':`<p>${hs?`<b>Fuera de límites interno</b>: solo cuenta jugando ${hs.length>1?'los hoyos':'el hoyo'} <b>${hs.join(', ')}</b>. En los demás hoyos se ve en gris y no avisa.`:'Cuenta como fuera de límites en <b>todos los hoyos</b>. Si es un fuera de límites interno (solo para un hoyo), dilo aquí:'}</p>
    <div class="mrow">${!hs?`<button class="btn sm" data-a="mapHzHs" data-v="only">Solo para el hoyo ${n}</button>`:hs.includes(n)?(hs.length>1?`<button class="btn sm" data-a="mapHzHs" data-v="rem">Quitar el hoyo ${n}</button>`:''):`<button class="btn sm" data-a="mapHzHs" data-v="add">Añadir el hoyo ${n}</button>`}${hs?`<button class="btn sm" data-a="mapHzHs" data-v="all">Para todos los hoyos</button>`:''}</div>`;
    return `<p><b>${HZ_N[sel.t]}</b>${sel.nm?' ('+esc(sel.nm)+')':''} ${sel.src==='osm'?'de OpenStreetMap':sel.src==='cl'?'de la propuesta (foto aérea): compruébalo':'dibujado a mano'}.</p>${sc}
    <div class="mrow">${sel.t==='o'?'':`<button class="btn sm" data-a="mapHzType">${sel.t==='w'?'Es un búnker':'Es agua'}</button>`}<button class="btn sm danger" data-a="mapHzDel">Quitar</button><button class="btn sm" data-a="mapHzSelOff">Listo</button></div>
    <p class="hint">Para ajustarlo: toca uno de sus puntos blancos (se pone rojo) y luego toca en el mapa dónde debe ir. Los puntos pequeños de en medio añaden un punto nuevo.</p>`}
  const oc=H.filter(h=>h.t==='o'&&h.src==='cl').length;
  return `${typeof trzBox==='function'?trzBox(c):''}${oc?`<div class="hgbox"><p>Hay ${oc} ${oc===1?'línea':'líneas'} de fuera de límites de la propuesta: son poco fiables. Quítalas y usa el límite del campo de OpenStreetMap o dibuja las tuyas.</p><div class="mrow"><button class="btn sm" data-a="mapHzClOb">Quitar las de la propuesta</button></div></div>`:''}<p>${H.length?`En este campo: <b>${w}</b> ${w===1?'zona':'zonas'} de agua, <b>${b}</b> ${b===1?'búnker':'búnkeres'} y <b>${o}</b> ${o===1?'línea':'líneas'} de fuera de límites.`:'Este campo aún no tiene agua, búnkeres ni fuera de límites.'}</p>
    <div class="mrow"><button class="btn sm pri" data-a="mapHzGet"${MAP.hzBusy?' disabled':''}>${MAP.hzBusy?'Descargando…':H.some(h=>h.src==='osm')?'Volver a descargar':'Descargar de OpenStreetMap'}</button><button class="btn sm" data-a="mapHzNew" data-v="w">Dibujar agua</button><button class="btn sm" data-a="mapHzNew" data-v="b">Dibujar búnker</button><button class="btn sm" data-a="mapHzNew" data-v="o">Dibujar fuera de límites</button></div>
    <p class="hint">Toca un obstáculo para quitarlo o cambiarlo. Los de OpenStreetMap pueden faltar o estar mal: compruébalos con la foto.</p>`}
function hgTap(ll){const r=mapR(),c=courseOf(r);if(!c)return;const d=MAP.hzDraw;
  if(d){d.pts.push([+ll[0].toFixed(6),+ll[1].toFixed(6)]);mapPaint();return}
  if(MAP.hzSel&&MAP.hzV!=null){const i=MAP.hzV;MAP.hzV=null;hgEdit(c,MAP.hzSel,q=>{if(q[i])q[i]=[+ll[0].toFixed(6),+ll[1].toFixed(6)]});toast('Punto movido');mapPaint();return}
  MAP.hzV=null;const H=hgHaz(c).slice().reverse(),h=H.find(x=>x.t==='o'?x.p&&x.p.length>1&&hgLineD(ll,x.p)<8:x.p&&x.p.length>2&&hgInPoly(ll,x.p));MAP.hzSel=h?h.id:null;mapPaint()}
function hgAct(a,dt){const r=mapR(),c=courseOf(r);
  switch(a){
  case 'mapHzLeave':S.prof.layC=dt.v;S.bagAt=Date.now();queueSave('settings','main',300);MAP.meas=null;MAP.measOffN=null;mapPaint();return;
  case 'mapHzLay':MAP.meas=null;MAP.measOffN=null;mapPaint();return;
  case 'mapHzGet':hgDownload();return;
  case 'mapHzNew':MAP.hzSel=null;MAP.hzDraw={t:dt.v,pts:[]};mapPaint();return;
  case 'mapHzUndo':if(MAP.hzDraw)MAP.hzDraw.pts.pop();mapPaint();return;
  case 'mapHzCancel':MAP.hzDraw=null;mapPaint();return;
  case 'mapHzEnd':{const d=MAP.hzDraw;if(!c||!d||d.pts.length<hzMin(d.t))return;c.haz=hgHaz(c).concat([{id:'m'+Date.now().toString(36),t:d.t,p:d.pts,src:'man'}]);hgSave(c);MAP.hzDraw=null;toast(d.t==='w'?'Agua guardada':d.t==='o'?'Fuera de límites guardado':'Búnker guardado');mapPaint();return}
  case 'mapHzSelOff':MAP.hzSel=null;MAP.hzV=null;mapPaint();return;
  case 'mapHzVOff':MAP.hzV=null;mapPaint();return;
  case 'mapHzVDel':{if(!c||MAP.hzV==null)return;const i=MAP.hzV;MAP.hzV=null;hgEdit(c,MAP.hzSel,q=>{q.splice(i,1)});toast('Punto quitado');mapPaint();return}
  case 'mapHzHs':{if(!c)return;const h=hgHaz(c).find(x=>x.id===MAP.hzSel);if(!h||h.t!=='o')return;const n=+MAP.n;let hs=(h.hs||[]).slice();
    const v=dt.v;if(v==='only')hs=[n];else if(v==='add')hs=[...new Set(hs.concat(n))].sort((a,b)=>a-b);else if(v==='rem')hs=hs.filter(x=>x!==n);else hs=[];
    c.haz=hgHaz(c).map(x=>x.id===h.id?Object.assign({},x,{hs:hs.length?hs:undefined}):x);if(!hs.length)c.haz.forEach(x=>{if(x.id===h.id)delete x.hs});
    hgSave(c);toast(hs.length?`Fuera de límites solo para ${hs.length>1?'los hoyos':'el hoyo'} ${hs.join(', ')}`:'Fuera de límites para todos los hoyos');mapPaint();return}
  case 'mapHzClOb':{if(!c)return;const n0=hgHaz(c).length;c.haz=hgHaz(c).filter(h=>!(h.t==='o'&&h.src==='cl'));hgSave(c);MAP.hzSel=null;toast(`Quitadas ${n0-c.haz.length} líneas de la propuesta`);mapPaint();return}
  case 'mapHzTrz':case 'mapHzTrzOk':case 'mapHzTrzNo':case 'mapHzTrzUndo':if(typeof trzAct==='function')trzAct(a,c);return;
  case 'mapHzType':{const h=c&&hgHaz(c).find(x=>x.id===MAP.hzSel);if(!h)return;h.t=h.t==='w'?'b':'w';hgSave(c);mapPaint();return}
  case 'mapHzDel':{if(!c)return;const h=hgHaz(c).find(x=>x.id===MAP.hzSel);if(!h)return;c.haz=hgHaz(c).filter(x=>x!==h);if(h.src==='osm')c.hazOff=(c.hazOff||[]).concat([h.id]);hgSave(c);MAP.hzSel=null;toast('Quitado');mapPaint();return}}}
