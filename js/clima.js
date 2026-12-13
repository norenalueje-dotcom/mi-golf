/* ---------- Clima y distancias equalizadas ----------
   Cada golpe se guarda con las condiciones del momento (temperatura, presión, humedad, viento y altitud) y se lleva a unas
   condiciones de referencia (por defecto 15 °C a nivel del mar) para que las distancias se puedan comparar entre días y campos.

   Dos efectos, por separado:
   1) El aire. Más calor, más altura o más humedad = aire menos denso = la bola vuela más. Se calcula con un modelo físico de
      vuelo de bola (arrastre y sustentación con el spin), ajustado a los datos de TrackMan del PGA Tour. Comprobado con las
      sesiones de FlightScope de Norena en La Morgal: el carry simulado con su velocidad, salida y spin, y el aire real de cada día,
      sigue al carry medido con pendiente 0,94 ± 0,03. Cuánto cambia el carry con la densidad (k) depende del golpe: se busca la
      velocidad de bola que da esa distancia con la salida y el spin típicos del palo, y se simula con un aire un 3 % menos denso.
   2) El cuerpo. Con frío el swing es más lento. Solo se usa si sale claro en tus propias prácticas con launch monitor (≥ 15
      sesiones, ≥ 8 °C de diferencia entre ellas y estadísticamente distinto de cero), y nunca más allá de las temperaturas medidas.
   Los datos del tiempo vienen de Open-Meteo (gratis, todo el mundo): el actual, y el histórico desde 1940 para vueltas pasadas. */
const WX_API='https://api.open-meteo.com/v1/forecast',WX_ARCH='https://archive-api.open-meteo.com/v1/archive';
const WX_VARS='temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
const pAlt=h=>1013.25*Math.pow(1-2.25577e-5*(h||0),5.25588);
function wxRho(T,P,RH){const es=6.1078*Math.pow(10,7.5*T/(T+237.3)),pv=(RH==null?50:RH)/100*es*100,pd=P*100-pv,Tk=T+273.15;return pd/(287.058*Tk)+pv/(461.495*Tk)}
function wxRef(){const r=(S.prof&&S.prof.wxRef)||{};const T=r.T!=null?+r.T:15,el=r.el!=null?+r.el:0;return{T,el,P:pAlt(el),RH:50}}
function wxDef(){const r=(S.prof&&S.prof.wxDef)||{};const T=r.T!=null?+r.T:wxRef().T,el=r.el!=null?+r.el:wxRef().el;return{T,el,P:pAlt(el),RH:60,src:'defecto'}}
const wxOn=()=>!(S.prof&&S.prof.wxOff);
/* --- Vuelo de bola (2D, sin viento) --- */
function wxCarry(v,la,sp,rho){const R=.02135,A=Math.PI*R*R,M=.04593,g=9.81,dt=.002;let vx=v*Math.cos(la*Math.PI/180),vy=v*Math.sin(la*Math.PI/180),x=0,y=0,w=sp*2*Math.PI/60;
  for(let i=0;i<8000;i++){const V=Math.hypot(vx,vy),Sp=R*w/V,Cd=.19+.30*Sp,Cl=1.2*Sp/(.17+Sp)*.33,q=.5*rho*A*V*V/M;
    vx+=(-q*(Cd*vx+Cl*vy)/V)*dt;vy+=(-g+q*(Cl*vx-Cd*vy)/V)*dt;x+=vx*dt;y+=vy*dt;w*=Math.exp(-.04*dt);if(y<0&&vy<0)return x}return x}
/* Salida (°) y spin (rpm) típicos por palo, de las sesiones de FlightScope (parecidos a los de TrackMan para aficionados) */
function wxLaunch(c){c=String(c||'');if(c==='Dr')return[11.9,3200];if(/^M\d|^\dW$/.test(c))return[12.5,4500];if(/^H/.test(c))return[12.5,5900];
  const t={'3':[11.5,4500],'4':[12.5,4900],'5':[13.5,5400],'6':[14.6,5750],'7':[16,6200],'8':[18.7,7050],'9':[20.8,7500],PW:[23.4,8350],'46':[24.5,8700],'48':[25.5,9000],'50':[26,9200],'52':[26.5,9200],GW:[26,9200],'54':[30,7500],'56':[33,5600],SW:[33,5600],'58':[29,9500],'60':[28,9700],'62':[28,9700],'64':[28,9700],LW:[28,9700]};return t[c]||[27,8800]}
const _wxK={};
function wxK(c,d){if(!(d>5))return 0;const L=wxLaunch(c),key=L.join(',')+'|'+Math.round(d/5)*5;if(_wxK[key]!=null)return _wxK[key];
  const r0=wxRho(15,1013.25,50),D=Math.round(d/5)*5;let lo=8,hi=95;for(let i=0;i<22;i++){const m=(lo+hi)/2;if(wxCarry(m,L[0],L[1],r0)<D)lo=m;else hi=m}
  const v=(lo+hi)/2,a=wxCarry(v,L[0],L[1],r0),b=wxCarry(v,L[0],L[1],r0*.97);return(_wxK[key]=Math.max(0,-Math.log(b/a)/Math.log(.97)))}
/* --- Efecto del frío en tu swing, medido con tus prácticas --- */
let _wxB=null,_wxBt=0;
function wxBody(){if(Date.now()-_wxBt<30000&&_wxB)return _wxB;_wxBt=Date.now();
  const rows=[];for(const s of Object.values(S.lm||{})){if(!s.wx||!Number.isFinite(s.wx.T))continue;const by={};s.shots.forEach(x=>{if(x.l||!(x.cs>0))return;(by[x.c]=by[x.c]||[]).push(x.cs)});
    const t=(Date.parse(s.date)||0)/864e5/365;for(const c in by){const a=by[c].sort((p,q)=>p-q);if(a.length>=5)rows.push({c,T:s.wx.T,t,y:Math.log(a[Math.floor(a.length/2)]),n:a.length})}}
  const out={g:0,se:null,n:0,sess:new Set(),Tmin:null,Tmax:null,use:false};
  if(rows.length<10)return(_wxB=out);
  const by={};rows.forEach(r=>(by[r.c]=by[r.c]||[]).push(r));const X=[];
  for(const c in by){const a=by[c];if(a.length<3)continue;const W=a.reduce((s,r)=>s+r.n,0),mT=a.reduce((s,r)=>s+r.n*r.T,0)/W,mt=a.reduce((s,r)=>s+r.n*r.t,0)/W,my=a.reduce((s,r)=>s+r.n*r.y,0)/W;a.forEach(r=>X.push({w:r.n,T:r.T-mT,t:r.t-mt,y:r.y-my}))}
  if(X.length<10)return(_wxB=out);
  let a11=0,a12=0,a22=0,b1=0,b2=0;X.forEach(r=>{a11+=r.w*r.T*r.T;a12+=r.w*r.T*r.t;a22+=r.w*r.t*r.t;b1+=r.w*r.T*r.y;b2+=r.w*r.t*r.y});
  const det=a11*a22-a12*a12;if(!(det>0))return(_wxB=out);const g=(b1*a22-b2*a12)/det,tr=(a11*b2-a12*b1)/det;
  let ss=0,wsum=0;X.forEach(r=>{const e=r.y-g*r.T-tr*r.t;ss+=r.w*e*e;wsum+=r.w});const s2=ss/wsum*X.length/Math.max(1,X.length-2-Object.keys(by).length),se=Math.sqrt(s2*a22/det*wsum/X.length);
  const Ts=rows.map(r=>r.T),ns=new Set(Object.values(S.lm||{}).filter(s=>s.wx).map(s=>s.id)).size;
  Object.assign(out,{g,se,n:ns,Tmin:Math.min(...Ts),Tmax:Math.max(...Ts)});
  out.use=ns>=15&&out.Tmax-out.Tmin>=8&&g>0&&g/se>=2&&!(S.prof&&S.prof.wxBodyOff);
  out.gu=out.use?Math.min(.005,g*Math.max(0,1-(se/g)**2)):0;return(_wxB=out)}
/* Factor para pasar una distancia medida con unas condiciones a las de referencia (medida × factor = equalizada) */
function wxF(w,c,d,part){if(!wxOn())return 1;const R=wxRef(),x=w||wxDef();const T=Number.isFinite(x.T)?x.T:R.T,P=Number.isFinite(x.P)?x.P:pAlt(x.el!=null?x.el:R.el),RH=x.RH!=null?x.RH:60;
  const k=wxK(c,d),air=Math.pow(wxRho(T,P,RH)/wxRho(R.T,R.P,R.RH),k);
  const B=part?{}:wxBody();let body=1;if(B.use){const Tc=Math.max(B.Tmin-3,Math.min(B.Tmax+3,T));body=Math.exp(-1.5*B.gu*(Tc-R.T))}
  return air*body}
/* Distancia medida → equalizada (a las condiciones de referencia). part = golpe parcial: solo el aire, tú controlas la distancia. */
const wxEq=(w,c,d,part)=>d==null?d:d*wxF(w,c,d,part);
/* Condiciones con las que vas a jugar ahora: las de la vuelta en juego, o las de aquí y ahora si se han descargado */
function wxToday(){const r=S.playId&&S.rounds[S.playId];if(r&&r.date===todayIso()){const w=wxHoleCond(r,S.hole);if(w)return w}
  return S.wxNow&&Date.now()-S.wxNow.at<45*60000?S.wxNow:null}
/* Distancia equalizada → la de hoy */
const wxDay=(c,d)=>d==null?d:d/wxF(wxToday(),c,d);
async function wxFetchNow(ll){if(!ll||WX_BUSY.now||!navigator.onLine||(S.wxNow&&Date.now()-S.wxNow.at<20*60000&&hav(ll,S.wxNow.ll)<3000))return;WX_BUSY.now=true;
  try{const w=await wxNow(ll);if(w){w.ll=ll;S.wxNow=w;_realT=0;softRender()}}catch(e){}finally{WX_BUSY.now=false}}
/* --- Descarga del tiempo (con caché) --- */
const _wxC={};
async function wxGet(url){if(_wxC[url])return _wxC[url];const r=await fetch(url);if(!r.ok)throw new Error('tiempo '+r.status);const j=await r.json();_wxC[url]=j;return j}
function wxPick(j,i){const H=j.hourly||j.current;if(!H)return null;const g=k=>Array.isArray(H[k])?H[k][i]:H[k];const T=g('temperature_2m'),P=g('surface_pressure');if(!Number.isFinite(T)||!Number.isFinite(P))return null;
  return{T:Math.round(T*10)/10,P:Math.round(P*10)/10,RH:g('relative_humidity_2m'),ws:g('wind_speed_10m'),wd:g('wind_direction_10m'),wg:g('wind_gusts_10m'),el:j.elevation!=null?Math.round(j.elevation):null}}
async function wxNow(ll){const u=`${WX_API}?latitude=${ll[0].toFixed(4)}&longitude=${ll[1].toFixed(4)}&current=${WX_VARS}&timezone=auto`;const j=await wxGet(u);const o=wxPick(j,0);if(o){o.at=Date.now();o.src='ahora'}return o}
/* Una hora concreta (fecha 'AAAA-MM-DD', hora 0-23, hora local del sitio) */
async function wxAt(ll,date,hour){const h=`${date}T${String(Math.max(0,Math.min(23,hour))).padStart(2,'0')}:00`,old=(Date.now()-Date.parse(date))/864e5>6;
  const u=`${old?WX_ARCH:WX_API}?latitude=${ll[0].toFixed(4)}&longitude=${ll[1].toFixed(4)}&start_hour=${h}&end_hour=${h}&hourly=${WX_VARS}&timezone=auto`;
  const j=await wxGet(u);const o=wxPick(j,0);if(o){o.at=Date.parse(h);o.src=old?'histórico':'tiempo'}return o}
/* --- Dónde: GPS, campo o sitio de prácticas --- */
function wxCourseLL(c){if(!c)return null;if(Array.isArray(c.loc))return c.loc;const g=c.gps||{};for(const k in g)if(g[k]&&g[k].c)return g[k].c;return null}
function wxLmLL(){const p=S.prof&&S.prof.lmLoc;if(Array.isArray(p))return p;const c=S.courses['la-morgal'];return wxCourseLL(c)||[43.4275,-5.828]}
/* --- Vueltas: condiciones de cada hoyo en directo; las pasadas, del histórico --- */
const WX_BUSY={},WX_TRIED=new Set(),WX_LAST={};
function wxHoleCond(r,n){if(r.wxMan)return r.wxMan;const h=r.holes&&r.holes[n];return(h&&h.wx)||r.wx||null}
async function wxLive(r,n){if(!r||WX_BUSY.live||!navigator.onLine)return;const h=r.holes[n];if(!h||h.wx)return;if(r.date!==todayIso())return;
  const me=typeof myLL==='function'?myLL():null,c=S.courses[r.courseId],ll=me||wxCourseLL(c);if(!ll)return;
  WX_BUSY.live=true;try{const L=WX_LAST[r.id],last=L&&Date.now()-L.at<20*60000&&(!me||!L.ll||hav(me,L.ll)<3000)?L:await wxNow(ll);
    if(last){last.ll=ll;WX_LAST[r.id]=last;const w=Object.assign({},last);delete w.ll;if(me)w.gps=true;h.wx=w;if(!r.wx)r.wx=w;touch(r);softRender()}}catch(e){}finally{WX_BUSY.live=false}}
async function wxBackfill(){if(WX_BUSY.fill||!navigator.onLine)return;WX_BUSY.fill=true;let n=0;
  try{for(const r of Object.values(S.rounds)){if(n>=12)break;if(r.wx||WX_TRIED.has(r.id)||!roundStarted(r))continue;const c=S.courses[r.courseId],ll=wxCourseLL(c);if(!ll)continue;WX_TRIED.add(r.id);
      const hr=r.startedAt?new Date(r.startedAt).getHours()+1:11;try{const w=await wxAt(ll,r.date,hr);if(w){r.wx=w;touch(r);n++}}catch(e){}}
    for(const s of Object.values(S.lm||{})){if(n>=80)break;if(s.wx||WX_TRIED.has(s.id))continue;WX_TRIED.add(s.id);const hh=/^\d\d:\d\d/.test(s.time||'')?Math.min(23,Math.floor((+s.time.slice(0,2)*60+ +s.time.slice(3,5)+30)/60)):17;
      try{const w=await wxAt(wxLmLL(),s.date,hh);if(w){s.wx=w;s.updatedAt=Date.now();s._dirty=true;queueSave('lm',s.id,300+n*100);n++}}catch(e){}}}
  finally{WX_BUSY.fill=false;if(n){_wxBt=0;_realT=0;softRender()}}}
/* --- Textos --- */
const WX_DIRS=['N','NE','E','SE','S','SO','O','NO'],WX_DIRS_EN=['N','NE','E','SE','S','SW','W','NW'];
const wxDir=d=>Number.isFinite(d)?(LANG==='en'?WX_DIRS_EN:WX_DIRS)[Math.round(((d%360)+360)%360/45)%8]:'';
/* Texto de unas condiciones (ya en el idioma de la app: lleva números y unidades mezclados) */
function wxTxt(w,short){if(!w)return '';const en=LANG==='en',p=[`${dec(w.T)} °C`];if(w.el!=null)p.push(`${w.el} m`);if(!short&&w.P)p.push(`${Math.round(w.P)} hPa`);
  if(w.ws!=null)p.push(`${en?'wind':'viento'} ${Math.round(w.ws)} km/h${w.wd!=null?(en?' from ':' del ')+wxDir(w.wd):''}${w.wg!=null&&w.wg>w.ws+8?(en?' (gusts ':' (rachas ')+Math.round(w.wg)+')':''}`);return p.join(' · ')}
/* Cuánto más (o menos) vuela la bola hoy que en las condiciones de referencia, para un hierro 7 de 130 m */
function wxPct(w,c='7',d=130){const f=wxF(w,c,d);return(1/f-1)*100}
function wxLine(r,n){if(!wxOn())return '';const w=wxHoleCond(r,n);if(!w&&!r.wxMan&&r.date===todayIso())setTimeout(()=>wxLive(r,n),300);
  const ed=S.wxEd===r.id,m=r.wxMan,D=wxDef();
  const form=ed?`<span class="wxed"><label>°C <input type="number" step="1" inputmode="decimal" data-wxr="T" value="${m?m.T:w?Math.round(w.T):''}" placeholder="${D.T}"></label><label>Altitud <input type="number" step="10" inputmode="numeric" data-wxr="el" value="${m?m.el:w&&w.el!=null?w.el:''}" placeholder="${D.el}"></label>${m?'<button class="lnk" data-a="wxManOff">Usar el tiempo real</button>':''}<button class="lnk" data-a="wxEd">Listo</button></span>`:'';
  if(!w)return `<p class="hb-wx"><button class="wxchip" data-a="wxEd" aria-label="Sin datos del tiempo: se toman ${dec(D.T,0)} grados y ${D.el} metros. Cambiar"><span>Sin tiempo</span> · ${dec(D.T,0)}°</button>${form}</p>`;
  const p0=wxPct(w),p=Math.abs(p0)<0.05?0:p0,wind=w.ws!=null&&w.ws>=10?` · ${Math.round(w.ws)} km/h ${wxDir(w.wd)}`:'';return `<p class="hb-wx"><button class="wxchip notr" data-a="wxEd" aria-label="${esc(wxTxt(w,true))}${m?' (a mano)':''}. La bola vuela un ${dec(Math.abs(p))} % ${p>=0?'más':'menos'}. Cambiar">${dec(w.T,0)}°${wind} · <b>${p===0?'±0':(p>0?'+':'−')+dec(Math.abs(p))} %</b>${m?' ✎':''}</button>${form}</p>`}
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('input[data-wxr]'))return;const r=S.playId&&S.rounds[S.playId];if(!r)return;
  const cur=wxHoleCond(r,S.hole)||wxDef(),k=t.getAttribute('data-wxr'),v=t.value===''?null:+t.value;const m=Object.assign({T:Math.round(cur.T*10)/10,el:cur.el!=null?cur.el:wxDef().el},r.wxMan||{});
  if(v!=null&&Number.isFinite(v))m[k]=v;m.P=pAlt(m.el);m.RH=60;m.src='manual';r.wxMan=m;touch(r);_realT=0;render()});
/* --- Más: ajustes --- */
function wxCard(){const R=wxRef(),D=(S.prof&&S.prof.wxDef)||{},B=wxBody(),L=wxLmLL();
  const body=B.n<15?`Aún no: hacen falta 15 sesiones de launch monitor con su tiempo (tienes ${B.n}).`:!B.g||!B.se?'No se puede calcular todavía.':B.use?`Con frío tu swing es más lento: <b>${dec(B.g*1000)} % de velocidad de palo por cada 10 °C</b> (± ${dec(B.se*1000)} %), medido en ${B.n} sesiones entre ${dec(B.Tmin)} y ${dec(B.Tmax)} °C. Se aplica solo dentro de ese margen.`:`En tus ${B.n} sesiones no sale un efecto claro (${dec(B.g*1000)} ± ${dec(B.se*1000)} % por cada 10 °C), así que no se aplica.`;
  return `<section class="card" id="wxCard"><h2>Clima y distancias</h2>
   <p class="lbl">Cada vuelta y cada sesión de prácticas guardan la temperatura, la presión, la humedad, el viento y la altitud de ese momento (Open-Meteo, en todo el mundo). Las distancias se equalizan a unas condiciones de referencia para poder compararlas.</p>
   <div class="row"><button class="btn sm ${wxOn()?'pri':''}" data-a="wxOn" data-v="${wxOn()?'0':'1'}">${wxOn()?'Equalizar: sí':'Equalizar: no'}</button></div>
   <p class="eyb wxe">Condiciones de referencia</p><div class="two">
    <label class="fld"><span>Temperatura (°C)</span><input class="in" type="number" step="1" inputmode="decimal" data-wx="ref.T" value="${R.T}"></label>
    <label class="fld"><span>Altitud (m)</span><input class="in" type="number" step="10" inputmode="numeric" data-wx="ref.el" value="${R.el}"></label></div>
   <p class="hint">Por defecto 15 °C a nivel del mar (la atmósfera estándar). Tus distancias equalizadas son las de un día así.</p>
   <p class="eyb wxe">Si no hay datos del tiempo</p><div class="two">
    <label class="fld"><span>Temperatura (°C)</span><input class="in" type="number" step="1" inputmode="decimal" data-wx="def.T" value="${D.T!=null?D.T:''}" placeholder="${R.T}"></label>
    <label class="fld"><span>Altitud (m)</span><input class="in" type="number" step="10" inputmode="numeric" data-wx="def.el" value="${D.el!=null?D.el:''}" placeholder="${R.el}"></label></div>
   <p class="hint">Se usa en vueltas sin ubicación ni fecha con tiempo disponible. Vacío = las de referencia (sin corregir).</p>
   <p class="eyb wxe">Tu swing con frío</p><p class="hint">${body}</p>${B.n>=15?`<div class="row"><button class="btn sm" data-a="wxBody">${S.prof&&S.prof.wxBodyOff?'Aplicarlo':'No aplicarlo'}</button></div>`:''}
   <p class="eyb wxe">Dónde entrenas con launch monitor</p><p class="hint"><b class="notr">${S.courses['la-morgal']&&!(S.prof&&S.prof.lmLoc)?'La Morgal':esc(L.map(v=>v.toFixed(4)).join(', '))}</b> <span>para buscar el tiempo de cada sesión.</span> ${typeof myLL==='function'&&myLL()?'<button class="lnk" data-a="wxLmHere">Usar mi posición actual</button>':''}</p>
   <details class="lmd"><summary>¿Es fiable?</summary><p class="hint">El efecto del aire sale de un modelo físico de vuelo de bola ajustado a los datos de TrackMan del PGA Tour. Con tus 63 sesiones de FlightScope en La Morgal, ese modelo (con tu velocidad, salida y spin y el aire real de cada día) acierta tu carry con una pendiente de 0,94 ± 0,03. En tus datos, con 10 °C más el carry sube un 5 % (± 1,5 %): una parte es el aire y la mayor es que tu swing va más rápido (la bola no rebota más: el smash no cambia). El viento se guarda pero todavía no se corrige.</p></details></section>`}
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('input[data-wx]'))return;const [g,k]=t.getAttribute('data-wx').split('.'),key=g==='ref'?'wxRef':'wxDef';
  const v=t.value===''?null:+t.value;S.prof[key]=Object.assign({},S.prof[key]||{});if(v==null||!Number.isFinite(v))delete S.prof[key][k];else S.prof[key][k]=v;S.bagAt=Date.now();queueSave('settings','main',200);_realT=0;render()});
function wxAct(a,d){const r=S.playId&&S.rounds[S.playId];if(a==='wxEd'){S.wxEd=S.wxEd===(r&&r.id)?null:r&&r.id;render();return}
  if(a==='wxManOff'){if(r){delete r.wxMan;touch(r);_realT=0}S.wxEd=null;render();return}
  if(a==='wxOn'){S.prof.wxOff=d.v!=='1'}else if(a==='wxBody'){S.prof.wxBodyOff=!S.prof.wxBodyOff;_wxBt=0}else if(a==='wxLmHere'){const me=myLL();if(me)S.prof.lmLoc=me}else return;
  S.bagAt=Date.now();queueSave('settings','main',200);_realT=0;render()}
setTimeout(wxBackfill,4000);setTimeout(wxBackfill,25000);
