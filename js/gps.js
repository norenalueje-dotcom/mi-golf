// Mi golf · GPS: distancias al green y mapa satélite para marcar greens y medir
'use strict';
/* Los puntos de cada green se guardan en el campo: course.gps[hoyo] = {c:[lat,lon], f:[…], b:[…]} (centro, entrada, fondo). */
const FAR_M=2000;
const GPS={far:0,on:LS.get('golf:gps')===1,id:null,pos:null,err:'',help:false,last:0,t:0};
const GPS_K={t:'Salida',v:'Giro',c:'Centro',f:'Entrada',b:'Fondo'};
const LEAF='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/';
const ROT='https://cdn.jsdelivr.net/npm/leaflet-rotate@0.6.2/dist/leaflet-rotate.js';
const ESRI='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
/* Ortofoto del PNOA (Instituto Geográfico Nacional): solo España, muy nítida y casi sin sombras. Se elige con el botón del mapa */
const PNOA='https://www.ign.es/wmts/pnoa-ma?request=GetTile&service=WMTS&version=1.0.0&layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&format=image/jpeg&tilematrix={z}&tilerow={y}&tilecol={x}';
const inSpain=ll=>!!ll&&((ll[0]>35.8&&ll[0]<43.9&&ll[1]>-9.5&&ll[1]<4.4)||(ll[0]>27.5&&ll[0]<29.5&&ll[1]>-18.3&&ll[1]<-13.3));
function mapBaseKey(){const k=LS.get('golf:mapsrc');if(k==='esri'||k==='pnoa')return k;const r=mapR(),g=r&&r.list.map(n=>greenPts(r,n)).find(x=>x&&x.c),l=r&&LOC[r.courseId];return inSpain(g?g.c:l?l.c:myLL())?'pnoa':'esri'}
function setMapBase(k){if(!MAP.m||!window.L)return;k=k||mapBaseKey();if(MAP.baseK===k&&MAP.base)return;if(MAP.base)MAP.m.removeLayer(MAP.base);
  MAP.base=k==='pnoa'?L.tileLayer(PNOA,{maxNativeZoom:19,maxZoom:21,attribution:'Ortofoto PNOA © Instituto Geográfico Nacional'}):L.tileLayer(ESRI,{maxNativeZoom:19,maxZoom:21,attribution:'Imágenes © Esri, Maxar, Earthstar Geographics'});
  MAP.base.addTo(MAP.m);MAP.baseK=k;mapLayBtns()}
function mapLayBtns(){const e=document.getElementById('mapLay');if(!e)return;const k=MAP.baseK,lt=!!LS.get('golf:maplight');
  e.innerHTML=`<button class="btn sm${k==='pnoa'?' on':''}" data-a="mapBase" data-v="pnoa" aria-pressed="${k==='pnoa'}">PNOA</button><button class="btn sm${k==='esri'?' on':''}" data-a="mapBase" data-v="esri" aria-pressed="${k==='esri'}">Esri</button><button class="btn sm${lt?' on':''}" data-a="mapLight" aria-pressed="${lt}">☀ Aclarar</button><button class="btn sm" data-a="mapApple" aria-label="Ver este sitio en Apple Maps">Apple ↗</button>`;
  const box=document.getElementById('lmap');if(box)box.classList.toggle('light',lt)}
const HOME={'rfeg-la-barganiza':[43.4405,-5.7515]};

function hav(a,b){const R=6371000,t=Math.PI/180,dLa=(b[0]-a[0])*t,dLo=(b[1]-a[1])*t;
  const x=Math.sin(dLa/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(x)))}
const courseOf=r=>r&&S.courses[r.courseId]||null;
/* Campos de 9 hoyos que se juegan dos veces: del 10 al 18 los greenes son los del 1 al 9 (la salida sí puede cambiar).
   Centro, entrada, fondo y medidas del green se leen y se guardan en el hoyo de la primera vuelta. */
const SAME9={'la-morgal':1},G9K=['c','f','b','dm','auto','seed'];
const same9=c=>!!(c&&(c.same9||SAME9[c.id]&&c.same9!==false)&&(c.n||(c.holes||[]).length)===18);
const gpsN=(c,n,k)=>same9(c)&&n>9&&(k==null||G9K.includes(k))?n-9:n;
function gpsHole(c,n){const gp=c&&c.gps;if(!gp)return null;const own=gp[n]||null;if(!same9(c)||n<=9)return own;const m=gp[n-9];if(!m)return own;
  const o=Object.assign({},own||{});for(const k of G9K){if(m[k]!=null)o[k]=m[k];else delete o[k]}return Object.keys(o).length?o:null}
function greenPts(r,n){return gpsHole(courseOf(r),n)}
/* Cuántos greenes tienen el centro marcado: para avisar de un vistazo si el campo ya sirve para el GPS */
function greensDone(c){const N=c&&(c.n||c.holes&&c.holes.length)||18;let k=0;for(let n=1;n<=N;n++){const g=gpsHole(c,n);if(g&&g.c)k++}return{k,N}}
function gpsTag(c){const{k,N}=greensDone(c);return k>=N?'<span class="gtag ok" title="Todos los greenes marcados">📍 GPS</span>':`<span class="gtag${k?' half':''}" title="Greenes marcados">📍 ${k}/${N}</span>`}
const myLL=()=>GPS.pos?[GPS.pos.lat,GPS.pos.lon]:null;
/* Distancias desde donde estás. Sin entrada/fondo marcados, se estiman con la profundidad del green de tu libro. */
function gpsDist(r,n,at){const g=greenPts(r,n),me=at||myLL();if(!g||!g.c||!me)return null;
  const c=hav(me,g.c),dm=gDims(n),half=dm?dm.d/2:null;
  const f=g.f?hav(me,g.f):half!=null?c-half:null,b=g.b?hav(me,g.b):half!=null?c+half:null;
  const h=r.holes[n],pd=h&&h.pin&&h.pin.d,pl=pinLL(r,n,me);let p=null;if(pl)p=hav(me,pl);else if(pd!=null&&f!=null){p=f+pd;if(b!=null)p=Math.min(p,b)}
  return{c,f,b,p,est:!(g.f&&g.b)}}
const dU=v=>v==null||!Number.isFinite(v)?'–':Math.round(v*uK());
const distBoxes=(d,g,old)=>`<span class="gpsd${old?' old':''}" aria-live="off"><span class="gd"><small>Entrada${!g.f?'≈':''}</small><b>${dU(d.f)}</b></span><span class="gd c"><small>Centro</small><b>${dU(d.c)}</b></span><span class="gd"><small>Fondo${!g.b?'≈':''}</small><b>${dU(d.b)}</b></span>${d.p!=null?`<span class="gd p"><small>Bandera≈</small><b>${dU(d.p)}</b></span>`:''}</span>`;
const m0=x=>x==null?'–':String(Math.max(0,Math.round(x)));

function gpsInner(r,n){
  if(!GPS.on)return `<button class="gpsbtn pri" data-a="gpsOn">Activar GPS</button><span class="gpsmsg">Distancias al green desde donde estás</span><button class="gpsbtn" data-a="mapOpen">Mapa</button>`;
  if(GPS.err==='denied')return `<button class="gpsmsg lnk" data-a="gpsHelp">Sin permiso de ubicación · ${GPS.help?'ocultar':'cómo activarlo'}</button><button class="gpsbtn" data-a="gpsOn">Reintentar</button><button class="gpsbtn" data-a="mapOpen">Mapa</button>
    ${GPS.help?`<p class="gpshelp">En el iPhone: Ajustes › Privacidad y seguridad › Localización › activada, y en Safari (o en «Sitios web de Safari») elige «Al usar la app». En la web, toca «aA» › Ajustes del sitio web › Ubicación › Permitir. Luego recarga la página.</p>`:''}`;
  const g=greenPts(r,n);
  if(!g||!g.c){const hh=r.holes[n],me=myLL();return (me&&hh&&hh.shots.length?`<button class="gpsbtn pri wide" data-a="gpsCtr">📍 Estoy en el green: marcar su centro</button>`:'')+`<span class="gpsmsg">Falta marcar el centro de este green</span><button class="gpsbtn${me&&hh&&hh.shots.length?'':' pri'}" data-a="mapOpen">Marcar</button>`}
  const d=gpsDist(r,n);
  /* Lejos del campo (en casa, de camino…): no tiene sentido medir; se deja de escuchar el GPS para no gastar batería */
  if(d&&d.c>FAR_M)return `<span class="gpsmsg">Estás a ${(d.c/1000).toFixed(d.c<10000?1:0).replace('.',',')} km del campo. Vuelvo a mirar al acercarte.</span><button class="gpsbtn" data-a="gpsOff">Apagar GPS</button>`;
  if(!d)return `<span class="gpsmsg">${esc(GPS.err||'Buscando tu posición…')}</span><button class="gpsbtn" data-a="mapOpen">Mapa</button>`;
  const acc=GPS.pos.acc,old=Date.now()-GPS.pos.t>15000,weak=acc>25,ago=Math.round((Date.now()-GPS.pos.t)/1000);
  return teeQBox(r,n)+(old?`<p class="gpsold">⚠️ Posición de hace ${ago<120?ago+' s':Math.round(ago/60)+' min'}: el GPS no se está actualizando y estas distancias pueden estar mal. <button class="link inl" data-a="gpsKick">Actualizar</button></p>`:'')+distBoxes(d,g,old)+`
   <button class="gpsbtn" data-a="mapOpen" aria-label="Abrir el mapa. Precisión del GPS ${Math.round(acc)} metros"><small class="${weak?'weak':''}">±${Math.round(acc)} m</small>Mapa</button>${shotRow(r,n,d)}`}
function gpsStrip(r,n){return `<div class="gpsb" id="gpsb">${gpsInner(r,n)}</div>`}
/* ---------- golpes con GPS ---------- */
/* El golpe al que se le pone la ubicación: el último si aún no tiene ni ubicación ni resultado; si no, uno nuevo */
function shotTarget(h){const L=h.shots[h.shots.length-1];return L&&!L.at&&!L.miss&&!L.pen?h.shots.length-1:h.shots.length}
/* Metros que recorrió el golpe i: de su ubicación a la del siguiente (o a la bola en green). Sin dato si hubo penalidad. */
function shotLen(h,i){const s=h.shots[i];if(!s||!s.at||s.pen)return null;const nx=h.shots[i+1];const to=nx?nx.at:h.gAt;return to?hav(s.at,to):null}
/* Último golpe sin «Bola en green»: se estima con la distancia a bandera desde donde pegaste, el primer putt y hacia dónde quedó (largo, corto, lado) */
function shotLenX(h,i){const L=shotLen(h,i);if(L!=null)return{m:L,est:false};const s=h.shots[i];
  if(!s||!s.at||s.pen||i!==h.shots.length-1||h.gAt||s.b==null)return null;const p=h.putts[0];if(typeof p!=='number')return null;
  const dir=s.miss==='O'?(s.gdir==='C'?'E':s.gdir):s.miss,c={N:1,S:-1,NE:.7071,NW:.7071,SE:-.7071,SW:-.7071,E:0,W:0}[dir];const m=c==null?s.b:Math.sqrt(Math.max(0,s.b*s.b+p*p+2*s.b*p*c));return{m,est:true,err:c==null?p:1}}
/* Último golpe sin «Bola en green» marcada: dónde quedó, aproximado, según lo que dijiste.
   Desde la bandera (o el centro del green), hacia donde dijiste (largo, corto, izquierda, derecha; en green, respecto a la bandera)
   y a la distancia del primer putt. Sin primer putt: en green, en la bandera; fuera, justo pasado el borde del green. */
const EST_DIR={N:[1,0],S:[-1,0],E:[0,1],W:[0,-1],NE:[.7071,.7071],NW:[.7071,-.7071],SE:[-.7071,.7071],SW:[-.7071,-.7071]};
function estEnd(r,n,i){const h=r&&r.holes[n],s=h&&h.shots[i];if(!s||!s.at||s.pen||i!==h.shots.length-1||h.gAt)return null;
  if(!s.holed&&(!s.miss||s.miss==='F'))return null;
  const g=greenPts(r,n);if(!g||!g.c)return null;const T=pinLL(r,n,s.at)||g.c;
  if(s.holed)return T;
  const v=toXY(s.at,T),L=Math.hypot(v[0],v[1]);if(L<3)return T;const u=[v[0]/L,v[1]/L],rt=[u[1],-u[0]];
  const on=s.miss==='O',dir=on?(s.gdir&&s.gdir!=='C'?s.gdir:null):s.miss,k=dir&&EST_DIR[dir];if(!k)return T;
  const p=h.putts[0];let d;if(typeof p==='number'&&p>0)d=p;
  else if(on)d=4;else{const dm=typeof gDimsR==="function"?gDimsR(r,n):null;const half=dm?(Math.abs(k[0])>Math.abs(k[1])?dm.d:dm.w)/2:12;d=half+5}
  return fromXY(T,(u[0]*k[0]+rt[0]*k[1])*d,(u[1]*k[0]+rt[1]*k[1])*d)}
/* Out: por dónde se fue, aproximado. Desde donde pegaste, en la dirección del hoyo girada según el fallo, a la distancia típica del palo. */
const CLUB_M={Dr:200,M3:180,M5:170,M7:160,H3:165,H4:160,H5:150,'4':150,'5':145,'6':140,'7':130,'8':120,'9':110,PW:100,'48':90,'50':85,'52':80,'54':70,'56':65,'58':55,'60':50};
/* Distancia típica del palo hoy: tu mediana equalizada (o la de la tabla) llevada a las condiciones de ahora */
/* Primero tus prácticas con launch monitor (solo golpes completos, medidos por radar); si no hay, tus golpes en el campo
   (al menos 5; ahí se mezclan golpes parciales y alguno mal apuntado); si no, la tabla general. */
function clubM(c){const P=typeof lmFull==='function'?lmFull(c):null,A=P==null&&typeof analyzeReal==='function'?analyzeReal():null;const d=P||A&&A[c]||CLUB_M[c]||150;return typeof wxDay==='function'?wxDay(c,d):d}
let _realC=null,_realT=0;function analyzeReal(){if(Date.now()-_realT<60000&&_realC)return _realC;const m={};
  for(const r of Object.values(S.rounds))for(const n of (r.list||[])){const h=r.holes[n];if(!h)continue;h.shots.forEach((x,i)=>{if(!x.club||x.nd||x.ns||lieAt(h.shots,i)==='recovery')return;const L=shotLen(h,i);if(L!=null&&L>20)(m[x.club]=m[x.club]||[]).push(typeof wxEq==='function'?wxEq(wxHoleCond(r,n),x.club,L):L)})}
  const out={};for(const k in m){if(m[k].length<5)continue;const a=m[k].sort((p,q)=>p-q);out[k]=a[Math.floor(a.length/2)]}_realC=out;_realT=Date.now();return out}
function obPoint(r,n,i){const h=r.holes[n],s=h&&h.shots[i];if(!s||!s.at||!s.pen||s.penT!=='ob')return null;const g=greenPts(r,n);if(!g||!g.c)return null;
  const off={N:0,NE:20,E:30,SE:40,S:0,SW:-40,W:-30,NW:-20,O:0,F:0}[s.miss]||0,lenF={N:1.1,S:.7,SE:.8,SW:.8}[s.miss]||1;
  const b=(brg(s.at,g.c)+off)*Math.PI/180,L=Math.min(hav(s.at,g.c)+40,clubM(s.club)*lenF);return fromXY(s.at,Math.sin(b)*L,Math.cos(b)*L)}
function placeShot(r,n,ll,acc){const h=ensureHole(r,n),i=shotTarget(h);if(i===h.shots.length)h.shots.push({});const s=h.shots[i];
  if(i===0&&(acc==null||acc<=12))teeAsk(r,n,ll);
  s.at=[+ll[0].toFixed(6),+ll[1].toFixed(6)];if(acc!=null)s.acc=Math.round(acc);else delete s.acc;
  const d=gpsDist(r,n,s.at);if(d){if(d.f!=null)s.e=Math.max(0,Math.round(d.f));s.b=Math.max(0,Math.round(d.p!=null?d.p:d.c));s.showD=true}
  touch(r);const prev=i>0?shotLen(h,i-1):null;
  toast(`${i===0?'Salida':'Golpe '+(i+1)}${d?': '+m0(d.p!=null?d.p:d.c)+' m a bandera':''}${prev!=null?' · el anterior recorrió '+m0(prev)+' m':''}`);return i}
/* Salida: nunca se cambia sola. Al marcar el primer golpe, si tus barras no tienen salida o la marcada está a más de 12 m,
   se pregunta si se guarda o se mueve a donde estás (a veces las barras no están en su sitio de siempre). */
const TEE_ASK_M=12;
function teeAsk(r,n,ll){const t=teeInfo(r,n),nm=teeName(r);let d=null,k='new';
  if(t&&(t.k==='own'||t.k==='old')){d=hav(t.ll,ll);if(d<=TEE_ASK_M){GPS.teeQ=null;return}k=t.k==='old'&&nm?'old':'move'}
  GPS.teeQ={rid:r.id,n,ll:[+ll[0].toFixed(6),+ll[1].toFixed(6)],name:nm,d,k}}
function teeQBox(r,n){const q=GPS.teeQ;if(!q||!r||q.rid!==r.id||q.n!==n)return '';const b=q.name?`de las barras <b>${esc(q.name)}</b>`:'';
  const txt=q.k==='new'?`¿Guardo aquí la salida ${b} del hoyo ${n}? Aún no estaba marcada.`:q.k==='old'?`Estás a <b>${m0(q.d)} m</b> de la salida marcada (sin barras). ¿Guardo aquí la salida ${b}?`:`Estás a <b>${m0(q.d)} m</b> de la salida marcada ${b}. ¿La muevo aquí?`;
  return `<div class="wandq teeq"><p>${txt}</p>${q.k==='new'?'':'<p class="hint">Di que no si hoy las barras están en otro sitio.</p>'}<div class="mrow"><button class="btn sm pri" data-a="gpsTeeYes">${q.k==='move'?'Sí, moverla aquí':'Sí, guardarla'}</button><button class="btn sm" data-a="gpsTeeNo">${q.k==='new'?'No':'No, hoy están en otro sitio'}</button></div></div>`}
function placeGreen(r,n,ll){const h=ensureHole(r,n);h.gAt=[+ll[0].toFixed(6),+ll[1].toFixed(6)];touch(r);const k=h.shots.length-1,len=shotLen(h,k);
  toast('Bola en green'+(len!=null?' · el golpe recorrió '+m0(len)+' m':''))}
function shotRow(r,n,d){const h=r.holes[n]||{shots:[]},i=shotTarget(h),near=d&&d.c<45,me=myLL();
  /* Cuánto has andado desde el último golpe marcado: para saber si ya estás cerca de la bola */
  let k=-1;for(let j=Math.min(i,h.shots.length)-1;j>=0;j--)if(h.shots[j]&&h.shots[j].at){k=j;break}
  const walk=k>=0&&me&&!(h.shots[k].pen&&h.shots[k].penT==='ob')?Math.round(hav(h.shots[k].at,me)):null;
  return `${walk!=null&&walk>=5?`<p class="gpswalk">Desde ${k===0?'la salida':'el golpe '+(k+1)}${h.shots[k].club?' ('+esc(clubLab(h.shots[k].club))+')':''}: <b>${walk} m</b></p>`:''}<div class="gpsrow"><button class="gpsbtn pri wide" data-a="gpsShot">📍 ${i===0?'Salida':'Golpe '+(i+1)} aquí</button>${near?'<button class="gpsbtn" data-a="gpsGreen">Bola en green</button>':''}</div>`}

function gpsPaint(){if(typeof PTR!=='undefined'&&PTR){clearTimeout(GPS.t);GPS.t=setTimeout(gpsPaint,300);return}const el=document.getElementById('gpsb'),r=S.playId&&S.rounds[S.playId];if(el&&r){const v=gpsInner(r,S.hole);if(el.innerHTML!==v)el.innerHTML=v}if(MAP.open){mapPaint();mapFollowTick()}}
function gpsTick(now){clearTimeout(GPS.t);const w=800-(Date.now()-GPS.last);if(now||w<=0){GPS.last=Date.now();gpsPaint()}else GPS.t=setTimeout(()=>{GPS.last=Date.now();gpsPaint()},w)}

function gpsWatch(){if(GPS.id!=null)return;if(!navigator.geolocation){GPS.err='Este navegador no da la ubicación';return}
  GPS.id=navigator.geolocation.watchPosition(p=>{GPS.pos={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy||0,t:Date.now()};GPS.err='';gpsFarCheck();gpsTick();if(typeof liveTick==='function')liveTick()},
    e=>{if(e.code===1){GPS.err='denied';gpsUnwatch()}else if(!GPS.pos)GPS.err=e.code===3?'Buscando señal…':'No se puede leer la ubicación';gpsTick(true)},
    {enableHighAccuracy:true,maximumAge:2000,timeout:20000})}
function gpsUnwatch(){if(GPS.id!=null&&navigator.geolocation)navigator.geolocation.clearWatch(GPS.id);GPS.id=null}
/* Solo se escucha el GPS con la pantalla del hoyo o el mapa a la vista, para no gastar batería */
/* Si estás a más de 2 km del green del hoyo, se para el GPS y se vuelve a mirar cada 3 minutos */
function gpsFarCheck(){const r=S.playId&&S.rounds[S.playId],g=r&&greenPts(r,S.hole);if(!g||!g.c||!GPS.pos)return;const far=hav([GPS.pos.lat,GPS.pos.lon],g.c)>FAR_M;
  if(far&&!MAP.open){GPS.far=Date.now();gpsUnwatch();clearTimeout(GPS.farT);GPS.farT=setTimeout(()=>{GPS.far=0;gpsAfter()},180000)}else GPS.far=0}
function gpsAfter(){if(typeof liveTick==='function')liveTick();const need=!GPS.far&&GPS.on&&document.visibilityState==='visible'&&(MAP.open||!!document.getElementById('gpsb'));if(need)gpsWatch();else gpsUnwatch()}
/* Al volver a la app, el iPhone a veces deja el GPS «dormido» sin avisar: se vuelve a pedir desde cero */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&GPS.id!=null)gpsUnwatch();gpsAfter()});
/* Vigilante: si se está escuchando el GPS pero no llega ninguna posición nueva en 15 s, se reinicia */
setInterval(()=>{if(GPS.id==null||!GPS.pos||document.visibilityState!=='visible')return;if(Date.now()-GPS.pos.t>15000&&Date.now()-(GPS.kick||0)>15000)gpsKick()},5000);
function gpsKick(cb){GPS.kick=Date.now();gpsUnwatch();gpsWatch();if(!navigator.geolocation)return cb&&cb(false);
  navigator.geolocation.getCurrentPosition(p=>{GPS.pos={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy||0,t:Date.now()};GPS.err='';gpsTick(true);cb&&cb(true)},()=>{cb&&cb(false)},{enableHighAccuracy:true,maximumAge:0,timeout:12000})}
const gpsOld=()=>!GPS.pos||Date.now()-GPS.pos.t>15000;

/* ---------- posición estimada de la bandera ---------- */
/* Eje del green: de la entrada al fondo si están marcados; si no, en la línea desde donde estás al centro.
   La bandera se coloca a sus metros desde la entrada y, si está a un lado, a sus metros del borde. */
const toXY=(o,p)=>[(p[1]-o[1])*111320*Math.cos(o[0]*Math.PI/180),(p[0]-o[0])*111320];
const fromXY=(o,x,y)=>[o[0]+y/111320,o[1]+x/(111320*Math.cos(o[0]*Math.PI/180))];
function pinLL(r,n,at){const g=greenPts(r,n),h=r.holes[n],pin=h&&h.pin;if(!g||!g.c||!pin||pin.d==null)return null;
  const dm=gDims(n);let me=at||myLL();if(!me||hav(me,g.c)<25)me=teeOf(r,n)||me;let ax,start,depth;
  if(g.f&&g.b){const v=toXY(g.f,g.b),L=Math.hypot(v[0],v[1]);if(L<3)return null;ax=[v[0]/L,v[1]/L];start=g.f;depth=L}
  else{const from=g.f||me;if(!from)return null;const v=toXY(from,g.c),L=Math.hypot(v[0],v[1]);if(L<5)return null;ax=[v[0]/L,v[1]/L];
    depth=dm?dm.d:null;if(g.f)start=g.f;else if(depth!=null)start=fromXY(g.c,-ax[0]*depth/2,-ax[1]*depth/2);else return null}
  const along=depth!=null?Math.min(pin.d,depth):pin.d;let x=ax[0]*along,y=ax[1]*along;
  if((pin.s==='I'||pin.s==='D')&&dm){const off=Math.max(0,dm.w/2-(pin.l!=null?pin.l:dm.w/4)),sg=pin.s==='I'?1:-1;x+=-ax[1]*off*sg;y+=ax[0]*off*sg}
  return fromXY(start,x,y)}

/* ---------- mapa satélite ---------- */
const MAP={open:false,n:1,mode:'medir',m:null,lay:null,meas:null,follow:true,lastFit:null,wake:null};
function loadLeaflet(){if(window.L)return Promise.resolve();if(loadLeaflet.p)return loadLeaflet.p;
  return loadLeaflet.p=new Promise((ok,ko)=>{const l=document.createElement('link');l.rel='stylesheet';l.href=LEAF+'leaflet.css';l.integrity='sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H';l.crossOrigin='anonymous';document.head.appendChild(l);
    const s=document.createElement('script');s.src=LEAF+'leaflet.js';s.integrity='sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH';s.crossOrigin='anonymous';s.onload=()=>{const q=document.createElement('script');q.src=ROT;q.integrity='sha384-AAtyl9JHQBqlnEErmUPpMUw8Jn8jnk9JO+Crbj5Kni3PWLGTkUWotBj9KQZ5cPIG';q.crossOrigin='anonymous';q.onload=()=>ok();q.onerror=()=>ok();document.head.appendChild(q)};s.onerror=()=>{loadLeaflet.p=null;s.remove();ko(new Error('leaflet'))};document.head.appendChild(s)})}
function mapEl(){let ov=document.getElementById('mapov');if(ov)return ov;ov=document.createElement('div');ov.id='mapov';ov.className='mapov';ov.hidden=true;
  ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Mapa del hoyo');
  ov.innerHTML=`<div class="mbar"><button class="btn sm" data-a="mapHole" data-v="-1" aria-label="Hoyo anterior">‹</button><b id="mapTitle"></b><button class="btn sm" data-a="mapHole" data-v="1" aria-label="Hoyo siguiente">›</button><button class="btn sm pri" data-a="mapClose">Cerrar</button></div>
   <div id="mapDist"></div><div class="mwrap"><div id="lmap"><p class="hint">Cargando el mapa…</p></div><button class="btn sm mfol" id="mapFol" data-a="mapFollow" hidden>Centrar en mí</button><button class="btn sm mfull" id="mapFull" data-a="mapFull" aria-label="Mapa a pantalla completa" title="Pantalla completa">⤢</button><div class="mlay" id="mapLay"></div></div>
   <div class="seg mseg" id="mapSeg"></div><div class="minfo" id="mapInfo"></div>`;
  document.body.appendChild(ov);return ov}
/* Mantener la pantalla encendida con el mapa abierto (si el navegador lo permite) */
async function wakeOn(){try{if(navigator.wakeLock&&!MAP.wake){MAP.wake=await navigator.wakeLock.request('screen');MAP.wake.addEventListener('release',()=>{MAP.wake=null})}}catch(e){}}
function wakeOff(){try{if(MAP.wake)MAP.wake.release()}catch(e){}MAP.wake=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&MAP.open)wakeOn()});
/* El mapa trabaja sobre la vuelta en juego o, desde Más › Campos, sobre un campo sin vuelta (para marcar greenes y salidas en casa) */
const mapR=()=>MAP.r||(S.playId&&S.rounds[S.playId])||null;
function courseMapRound(cid){const c=S.courses[cid];if(!c)return null;const N=c.n||c.holes.length||18;
  return{id:'__map',courseId:cid,list:range(1,N),holes:{},info:range(1,N).map(n=>({par:(c.holes[n-1]||{}).par||4,hcp:(c.holes[n-1]||{}).hcp??null,m:((c.tees[0]||{}).m||[])[n-1]??null})),tee:(c.tees[0]||{}).name||''}}
async function mapOpen(cid){MAP.r=cid?courseMapRound(cid):null;const r=mapR();if(!r)return;if(!courseOf(r)){toast('No encuentro el campo de esta vuelta');return}
  MAP.open=true;MAP.n=MAP.r?(r.list.find(n=>!(greenPts(r,n)||{}).c)||r.list[0]):S.hole;const g=greenPts(r,MAP.n);MAP.mode=g&&g.c?'medir':'c';MAP.meas=null;MAP.follow=true;MAP.lastFit=null;
  const ov=mapEl();ov.hidden=false;document.body.classList.add('noscroll');mapPaint();gpsAfter();wakeOn();
  try{await loadLeaflet()}catch(e){document.getElementById('lmap').innerHTML='<p class="hint">No se ha podido cargar el mapa. Revisa la conexión y vuelve a abrirlo.</p>';return}
  if(!MAP.open)return;
  if(!MAP.m){const box=document.getElementById('lmap');box.innerHTML='';
    MAP.m=L.map(box,{zoomControl:false,attributionControl:true,maxZoom:21,zoomSnap:0.25,rotate:true,bearing:0,rotateControl:false,touchRotate:false,shiftKeyRotate:false,pitchDrag:false});L.control.zoom({position:'bottomright'}).addTo(MAP.m);
    MAP.lay=L.layerGroup().addTo(MAP.m);MAP.m.on('click',e=>mapTap([e.latlng.lat,e.latlng.lng]));
    MAP.m.on('dragstart',()=>{MAP.follow=false;mapFolBtn()})}
  MAP.baseK=null;setMapBase();
  setTimeout(()=>{if(MAP.m){MAP.m.invalidateSize();mapCenter(true);mapPaint()}},30)}
function mapClose(){MAP.open=false;MAP.r=null;wakeOff();const ov=document.getElementById('mapov');if(ov)ov.hidden=true;document.body.classList.remove('noscroll');gpsAfter();softRender()}
function mapFolBtn(){const b=document.getElementById('mapFol');if(b)b.hidden=MAP.follow||!myLL()}
/* Encuadre: tú y el green del hoyo (si estás cerca); si no, el green */
/* Rumbo de un punto a otro (grados desde el norte, en sentido horario) */
function brg(a,b){const t=Math.PI/180,y=Math.sin((b[1]-a[1])*t)*Math.cos(b[0]*t),x=Math.cos(a[0]*t)*Math.sin(b[0]*t)-Math.sin(a[0]*t)*Math.cos(b[0]*t)*Math.cos((b[1]-a[1])*t);return(Math.atan2(y,x)/t+360)%360}
/* Hacia dónde se juega el hoyo: desde donde estás (en el campo), desde la salida marcada o desde el green anterior si cuadra con el largo del hoyo */
/* Salida: la que marques en el mapa o, si no, la que viene de serie en la guía del campo */
/* Salidas: cada hoyo guarda una por barras en gps[n].tt = {Amarillas:[lat,lon], Rojas:[…]} (gps[n].t = salida antigua sin barras).
   La que vale es la de las barras de la vuelta; si no está marcada: la antigua, la de otras barras, la del mismo hoyo de la
   primera vuelta (campos de 9 hoyos jugados dos veces, si los metros de la tarjeta coinciden) o, como último recurso, una
   estimada a los metros de la tarjeta desde el green, en la línea que viene del green anterior. */
function teeName(r){const c=courseOf(r),T=(c&&c.tees)||[];if(r&&r.tee&&T.some(t=>t.name===r.tee))return r.tee;const own=T.find(t=>typeof teeRating==='function'&&teeRating(t,S.prof.sex));return(own||T[0]||{}).name||null}
function teeMeters(r,n,name){const c=courseOf(r),t=((c&&c.tees)||[]).find(x=>x.name===name);const v=t&&Array.isArray(t.m)?t.m[n-1]:null;return v!=null?+v:(r.info&&(r.info[n-1]||{}).m)||null}
function teeInfo(r,n){const c=courseOf(r),gp=(c&&c.gps)||{},g=gp[n]||{},nm=teeName(r),G=guideOf(r);
  if(g.tt&&nm&&g.tt[nm])return{ll:g.tt[nm],k:'own',name:nm};if(g.t)return{ll:g.t,k:'old'};if(G&&G.t&&G.t[n])return{ll:G.t[n],k:'guide'};
  if(g.tt){const o=Object.keys(g.tt)[0];if(o)return{ll:g.tt[o],k:'other',name:o}}
  if(same9(c)&&n>9){const m=gp[n-9]||{},ll=(m.tt&&nm&&m.tt[nm])||m.t;const a=teeMeters(r,n,nm),b=teeMeters(r,n-9,nm);if(ll&&a&&b&&Math.abs(a-b)<=5)return{ll,k:'mirror'}}
  const gc=greenPts(r,n),pg=greenPts(r,n-1),len=teeMeters(r,n,nm);
  if(gc&&gc.c&&pg&&pg.c&&len){const d=hav(pg.c,gc.c);if(d>len*.6&&d<len*1.35){const v=toXY(gc.c,pg.c),L=Math.hypot(v[0],v[1])||1;return{ll:fromXY(gc.c,v[0]/L*len,v[1]/L*len),k:'est'}}}
  return null}
function teeOf(r,n){const t=teeInfo(r,n);return t?t.ll:null}
/* Guarda la salida de unas barras (sin barras en el campo: la salida antigua) */
function setTeePt(r,n,name,ll){const c=courseOf(r);if(!c)return;if(!name||!((c.tees||[]).some(t=>t.name===name))){setGreenPt(r,n,'t',ll);return}
  c.gps=c.gps&&typeof c.gps==='object'?c.gps:{};const g=c.gps[n]=c.gps[n]||{};g.tt=g.tt||{};
  if(ll)g.tt[name]=[+ll[0].toFixed(6),+ll[1].toFixed(6)];else delete g.tt[name];if(!Object.keys(g.tt).length)delete g.tt;
  if(ll&&g.t&&!g.tt)delete g.t;if(!Object.keys(g).length)delete c.gps[n];c.updatedAt=Date.now();c._dirty=true;queueSave('courses',c.id,300)}
const mapTeeSel=r=>MAP.teeSel&&((courseOf(r)||{}).tees||[]).some(t=>t.name===MAP.teeSel)?MAP.teeSel:teeName(r);
/* Hacia dónde se juega el hoyo. Base: de la salida al green (o desde el green anterior si cuadra con el largo del hoyo).
   En el campo, en cuanto estás por delante de la salida, se orienta desde donde estás. */
function holeDir(r,n){const g=greenPts(r,n)||{},me=myLL();if(!g.c)return null;
  let base=null;const t=teeOf(r,n);
  if(t)base={from:t,b:brg(t,g.c)};
  else{const pg=greenPts(r,n-1),len=(r.info[n-1]||{}).m;if(pg&&pg.c&&len){const d=hav(pg.c,g.c);if(d>len*.6&&d<len*1.35)base={from:pg.c,b:brg(pg.c,g.c)}}}
  if(me){const d=hav(me,g.c);if(d<=30)return{keep:true,base};const lim=Math.min(650,base?hav(base.from,g.c)+40:650);if(d<lim)return{from:me,b:brg(me,g.c),live:true}}
  return base}
const canRot=()=>MAP.m&&typeof MAP.m.setBearing==='function';
/* Leaflet-rotate: el rumbo del mapa gira la vista; para que la línea hacia el green quede vertical hay que girar al contrario */
function setDir(b,anim){if(!canRot())return;const cur=MAP.m.getBearing(),want=(360-b)%360;let df=Math.abs(((want-cur)%360+540)%360-180);if(df<4)return;MAP.m.setBearing(want)}
function frame(pts,anim){const sz=MAP.m.getSize(),lat=pts[0][0];let best=19;
  if(pts.length>1){let D=0;for(const a of pts)for(const b of pts)D=Math.max(D,hav(a,b));const mpp=Math.max(D,30)/Math.max(120,sz.y-110);best=Math.min(19,Math.log2(156543.03392*Math.cos(lat*Math.PI/180)/mpp))}
  const la=pts.map(p=>p[0]),lo=pts.map(p=>p[1]),c=[(Math.min(...la)+Math.max(...la))/2,(Math.min(...lo)+Math.max(...lo))/2];MAP.m.setView(c,best,{animate:!!anim})}
function mapCenter(first){const r=mapR();if(!r||!MAP.m)return;const n=MAP.n,g=greenPts(r,n)||{},me=myLL();
  if(g.c){const dir=holeDir(r,n),gp=[g.c,g.f,g.b].filter(Boolean);
    if(dir&&dir.keep){if(MAP.dirN!==n){setDir(dir.base?dir.base.b:0);MAP.dirN=n}MAP.lastFit=me;frame(gp.concat(me?[me]:[]),!first);return}
    setDir(dir?dir.b:0,!first);MAP.dirN=n;
    if(dir){MAP.lastFit=me||null;frame(gp.concat([dir.from]),!first)}else{MAP.lastFit=null;if(gp.length>1)frame(gp,!first);else MAP.m.setView(g.c,17.5,{animate:!first})}
    return}
  setDir(0);
  {const t=teeOf(r,n);if(t){MAP.m.setView(t,17,{animate:!first});return}}
  if(!first&&LOC[r.courseId]){MAP.locShown=null}
  if(me&&first&&!LOC[r.courseId]){MAP.m.setView(me,17);return}
  const prev=r.list.map(k=>greenPts(r,k)).filter(x=>x&&x.c).pop();
  if(!LOC[r.courseId]&&(prev||HOME[r.courseId])){if(first||!prev)MAP.m.setView(prev?prev.c:HOME[r.courseId],17);return}
  /* Campo sin nada marcado: se busca en OpenStreetMap por su nombre y se encuadra entero */
  const loc=LOC[r.courseId];
  if(loc){if(first||!MAP.locShown){MAP.locShown=r.courseId;const b=loc.bb;if(b&&Math.abs(b[1]-b[0])<.06&&Math.abs(b[3]-b[2])<.08)MAP.m.fitBounds([[b[0],b[2]],[b[1],b[3]]],{animate:false});else MAP.m.setView(loc.c,16)}return}
  if(first)MAP.m.setView(me||[40.4,-3.7],me?17:6);
  const c=courseOf(r);if(c&&!MAP.locBusy){MAP.locBusy=true;findCourse(c).then(v=>{MAP.locBusy=false;const R=mapR();if(v&&MAP.open&&MAP.m&&R&&R.courseId===c.id){MAP.locShown=null;setMapBase();mapCenter(true)}else if(!v&&MAP.open)toast('No encuentro el campo en el mapa: muévete hasta él con el dedo')})}}
const LOC=LS.get('golf:loc')||{};
async function findCourse(c){if(LOC[c.id])return LOC[c.id];if(Array.isArray(c.loc)&&c.loc.length===2){LOC[c.id]={c:c.loc,bb:[c.loc[0]-.006,c.loc[0]+.006,c.loc[1]-.008,c.loc[1]+.008]};return LOC[c.id]}
  const strip=s=>String(s||'').replace(/\b(real|club|de|golf|campo|municipal|c\.?g\.?)\b/gi,' ').replace(/\s+/g,' ').trim();
  const qs=[...new Set([c.name,c.club,'golf '+strip(c.club||c.name),'golf '+c.name].filter(x=>x&&x.replace(/golf/i,'').trim().length>2))];
  for(let k=0;k<qs.length;k++){if(k)await new Promise(ok=>setTimeout(ok,1100));
    try{const L=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=es&q='+encodeURIComponent(qs[k])).then(r=>r.json());
      const hit=L.find(x=>x.type==='golf_course')||L.find(x=>/golf/i.test(x.name||''));
      if(hit){const v={c:[+hit.lat,+hit.lon],bb:(hit.boundingbox||[]).map(Number)};LOC[c.id]=v;LS.set('golf:loc',LOC);return v}}catch(e){}}
  return null}
/* Al moverte, el mapa te sigue (salvo que lo hayas movido con el dedo) */
function mapFollowTick(){if(!MAP.open||!MAP.m||!MAP.follow||MAP.mode!=='medir')return;const me=myLL();if(!me)return;
  if(!MAP.lastFit||hav(me,MAP.lastFit)>8)mapCenter(false)}
function mapTap(ll){const r=mapR();if(!r)return;
  if(MAP.mode==='plan'){if(typeof planTap==='function')planTap(ll);return}
  if(MAP.mode==='obs'){if(typeof hgTap==='function')hgTap(ll);return}
  if(MAP.mode==='medir'){MAP.meas=ll;mapPaint();return}
  if(MAP.mode==='t'){setTeePt(r,MAP.n,mapTeeSel(r),ll);toast('Salida guardada');mapPaint();return}
  setGreenPt(r,MAP.n,MAP.mode,ll);
  if(MAP.mode==='v'){toast(fbAlign(r,MAP.n)?'Giro guardado: entrada y fondo alineados con la calle':'Giro guardado');mapPaint();return}
  if(MAP.mode==='c'){const n=MAP.n;MAP.hull=null;MAP.prop=null;toast('Centro guardado');
    greenWand(r,n,ll).then(W=>{if(W.err||!MAP.open||MAP.n!==n)return;MAP.hull={n,pts:W.hull};MAP.prop={n,W};mapPaint()}).catch(()=>{})}
  else toast(GPS_K[MAP.mode]+' guardado');
  mapPaint();if(MAP.mode==='t')mapCenter(false)}
/* Tras reconocer un green al marcar el campo, pasar solo al siguiente hoyo (sin alejar el mapa: el siguiente green suele estar cerca) */
function mapNextAuto(n){const R=mapR();if(!MAP.open||!R||MAP.n!==n||!MAP.m)return;const i=R.list.indexOf(n);if(i<0||i>=R.list.length-1){toast('Último hoyo hecho. Revisa en «Greenes para el GPS» que estén todos.');return}
  const keep=MAP.m.getCenter(),nx=R.list[i+1];MAP.n=nx;const g=greenPts(R,nx);MAP.mode=g&&g.c?'medir':'c';MAP.meas=null;MAP.hull=null;MAP.follow=false;MAP.lastFit=null;render();mapPaint();
  if(g&&g.c)mapCenter(false);else MAP.m.setView(keep,17,{animate:true});toast('Hoyo '+nx+': toca el centro de su green')}
/* Dogleg: con un punto de giro (g.v), la entrada y el fondo se giran alrededor del centro para quedar en la línea giro → green,
   manteniendo lo que medían. Devuelve true si los ha movido. */
function fbAlign(r,n){const g=greenPts(r,n);if(!g||!g.v||!g.c||!g.f||!g.b)return false;const dF=hav(g.c,g.f),dB=hav(g.c,g.b),a=brg(g.c,g.v)*Math.PI/180,u=[Math.sin(a),Math.cos(a)];
  setGreenPt(r,n,'f',fromXY(g.c,u[0]*dF,u[1]*dF));setGreenPt(r,n,'b',fromXY(g.c,-u[0]*dB,-u[1]*dB));return true}
function setGreenPt(r,n0,k,ll){const c=courseOf(r);if(!c)return;const n=gpsN(c,n0,k);c.gps=c.gps&&typeof c.gps==='object'?c.gps:{};const g=c.gps[n]=c.gps[n]||{};
  if(ll)g[k]=[+ll[0].toFixed(6),+ll[1].toFixed(6)];else delete g[k];if(k==='c')delete g.seed;if(!Object.keys(g).length)delete c.gps[n];
  c.updatedAt=Date.now();c._dirty=true;queueSave('courses',c.id,300)}
function mapPaint(){if(MAP.dragging)return;const r=mapR();if(!r||!MAP.open)return;const n=MAP.n,g=greenPts(r,n)||{},me=myLL();
  const set=(id,v)=>{const e=document.getElementById(id);if(e&&e.innerHTML!==v)e.innerHTML=v};
  set('mapTitle','Hoyo '+n+' · Par '+((r.info[n-1]||{}).par||4));
  const d=g.c?gpsDist(r,n):null;
  set('mapDist',d?distBoxes(d,g,Date.now()-GPS.pos.t>30000)+(n===S.hole&&!MAP.r?shotRow(r,n,d):''):'');
  set('mapSeg',[['medir','Medir'],['plan','Golpe'],['obs','Obstáculos'],['t','Salida'],['v','Giro'],['c','Centro'],['f','Entrada'],['b','Fondo']].map(([v,l])=>`<button data-a="mapMode" data-v="${v}" aria-pressed="${MAP.mode===v}">${l}${v!=='medir'&&v!=='plan'&&v!=='obs'&&(v==='t'?(()=>{const ti=teeInfo(r,n);return ti&&(ti.k==='own'||ti.k==='old')})():g[v])?' ✓':''}</button>`).join(''));
  let info='';
  if(MAP.mode==='plan')info=typeof planInfo==='function'?planInfo(r,n,g,me):'';
  else if(MAP.mode==='medir'&&typeof hgInfoMedir==='function'&&hgInfoMedir(r,n,g,me)!=null)info=hgInfoMedir(r,n,g,me);
  else if(MAP.mode==='obs')info=typeof hgInfoObs==='function'?hgInfoObs(r):'';
  else if(MAP.mode==='medir'){
    if(MAP.meas){const toC=g.c?hav(MAP.meas,g.c):null,fromMe=me?hav(me,MAP.meas):null;
      info=`<p>${fromMe!=null?`Hasta el punto: <b>${m0(fromMe)} m</b>`:''}${fromMe!=null&&toC!=null?' · ':''}${toC!=null?`Del punto al centro: <b>${m0(toC)} m</b>`:''} <button class="link inl" data-a="mapMeasOff">Quitar</button></p><div class="mrow"${MAP.r?' hidden':''}><button class="btn sm" data-a="mapShotHere">Poner aquí ${(()=>{const hh=r.holes[n]||{shots:[]},k=shotTarget(hh);return k===0?'la salida':'el golpe '+(k+1)})()}</button></div>`}
    else info=`<p class="hint">${g.c?'Toca un punto del mapa (una calle, un búnker…) para ver cuánto hay hasta él y de él al green.':'Este green no está marcado: elige «Centro» y tócalo en el mapa.'}</p>`}
  else if(MAP.mode==='t'&&((courseOf(r)||{}).tees||[]).length){const c0=courseOf(r),own=(c0.gps&&c0.gps[n])||{},sel=mapTeeSel(r),ti=teeInfo(r,n);
    info=`<p>¿De qué barras es la salida que marcas?</p><div class="tsel" role="group" aria-label="Barras">${c0.tees.map(t=>`<button class="btn sm" data-a="mapTeeSel" data-v="${esc(t.name)}" aria-pressed="${t.name===sel}"><i style="background:${teeCol(t)}"></i>${esc(t.name)}${own.tt&&own.tt[t.name]?' ✓':''}</button>`).join('')}</div>
     <p>${own.tt&&own.tt[sel]?`Salida de las barras <b>${esc(sel)}</b> del hoyo ${n} marcada: arrástrala o toca otro sitio para moverla.`:`Toca en el mapa la salida de las barras <b>${esc(sel)}</b> del hoyo ${n}. Amplía con dos dedos para afinar.`}</p>
     ${own.tt&&own.tt[sel]?`<div class="mrow"><button class="btn sm" data-a="mapTeeDel">Quitar esta salida</button></div>`:''}
     ${!(own.tt&&own.tt[sel])&&ti?`<p class="hint">${ti.k==='old'?`Hay una salida marcada sin barras: se usa para todas hasta que marques las de cada color. <button class="link inl" data-a="mapTeeOld">Es la de las ${esc(sel)}</button>`:ti.k==='other'?`Mientras tanto se usa la de las barras ${esc(ti.name)}.`:ti.k==='mirror'?`Mientras tanto se usa la del hoyo ${n-9}, que mide lo mismo.`:ti.k==='est'?'Mientras tanto se usa una salida estimada con los metros de la tarjeta (S?).':''}</p>`:''}`}
  else if(MAP.mode==='v')info=`<p>Solo para hoyos con <b>dogleg</b>: toca en la calle el punto donde gira el hoyo (desde donde se ataca el green). La entrada y el fondo se alinean con la calle en vez de con la salida, y la varita también lo usa.</p>
    <div class="mrow">${g.v?`<button class="btn sm danger" data-a="mapClear">Borrar giro</button>`:''}</div>`;
  else info=`<p>Toca en el mapa ${MAP.mode==='t'?'la <b>salida</b> (tus barras)':MAP.mode==='c'?'el <b>centro</b>':MAP.mode==='f'?'la <b>entrada</b> (el borde delantero)':'el <b>fondo</b> (el borde de atrás)'} ${MAP.mode==='t'?'':'del green '}del hoyo ${n}. Amplía con dos dedos para afinar.</p>
    <div class="mrow">${me?`<button class="btn sm" data-a="mapHere">Usar mi posición${GPS.pos?' (±'+Math.round(GPS.pos.acc)+' m)':''}</button>`:''}${g[MAP.mode]?`<button class="btn sm danger" data-a="mapClear">Borrar ${GPS_K[MAP.mode].toLowerCase()}</button>`:''}</div>`;
  info+=`<div class="mrow">${GPS.on?`<span class="hint">${me?`GPS ±${Math.round(GPS.pos.acc)} m`:esc(GPS.err==='denied'?'Sin permiso de ubicación':GPS.err||'Buscando tu posición…')}</span><button class="btn sm" data-a="gpsOff">Apagar GPS</button>`:`<button class="btn sm pri" data-a="gpsOn">Activar GPS</button>`}</div>`;
  if(!MAP.r&&MAP.mode!=='obs'){const q=teeQBox(r,n);if(q)info=q+info}
  if(MAP.prop&&MAP.prop.n===n){const W=MAP.prop.W;info=`<div class="wandq"><p>He encontrado un green de <b>${W.d} × ${W.w} m</b> (línea punteada). ¿Pongo la entrada y el fondo según ese contorno?</p><div class="mrow"><button class="btn sm pri" data-a="mapWandOk">Sí, ponerlos</button><button class="btn sm" data-a="mapWandNo">No</button></div></div>`+info}
  if(MAP.mode!=='medir'&&MAP.mode!=='plan'&&MAP.mode!=='obs'||MAP.r&&MAP.mode==='medir')info+=`<p class="hint">Para corregir un punto, arrástralo (C, E, F, S o G).${MAP.r?' <button class="btn sm" data-a="mapHole" data-v="1">Siguiente hoyo ›</button>':''}</p>`;
  if(g.seed){const c=courseOf(r),chk=typeof GREEN_SEED_CHECK!=='undefined'&&c&&(GREEN_SEED_CHECK[c.id]||[]).includes(+n);
    info=`<p class="note sm">${chk?'<b>Revisa este hoyo</b>: el centro lo he situado con la foto aérea y el plano, pero no estoy segura de que sea el green del hoyo '+n+'.':'Centro aproximado, situado con la foto aérea.'} Si no cae en el green bueno, elige «Centro» y toca el centro correcto: la varita calcula entrada, fondo y medidas.</p>`+info}
  set('mapInfo',info);mapFolBtn();if(MAP.m){const el=document.getElementById('lmap'),sz=MAP.m.getSize();if(el&&Math.abs(el.clientHeight-sz.y)>4)MAP.m.invalidateSize({pan:false})}
  if(!MAP.lay||!window.L)return;MAP.lay.clearLayers();if(typeof hgDrawHaz==='function')hgDrawHaz(r);
  const dot=(ll,cls,txt,sz=26)=>L.marker(ll,{icon:L.divIcon({className:'mk '+cls,html:txt,iconSize:[sz,sz],iconAnchor:[sz/2,sz/2]}),interactive:false,keyboard:false}).addTo(MAP.lay);
  const line=(pts,lab,cls)=>{const pl=L.polyline(pts,{color:cls==='shot'||cls==='est'?'#ffd23f':'#fff',weight:3,opacity:.9,dashArray:cls==='solid'||cls==='shot'?null:cls==='est'?'8 6':'6 6',interactive:false}).addTo(MAP.lay);if(lab)pl.bindTooltip(lab,{permanent:true,direction:'center',className:'mt'});return pl};
  if(MAP.hull&&MAP.hull.n===n&&MAP.hull.pts.length>2)L.polygon(MAP.hull.pts,{color:'#fff',weight:2,dashArray:'4 4',fillColor:'#7CFC9A',fillOpacity:.18,interactive:false}).addTo(MAP.lay);
  const canDrag=MAP.mode!=='plan'&&(MAP.mode!=='medir'||!!MAP.r);
  const ddot=(ll,cls,txt,k)=>{if(!canDrag)return dot(ll,cls,txt);const m=L.marker(ll,{icon:L.divIcon({className:'mk drag '+cls,html:txt,iconSize:[32,32],iconAnchor:[16,16]}),draggable:true,keyboard:false,autoPan:true}).addTo(MAP.lay);
    m.on('dragend',e=>{const p=e.target.getLatLng();setGreenPt(r,n,k,[p.lat,p.lng]);if(k==='c')MAP.prop=null;if(k==='v')fbAlign(r,n);toast(GPS_K[k]+' movido');mapPaint()});return m};
  {const c0=courseOf(r),own=(c0&&c0.gps&&c0.gps[n])||{},T=(c0&&c0.tees)||[];
   if(MAP.mode==='t'&&T.length){const sel=mapTeeSel(r);
     for(const tn in (own.tt||{}))if(tn!==sel){const tt=T.find(x=>x.name===tn);L.marker(own.tt[tn],{icon:L.divIcon({className:'mk mk-tc',html:'',iconSize:[16,16],iconAnchor:[8,8]}),interactive:false,keyboard:false}).addTo(MAP.lay).getElement()?.style.setProperty('background',tt?teeCol(tt):'#888')}
     const ll=own.tt&&own.tt[sel];if(ll){const m=L.marker(ll,{icon:L.divIcon({className:'mk drag mk-t',html:'S',iconSize:[32,32],iconAnchor:[16,16]}),draggable:true,keyboard:false,autoPan:true}).addTo(MAP.lay);const tt=T.find(x=>x.name===sel);if(tt&&m.getElement())m.getElement().style.background=teeCol(tt);
       m.on('dragend',e=>{const p=e.target.getLatLng();setTeePt(r,n,sel,[p.lat,p.lng]);toast('Salida movida');mapPaint()})}}
   else{const ti=teeInfo(r,n);if(ti){const own2=ti.k==='own'||ti.k==='old';if(own2&&canDrag){const m=L.marker(ti.ll,{icon:L.divIcon({className:'mk drag mk-t',html:'S',iconSize:[32,32],iconAnchor:[16,16]}),draggable:true,keyboard:false,autoPan:true}).addTo(MAP.lay);m.on('dragend',e=>{const p=e.target.getLatLng();if(ti.k==='own')setTeePt(r,n,ti.name,[p.lat,p.lng]);else setGreenPt(r,n,'t',[p.lat,p.lng]);toast('Salida movida');mapPaint()})}
     else dot(ti.ll,'mk-t'+(own2?'':' def'),own2?'S':'S?')}}}if(g.v){const T0=teeOf(r,n);if(T0&&g.c)L.polyline([T0,g.v,g.c],{color:'#fff',weight:2,opacity:.7,dashArray:'2 6',interactive:false}).addTo(MAP.lay);ddot(g.v,'mk-v','G','v')}if(g.f)ddot(g.f,'mk-f','E','f');if(g.b)ddot(g.b,'mk-b','F','b');if(g.c)ddot(g.c,'mk-c','C','c');
  const pl=pinLL(r,n);if(pl)L.marker(pl,{icon:L.divIcon({className:'mk-pin',html:'<svg viewBox="0 0 24 32" width="24" height="32" aria-hidden="true"><line x1="3" y1="31" x2="3" y2="2" stroke="#fff" stroke-width="2.5"/><path d="M3 2L22 8L3 14Z" fill="#e0302a" stroke="#fff" stroke-width="1"/></svg>',iconSize:[24,32],iconAnchor:[3,31]}),interactive:false,keyboard:false}).addTo(MAP.lay);
  const hgOK=MAP.mode==='medir'&&typeof hgDrawMedir==='function'&&hgDrawMedir(r,n,g,me);
  if(me){L.circle(me,{radius:GPS.pos.acc,weight:1,color:'#2b7bff',fillOpacity:.12,interactive:false}).addTo(MAP.lay);
    if(!hgOK&&MAP.mode==='medir'&&g.c&&hav(me,g.c)<650){if(MAP.meas){line([me,MAP.meas],m0(hav(me,MAP.meas))+' m');if(g.c)line([MAP.meas,g.c],m0(hav(MAP.meas,g.c))+' m')}
      else line([me,pl||g.c],m0(hav(me,pl||g.c))+' m'+(pl?' 🚩':''),'solid')}
    dot(me,'mk-me','',18)}
  else if(!hgOK&&MAP.mode==='medir'&&MAP.meas&&g.c)line([MAP.meas,g.c],m0(hav(MAP.meas,g.c))+' m');
  if(!hgOK&&MAP.mode==='medir'&&MAP.meas)dot(MAP.meas,'mk-x','+');
  /* Golpes de este hoyo con ubicación: puntos numerados y la distancia de cada uno */
  const hh=r.holes[n];if(hh){const pts=hh.shots.map((x,i)=>x.at?{ll:x.at,i}:null).filter(Boolean);
    pts.forEach((p,k)=>{const nx=hh.shots[p.i+1],to=nx&&nx.at?nx.at:(!nx&&hh.gAt?hh.gAt:null),es=!to&&!nx?estEnd(r,n,p.i):null;if(to&&!hh.shots[p.i].pen){const L=shotLen(hh,p.i),cl=clubLab(hh.shots[p.i].club);line([p.ll,to],[cl,L!=null?m0(L)+' m':''].filter(Boolean).join(' · ')||null,'shot')}
      else if(es){const cl=clubLab(hh.shots[p.i].club);line([p.ll,es],[cl,'≈'+m0(hav(p.ll,es))+' m'].filter(Boolean).join(' · '),'est');dot(es,'mk-s g est','●',14)}dot(p.ll,'mk-s',String(p.i+1),20)});
    if(hh.gAt)dot(hh.gAt,'mk-s g','●',16);
    hh.shots.forEach((x,i)=>{const ob=obPoint(r,n,i);if(!ob)return;L.polyline([x.at,ob],{color:'#ff5b4f',weight:3,dashArray:'4 6',interactive:false}).addTo(MAP.lay).bindTooltip('Out'+(x.club?' · '+esc(clubLab(x.club)):''),{permanent:true,direction:'center',className:'mt'});dot(ob,'mk-ob','✕',20)})};if(MAP.mode==='plan'&&typeof planDraw==='function')planDraw(r,n)}

function gpsAct(a,d){if(/^mapPl/.test(a)){if(typeof planAct==='function')planAct(a,d);return}if(/^mapHz/.test(a)){if(typeof hgAct==='function')hgAct(a,d);return}const r=S.playId&&S.rounds[S.playId];
  switch(a){
  case 'gpsOn':GPS.on=true;GPS.far=0;GPS.err='';GPS.help=false;LS.set('golf:gps',1);gpsUnwatch();gpsAfter();gpsTick(true);return;
  case 'gpsOff':GPS.on=false;GPS.pos=null;GPS.err='';LS.set('golf:gps',0);gpsUnwatch();gpsTick(true);return;
  case 'gpsHelp':GPS.help=!GPS.help;gpsTick(true);return;
  case 'gpsKick':toast('Actualizando tu posición…');gpsKick(ok=>{if(!ok)toast('No llega señal del GPS: espera unos segundos')});return;
  case 'gpsShot':{if(!r||!GPS.pos)return;if(gpsOld()){toast('Actualizando tu posición antes de marcar…');gpsKick(ok=>{if(ok&&!gpsOld())gpsAct('gpsShot',d);else toast('Sin posición nueva del GPS: no lo marco. Espera unos segundos o márcalo en el mapa')});return}
    const n=S.hole,i=placeShot(r,n,myLL(),GPS.pos.acc);render();gpsTick(true);if(MAP.open)mapPaint();else requestAnimationFrame(()=>{const c=app.querySelectorAll('.shot')[i];if(c)c.scrollIntoView({behavior:'smooth',block:'start'})});return}
  case 'gpsCtr':{if(!r||!GPS.pos)return;const n=S.hole,ll=myLL(),acc=GPS.pos.acc;setGreenPt(r,n,'c',ll);render();gpsTick(true);toast('Centro del green guardado'+(acc>12?` (GPS ±${Math.round(acc)} m: afínalo luego en el mapa)`:''));
    return}
  case 'gpsGreen':if(!r||!GPS.pos)return;if(gpsOld()){toast('Actualizando tu posición antes de marcar…');gpsKick(ok=>{if(ok&&!gpsOld())gpsAct('gpsGreen',d);else toast('Sin posición nueva del GPS: no lo marco')});return}placeGreen(r,S.hole,myLL());render();gpsTick(true);if(MAP.open)mapPaint();return;
  case 'gpsTeeYes':{const q=GPS.teeQ;GPS.teeQ=null;const R=q&&S.rounds[q.rid];if(!R)return;setTeePt(R,q.n,q.name,q.ll);toast(q.k==='move'?'Salida movida':'Salida guardada');render();gpsTick(true);if(MAP.open)mapPaint();return}
  case 'gpsTeeNo':GPS.teeQ=null;render();gpsTick(true);if(MAP.open)mapPaint();return;
  case 'mapShotHere':if(!r||MAP.r||!MAP.meas)return;placeShot(r,MAP.n,MAP.meas,null);MAP.meas=null;render();mapPaint();return;
  case 'mapOpen':mapOpen(d.c||null);return;case 'mapClose':mapClose();return;
  case 'mapFull':{MAP.full=!MAP.full;const ov=mapEl(),b=document.getElementById('mapFull');ov.classList.toggle('full',MAP.full);if(b){b.textContent=MAP.full?'⤡':'⤢';b.setAttribute('aria-label',MAP.full?'Salir de pantalla completa':'Mapa a pantalla completa')}
    setTimeout(()=>{if(MAP.m){MAP.m.invalidateSize({pan:false})}},60);return}
  case 'mapTeeSel':MAP.teeSel=d.v;mapPaint();return;
  case 'mapTeeOld':{const R=mapR(),c=R&&courseOf(R),g=c&&c.gps&&c.gps[MAP.n];if(!g||!g.t)return;const ll=g.t;delete g.t;setTeePt(R,MAP.n,mapTeeSel(R),ll);toast('Salida asignada a las '+mapTeeSel(R));mapPaint();return}
  case 'mapTeeDel':{const R=mapR();if(R){setTeePt(R,MAP.n,mapTeeSel(R),null);toast('Salida quitada');mapPaint()}return}
  case 'mapMode':MAP.mode=d.v;MAP.meas=null;MAP.hzDraw=null;MAP.hzSel=null;MAP.hzV=null;mapPaint();return;
  case 'mapWandOk':{const R=mapR();if(!R||!MAP.prop)return;const {n,W}=MAP.prop;setGreenPt(R,n,'f',W.f);setGreenPt(R,n,'b',W.b);const c=courseOf(R),gn=gpsN(c,n,'dm');if(c&&c.gps[gn]){c.gps[gn].dm=[W.d,W.w];queueSave('courses',c.id,300)}MAP.prop=null;MAP.hull=null;toast('Entrada y fondo puestos. Arrástralos si hace falta.');mapPaint();return}
  case 'mapWandNo':MAP.prop=null;MAP.hull=null;mapPaint();return;
  case 'mapBase':LS.set('golf:mapsrc',d.v);setMapBase(d.v);return;
  case 'mapApple':{if(!MAP.m)return;const c=MAP.m.getCenter(),z=Math.round(Math.min(19,MAP.m.getZoom()));window.open(`https://maps.apple.com/?ll=${c.lat.toFixed(6)},${c.lng.toFixed(6)}&z=${z}&t=k`,'_blank','noopener');return}
  case 'mapLight':LS.set('golf:maplight',LS.get('golf:maplight')?0:1);mapLayBtns();return;
  case 'mapMeasOff':MAP.meas=null;MAP.measOffN=MAP.n;mapPaint();return;
  case 'mapFollow':MAP.follow=true;MAP.lastFit=null;mapCenter(false);mapFolBtn();return;
  /* Cambiar de hoyo en el mapa también cambia el hoyo de la vuelta */
  case 'mapHole':{const R=mapR();if(!R)return;const i=R.list.indexOf(MAP.n)+Number(d.v);if(i<0||i>=R.list.length)return;MAP.n=R.list[i];MAP.prop=null;MAP.hull=null;MAP.hzDraw=null;MAP.hzSel=null;MAP.hzV=null;if(!MAP.r){S.hole=MAP.n;S.guideFull=0;S.pinsView=false}
    const g=greenPts(R,MAP.n);MAP.mode=MAP.mode==='plan'&&g&&g.c?'plan':g&&g.c?'medir':'c';MAP.meas=null;MAP.follow=true;MAP.lastFit=null;render();mapPaint();mapCenter(false);return}
  case 'mapHere':{const me=myLL();if(!mapR()||!me)return;mapTap(me);return}
  case 'mapClear':if(!mapR())return;setGreenPt(mapR(),MAP.n,MAP.mode,null);toast(GPS_K[MAP.mode]+' borrado');mapPaint();return}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;if(/^(gps|map)/.test(a))gpsAct(a,b.dataset)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&MAP.open)mapClose()});
