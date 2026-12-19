// Mi golf · Página para seguir la vuelta en directo (solo lectura, sin cuenta)
'use strict';
/* Nombres de los palos (igual que en la app) */
const clubLab=c=>{c=String(c||'');let m;if(/^[1-9]$/.test(c))return 'H'+c;if((m=/^H([1-9])$/i.exec(c)))return 'Hí'+m[1];if((m=/^([1-9])W$/i.exec(c)))return 'M'+m[1];if(/^(4[4-9]|5\d|6[0-4])$/.test(c))return c+'°';return c};
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const ARROW={N:'↑',NE:'↗',E:'→',SE:'↘',S:'↓',SW:'↙',W:'←',NW:'↖'};
const MISS={N:'largo',NE:'largo a la derecha',E:'a la derecha',SE:'corto a la derecha',S:'corto',SW:'corto a la izquierda',W:'a la izquierda',NW:'largo a la izquierda'};
const GDIR={N:'larga',NE:'larga a la derecha',E:'a la derecha',SE:'corta a la derecha',S:'corta',SW:'corta a la izquierda',W:'a la izquierda',NW:'larga a la izquierda',C:'al lado de la bandera'};
const PEN={ob:'out (+1)',agua:'agua (+1)',inj:'injugable (+1)',pen:'penalidad (+1)'};
const scCls=d=>d==null?'':d<=-2?'eg':d===-1?'bi':d===0?'pa':d===1?'bo':d===2?'db':'tb';
const scName=d=>({'-3':'albatros','-2':'eagle','-1':'birdie','0':'par','1':'bogey','2':'doble bogey','3':'triple bogey'})[d]??(d>3?'+'+d:'');
const fmtPar=v=>v==null?'–':v===0?'Par':(v>0?'+':'')+v;
const fdate=s=>{if(!s)return '';const p=s.split('-');return p.length<3?s:(+p[2])+'/'+(+p[1])+'/'+p[0]};
function hav(a,b){const R=6371000,t=Math.PI/180,dLa=(b[0]-a[0])*t,dLo=(b[1]-a[1])*t;const x=Math.sin(dLa/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(x)))}
function brg(a,b){const t=Math.PI/180,y=Math.sin((b[1]-a[1])*t)*Math.cos(b[0]*t),x=Math.cos(a[0]*t)*Math.sin(b[0]*t)-Math.sin(a[0]*t)*Math.cos(b[0]*t)*Math.cos((b[1]-a[1])*t);return(Math.atan2(y,x)/t+360)%360}
const ago=ms=>{const s=Math.max(0,Math.round(ms/1000));if(s<60)return 'hace unos segundos';const m=Math.round(s/60);if(m<60)return 'hace '+m+' min';const h=Math.round(m/60);return h<24?'hace '+h+' h':'hace '+Math.round(h/24)+' días'};

const code=new URLSearchParams(location.search).get('c')||'';
const V={D:null,upd:null,sel:null,follow:true,err:'',map:null,lay:null,lastHole:null,lastKey:''};

/* Estado de un hoyo: golpes, dónde está la bola y si lo ha terminado */
function holeDone(n,H){if(H.done!=null)return H.done&&H.score!=null;const last=H.putts[H.putts.length-1];return H.manual||last==='TI'||(V.D.cur!==n&&H.score!=null)||(V.D.done&&H.score!=null)}
function where(n,H){if(H.putts.length)return 'en el green';const s=H.shots[H.shots.length-1];if(!s)return '';
  if(s.pen)return PEN[s.pen]||'penalidad';if(s.bunker)return 'en búnker';
  if(s.holed)return 'embocada';if(s.miss==='F')return 'en calle';if(s.miss==='O')return H.shots.length===1&&H.par>=4?'en calle':'en el green';if(s.miss)return 'fallo '+MISS[s.miss];return 'en juego'}
function nowLine(n,H){if(holeDone(n,H)){const d=H.score-H.par;return `Terminó con <b>${H.score}</b> (${esc(scName(d))})`}
  const k=H.strokes;if(!k)return 'En la salida';return `<b>${k}</b> golpe${k>1?'s':''} · ${esc(where(n,H))}${H.putts.length?` · ${H.putts.length} putt${H.putts.length>1?'s':''}`:''}`}

function render(){const D=V.D;if(!D)return;const age=Date.now()-(D.sent||Date.parse(V.upd)||0),live=age<5*60e3&&!D.done;
  $('vhead').innerHTML=`<div><h1>${esc(D.name||D.course)}</h1><p class="lbl">${esc([D.name?D.course:'',fdate(D.date),D.tee?'barras '+D.tee:'',D.hj!=null?'HJ '+D.hj:''].filter(Boolean).join(' · '))}</p></div>
    <span class="vlive ${live?'on':''}">${D.done?'Terminada':live?'En directo':'Actualizado '+ago(age)}</span>`;
  const t={n:0,score:0,vs:0,pts:D.strokesRec?0:null};D.list.forEach(n=>{const H=D.holes[n];if(H.score==null||!holeDone(n,H))return;t.n++;t.score+=H.score;t.vs+=H.score-H.par;if(t.pts!=null&&D.strokesRec[n]!=null)t.pts+=Math.max(0,2+H.par+D.strokesRec[n]-H.score)});
  $('vsum').innerHTML=`<div class="vtiles"><div><small>Golpes</small><b>${t.n?t.score:'–'}</b></div><div><small>Resultado</small><b class="${t.n?'r-'+(t.vs<0?'bi':t.vs===0?'pa':'bo'):''}">${t.n?fmtPar(t.vs):'–'}</b></div><div><small>Hoyos</small><b>${t.n||0}<span>/${D.list.length}</span></b></div>${t.pts!=null?`<div><small>Puntos</small><b>${t.n?t.pts:"–"}</b></div>`:''}</div>`;
  const cur=D.cur,CH=cur&&D.holes[cur];
  $('vnow').innerHTML=CH&&!D.done?`<div class="card vnowc"><p class="eyb">Ahora · hoyo ${cur} · par ${CH.par}${CH.m?' · '+CH.m+' m':''}</p><p class="vst">${nowLine(cur,CH)}</p>${D.pos&&Date.now()-D.pos.t>10*60e3?`<p class="hint">Su posición se vio por última vez ${ago(Date.now()-D.pos.t)}.</p>`:''}</div>`:'';
  if(V.follow||V.sel==null||!D.holes[V.sel])V.sel=cur||[...D.list].reverse().find(n=>D.holes[n].strokes)||D.list[0];
  $('vchips').innerHTML=D.list.map(n=>{const H=D.holes[n],d=H.score!=null?H.score-H.par:null,inP=n===cur&&!holeDone(n,H)&&!D.done;
    return `<button class="hc ${n===V.sel?'on':''}${inP?' live':''}" data-n="${n}" aria-label="Hoyo ${n}${H.score!=null?', '+H.score+' golpes':''}"><span>${n}</span><i class="sc ${!inP&&H.score!=null?scCls(d):''}">${inP?(H.strokes||'·'):H.score??''}</i></button>`}).join('');
  const sel=$('vchips').querySelector('.hc.on');if(sel&&V.lastHole!==V.sel){const st=$('vchips');st.scrollLeft+=sel.getBoundingClientRect().left-st.getBoundingClientRect().left-st.clientWidth/2+sel.clientWidth/2}
  shotsList();drawMap();
  $('vfoot').textContent=`Se actualiza sola cada 10 segundos.${V.err?' '+V.err:''}`}

function shotsList(){const D=V.D,n=V.sel,H=D.holes[n];if(!H){$('vshots').innerHTML='';return}
  const rows=H.shots.map((s,i)=>{let res;if(s.holed)res='¡embocada!';else if(s.pen)res=PEN[s.pen]+(s.miss&&MISS[s.miss]?', '+MISS[s.miss]:'')||'penalidad';else if(s.miss==='F')res='a calle';else if(s.miss==='O')res=i===0&&H.par>=4?'a calle':'a green'+(s.gdir?' ('+GDIR[s.gdir]+')':'');else if(s.miss)res='fallo '+MISS[s.miss];else res='';
    if(s.bunker)res+=(res?' · ':'')+'búnker';
    return `<li><span class="vn">${i+1}</span><span class="vt"><b>${i===0?'Salida':'Golpe '+(i+1)}${s.club?' · '+esc(clubLab(s.club)):''}${s.kind?' · '+esc({putt:'putt',chip:'chip',pitch:'pitch',bunker:'búnker'}[s.kind]||''):''}</b><small>${esc(res||'—')}</small></span><span class="vm">${s.len!=null?(s.est?'≈ ':'')+s.len+' m':''}</span></li>`}).join('');
  const putts=H.putts.length?`<li><span class="vn p">⛳</span><span class="vt"><b>${H.putts.length} putt${H.putts.length>1?'s':''}</b><small>${H.putts.map(p=>p==='TI'?'tap-in':String(p).replace('.',',')+' m').join(' · ')}</small></span><span class="vm"></span></li>`:'';
  const done=holeDone(n,H),d=H.score!=null?H.score-H.par:null;
  $('vshots').innerHTML=`<div class="card"><div class="shot-h"><h2>Hoyo ${n} <small class="lbl">par ${H.par}${H.m?' · '+H.m+' m':''}</small></h2>${done&&H.score!=null?`<i class="sc ${scCls(d)} big">${H.score}</i>`:''}</div>
    ${rows||putts?`<ol class="vlist">${rows}${putts}</ol>`:`<p class="mut">${n===D.cur?'Todavía no ha empezado este hoyo.':'Sin golpes apuntados.'}</p>`}</div>`}

/* ---------- mapa del hoyo ---------- */
function drawMap(){const D=V.D,n=V.sel,H=D.holes[n],box=$('vmapc');if(!window.L||!H||!H.g||!H.g.c){box.hidden=true;return}box.hidden=false;
  $('vmapt').textContent='Hoyo '+n;const pos=D.pos&&n===D.cur&&Date.now()-D.pos.t<15*60e3?D.pos:null;
  $('vmaps').textContent=pos?'Posición '+ago(Date.now()-pos.t):'';
  if(!V.map){V.map=L.map('vmap',{zoomControl:false,attributionControl:true,maxZoom:21,zoomSnap:0.25,rotate:true,bearing:0,rotateControl:false,touchRotate:false,shiftKeyRotate:false,pitchDrag:false});
    L.control.zoom({position:'bottomright'}).addTo(V.map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:19,maxZoom:21,attribution:'Imágenes © Esri, Maxar, Earthstar Geographics'}).addTo(V.map);
    V.lay=L.layerGroup().addTo(V.map)}
  const g=H.g,shots=H.shots.filter(s=>s.at);const lay=V.lay;lay.clearLayers();
  const dot=(ll,cls,txt,sz=24)=>L.marker(ll,{icon:L.divIcon({className:'mk '+cls,html:txt,iconSize:[sz,sz],iconAnchor:[sz/2,sz/2]}),interactive:false,keyboard:false}).addTo(lay);
  const line=(pts,lab,col,dash)=>{const pl=L.polyline(pts,{color:col,weight:3,opacity:.95,dashArray:dash?'6 6':null,interactive:false}).addTo(lay);if(lab)pl.bindTooltip(lab,{permanent:true,direction:'center',className:'mt'})};
  if(g.t)dot(g.t,'mk-t def','S');if(g.f)dot(g.f,'mk-f','E');if(g.b)dot(g.b,'mk-b','F');dot(g.c,'mk-c','C');
  if(H.pinLL)L.marker(H.pinLL,{icon:L.divIcon({className:'mk-pin',html:'<svg viewBox="0 0 24 32" width="24" height="32" aria-hidden="true"><line x1="3" y1="31" x2="3" y2="2" stroke="#fff" stroke-width="2.5"/><path d="M3 2L22 8L3 14Z" fill="#e0302a" stroke="#fff" stroke-width="1"/></svg>',iconSize:[24,32],iconAnchor:[3,31]}),interactive:false,keyboard:false}).addTo(lay);
  H.shots.forEach((s,i)=>{if(!s.at)return;const nx=H.shots[i+1];let to=nx&&nx.at?nx.at:(!nx?(H.gAt||s.end||(H.putts.length?(H.pinLL||g.c):null)):null);
    const lab=[s.club?clubLab(s.club):'',s.len!=null?(s.est?'≈':'')+s.len+' m':''].filter(Boolean).join(' · ');
    if(s.ob){line([s.at,s.ob],'Out'+(s.club?' · '+clubLab(s.club):''),'#ff5b4f',true);dot(s.ob,'mk-ob','✕',20)}
    if(to&&!s.pen)line([s.at,to],lab||null,'#ffd23f',!nx&&!H.gAt);const m=dot(s.at,'mk-s',String(i+1),20);if(!to&&s.club)m.bindTooltip(esc(clubLab(s.club)),{permanent:true,direction:'right',offset:[12,0],className:'mt'})});
  if(pos){L.circle(pos.ll,{radius:pos.acc||8,weight:1,color:'#2b7bff',fillOpacity:.15,interactive:false}).addTo(lay);dot(pos.ll,'mk-me','',18)}
  /* Orientación: de la salida (o el primer golpe) hacia el green, siempre hacia arriba */
  const from=g.t||(shots[0]&&shots[0].at)||null,pts=[g.c,g.f,g.b,from,H.pinLL,...shots.map(s=>s.at),pos&&hav(pos.ll,g.c)<700?pos.ll:null].filter(Boolean);
  const key=n+'|'+pts.map(p=>p.join(',')).join(';');if(key===V.lastKey&&V.lastHole===n)return;
  const first=V.lastHole!==n;V.lastKey=key;V.lastHole=n;
  if(from&&typeof V.map.setBearing==='function')V.map.setBearing((360-brg(from,g.c))%360);
  V.map.invalidateSize();const sz=V.map.getSize();let D2=30;for(const a of pts)for(const b of pts)D2=Math.max(D2,hav(a,b));
  const z=Math.min(19,Math.log2(156543.03392*Math.cos(g.c[0]*Math.PI/180)/(D2/Math.max(120,sz.y-110))));
  const la=pts.map(p=>p[0]),lo=pts.map(p=>p[1]),c=[(Math.min(...la)+Math.max(...la))/2,(Math.min(...lo)+Math.max(...lo))/2];V.map.setView(c,z,{animate:!first})}

async function load(){if(!/^[A-Za-z0-9_-]{20,64}$/.test(code)){$('vhead').innerHTML='<div><h1>Enlace no válido</h1><p class="lbl">Pide a quien te lo mandó que te lo vuelva a enviar.</p></div>';return}
  const st=await window.storeReady;if(!st||!st.live){V.err='No se puede conectar.';if(V.D)render();else $('vhead').innerHTML='<div><h1>Sin conexión</h1><p class="lbl">Revisa la conexión; la página lo vuelve a intentar sola.</p></div>';return}
  try{const res=await st.live.get(code);V.err='';
    if(!res){V.D=null;$('vhead').innerHTML='<div><h1>Este enlace ya no está activo</h1><p class="lbl">Quien lo compartió ha dejado de compartir o lo ha cambiado por otro.</p></div>';['vsum','vnow','vchips','vshots'].forEach(i=>$(i).innerHTML='');$('vmapc').hidden=true;return}
    const prevCur=V.D&&V.D.cur;V.D=res.data;V.upd=res.updated_at;if(prevCur!==V.D.cur&&V.follow)V.sel=null;render()}
  catch(e){V.err='Sin conexión: lo vuelve a intentar.';if(V.D)render()}}
$('vchips').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b||!V.D)return;V.sel=+b.dataset.n;V.follow=V.sel===V.D.cur;render()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')load()});
window.addEventListener('load',()=>{load();setInterval(()=>{if(document.visibilityState==='visible')load()},10000);setInterval(()=>{if(V.D)render()},30000)});
