// Mi golf · Pantallas: empezar vuelta, hoyo, plan
'use strict';
/* ---------- views ---------- */
const seg=(a,opts,cur)=>opts.map(([v,l])=>`<button data-a="${a}" data-v="${esc(v)}" aria-pressed="${String(cur)===String(v)}">${esc(l)}</button>`).join('');
const syncLine=()=>`<p class="sync" id="sync">${esc(syncTxt())}</p>`;
const TABS=[['inicio','Inicio'],['jugar','Jugar'],['stats','Estadísticas'],['mas','Más']];

function langBar(){return `<div class="langbar notr"><button class="link sm" data-a="profLang" data-v="es" aria-pressed="${LANG==='es'}">Español</button> · <button class="link sm" data-a="profLang" data-v="en" aria-pressed="${LANG==='en'}">English</button></div>`}
function vLogin(){const L=S.login;if(L.mode==='up')return vSignup();if(L.mode==='forgot')return vForgot();if(L.mode==='new')return vNewPw();return `<section class="card login"><h1>Mi golf</h1><p class="lbl">Entra con tu cuenta para ver y guardar tus vueltas en el móvil y en el ordenador.</p>
  <label class="fld"><span>Email</span><input class="in left" type="email" id="lgEmail" autocomplete="username" value="${esc(L.email||'')}"></label>
  <label class="fld"><span>Contraseña</span>${pwIn('lgPw','current-password')}</label>
  ${L.msg?`<p class="err" role="alert">${esc(L.msg)}</p>`:''}<button class="btn pri big" data-a="login"${L.busy?' disabled':''}>${L.busy?'Entrando…':'Entrar'}</button><button class="link" data-a="loginMode" data-v="forgot">¿Has olvidado la contraseña?</button><button class="link" data-a="loginMode" data-v="up">¿No tienes cuenta? Crear una</button></section>`}
/* Si algo falla al pintar, mejor un aviso con salida que una pantalla en blanco. No se borra nada: puede haber vueltas sin subir */
function showFail(e){if(!app)return;app.innerHTML=`<section class="card fail" role="alert"><h2>Algo ha fallado al abrir la app</h2><p class="lbl">Prueba a recargar. Lo que tienes apuntado sigue guardado en este móvil y en tu cuenta.</p><div class="row"><button class="btn pri" onclick="location.reload()">Recargar</button><button class="btn" onclick="try{const b=new Blob([localStorage.getItem('golf:cache')||'{}'],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='golf-copia-movil.json';document.body.appendChild(a);a.click();a.remove()}catch(x){}">Descargar copia de este móvil</button></div><p class="hint">Detalle: ${String((e&&(e.message||e))||'desconocido').replace(/[<>&]/g,'').slice(0,200)}</p></section>`}
window.addEventListener('error',ev=>{if(app&&!app.querySelector('*:not(p.mut)'))showFail(ev.error||ev.message)});
function render(){try{render0()}catch(e){console.error(e);showFail(e)}}
function render0(){if(S.login){app.innerHTML=vLogin();tabsEl.innerHTML='';langMount();return}if(S.gate){app.innerHTML=vGate();tabsEl.innerHTML='';langMount();return}if(S.peek&&S.view!=='stats')S.peek=null;saveUi();const keepY=window.scrollY;
  tabsEl.innerHTML=TABS.map(([v,l])=>`<button data-a="tab" data-v="${v}" ${S.view===v?'aria-current="page"':''}>${l}</button>`).join('');
  let html;
  if(S.view==='inicio')html=vHome();
  else if(S.view==='jugar'){const r=S.playId&&S.rounds[S.playId];if(!r)S.playId=null;html=r?(S.pinsView?vPins(r):vHole(r)):vStart()}
  else if(S.view==='hoja'){S.view='jugar';html=vStart()}
  else if(S.view==='stats')html=vStats();
  else html=S.mas==='edit'&&S.edit?vEdit():S.mas==='osm'?vOsm():S.mas==='gk'?vGk():S.mas==='rfeg'?vRfeg():S.mas==='book'?vBook():vMas();
  app.innerHTML=html;langMount();
  modal.hidden=!S.confirm;
  modal.innerHTML=S.confirm?`<div class="mbox" role="dialog" aria-modal="true"><p>${esc(S.confirm.t)}</p><div class="hnav"><button class="btn" data-a="no">${esc(S.confirm.no||'Cancelar')}</button><button class="btn danger" data-a="yes">${esc(S.confirm.ok||'Borrar')}</button></div></div>`:'';
  if(Math.abs(window.scrollY-keepY)>1)window.scrollTo(0,keepY);centerChip();if(typeof gpsAfter==='function')gpsAfter();if(typeof jsAfterRender==='function')jsAfterRender();
}
function centerChip(){const strip=app.querySelector('.holes'),on=strip&&strip.querySelector('.hc.on');if(!on)return;const a=strip.getBoundingClientRect(),b=on.getBoundingClientRect();strip.scrollLeft+=(b.left+b.width/2)-(a.left+a.width/2)}

function holesOpts(c){return [['18','18 hoyos'],['f9','1 a 9'],['b9','10 a 18']]}
const sexL=()=>S.prof.sex==='F'?'damas':'caballeros';
const nrHi=()=>parseHi(S.nr.hi!==''?S.nr.hi:fmtHi(S.prof.hi));
function nrList(c){const N=(c.n||18)===9?9:18;if(N===9||S.nr.holes==='f9')return range(1,9);if(S.nr.holes==='b9')return range(10,18);return S.nr.start==='10'?[...range(10,18),...range(1,9)]:range(1,18)}
function courseResults(){const q=fold(S.nr.q).split(/\s+/).filter(Boolean);const cs=courseList().filter(c=>{const t=fold(c.name+' '+(c.club||''));return q.every(w=>t.includes(w))});
  const rf=`<button class="btn sm rfb" data-a="cpRfOpen" data-back="jugar" data-q="${esc(S.nr.q.trim())}">${S.nr.q.trim().length>=3?`Buscar «${esc(S.nr.q.trim())}» en la RFEG`:'Buscar un campo en la RFEG'}</button>`;
  if(!cs.length)return `<p class="hint">Ningún campo con ese nombre en la app. Tráelo de la RFEG con sus barras y metros:</p>${rf}`;
  return `<ul class="cl">${cs.slice(0,30).map(c=>`<li><button class="ri" data-a="nrCourse" data-id="${esc(c.id)}"><span class="ri-c"><b>${esc(c.name)}</b><small>${esc(c.club||'')}${c.source==='rfeg'?' · RFEG':''}</small></span>${gpsTag(c)}<span class="tees">${(c.tees||[]).map(t=>`<i style="background:${teeCol(t)}"></i>`).join('')}</span></button></li>`).join('')}</ul>${S.nr.q.trim()?`<p class="hint">¿No es ninguno?</p>${rf}`:''}`}
function teeCards(c){const list=nrList(c),par=list.reduce((a,n)=>a+(+((c.holes[n-1]||{}).par)||4),0),nh=list.length,hi=nrHi();
  return (c.tees||[]).map(t=>{const rt=teeRating(t,S.prof.sex),hj=playHcp(hi,rt,par,nh,S.prof.pct),len=list.reduce((a,n)=>a+(+t.m[n-1]||0),0);
    return `<button class="tee" data-a="nrTee" data-v="${esc(t.name)}" aria-pressed="${t.name===S.nr.tee}"><i style="background:${teeCol(t)}"></i><span class="tn"><b>${esc(t.name)}</b><small>${len?len.toLocaleString('es-ES')+' m · ':''}${rt?`Vc ${dec(rt.vc)} · Vs ${esc(rt.vs)}`:'sin valoración de '+sexL()}</small></span><span class="thj">${hj!=null?`<b>${fmtHj(hj)}</b><small>HJ</small>`:rt?'<small>pon tu<br>hándicap</small>':''}</span></button>`}).join('')||'<p class="hint">Este campo no tiene barras guardadas.</p>'}
function vStart(){
  const cs=courseList();const c=S.courses[S.nr.course]||null;
  const tees=c&&Array.isArray(c.tees)?c.tees:[];
  if(c&&tees.length&&!tees.some(t=>t.name===S.nr.tee)){const own=tees.find(t=>teeRating(t,S.prof.sex));S.nr.tee=(own||tees[0]).name}
  const rs=roundList().slice(0,15);
  let hjNote='';
  if(c){const t=tees.find(x=>x.name===S.nr.tee),rt=teeRating(t,S.prof.sex),list=nrList(c),par=list.reduce((a,n)=>a+(+((c.holes[n-1]||{}).par)||4),0),hi=nrHi(),hj=playHcp(hi,rt,par,list.length,S.prof.pct);
    if(hj!=null)hjNote=`<p class="note">Hándicap de juego <b>${fmtHj(hj)}</b>${S.prof.pct!==100?` (al ${S.prof.pct} %)`:''}: ${fmtHi(hi)} × ${rt.vs}/${list.length===9?226:113} + (${dec(list.length===9?rt.vc/2:rt.vc)} − ${par})${list.length===9?' · valor de campo a 9 hoyos aproximado':''}. La app te marca en cada hoyo los golpes que recibes y suma tus puntos Stableford.</p>`;
    else if(t&&!rt)hjNote=`<p class="note">Estas barras no tienen valoración de ${sexL()} en la RFEG, así que no hay hándicap de juego. La vuelta se apunta igual.</p>`}
  const form=cs.length?`<section class="card"><h2>Nueva vuelta</h2>
    <div class="fld"><span>Campo</span>${c?`<div class="pick"><span class="ri-c"><b>${esc(c.name)}</b><small>${esc(c.club||'')}${c.source==='rfeg'?' · datos RFEG':''}</small>${(()=>{const{k,N}=greensDone(c);return k>=N?'':`<button class="lnk gfix" data-a="mapOpen" data-c="${esc(c.id)}">📍 Greenes marcados: ${k} de ${N} · marcar</button>`})()}</span><button class="btn sm" data-a="nrClear">Cambiar</button></div>`
      :`<input class="in left" type="search" id="cq" placeholder="Busca campo o club" value="${esc(S.nr.q)}" autocomplete="off"><div id="cres">${courseResults()}</div>`}</div>
    ${c?`<div class="fld"><span>Barras · valoración de ${sexL()}</span><div class="tees2">${teeCards(c)}</div></div>`:''}
    <div class="two"><label class="fld"><span>Tu hándicap exacto</span><input class="in" inputmode="decimal" data-c="nr.hi" value="${esc(S.nr.hi!==''?S.nr.hi:fmtHi(S.prof.hi))}" placeholder="p. ej. 8,4"></label>
    <label class="fld"><span>Fecha</span><input type="date" class="in" data-c="nr.date" value="${esc(S.nr.date)}"></label></div>
    ${c?`<div class="fld"><span>Hoyos</span><div class="seg wide">${seg('nrHoles',holesOpts(c),S.nr.holes)}</div></div>
    ${S.nr.holes==='18'?`<div class="fld"><span>Empiezas en</span><div class="seg wide">${seg('nrStart',[['1','Hoyo 1'],['10','Hoyo 10']],S.nr.start)}</div></div>`:''}`:''}
    ${hjNote}
    <div class="fld"><span>Tipo</span><div class="seg wide">${seg('nrType',[['entreno','Entreno'],['competicion','Competición']],S.nr.type)}</div></div>
    ${S.nr.type==='competicion'?'<p class="note">Modo competición: la app no te pide distancias con slope y esta vuelta no entra en las estadísticas hasta que la termines. La hoja de vueltas anteriores sí se puede consultar.</p>':''}
    <div class="fld"><span>Modo</span><div class="seg wide">${seg('nrSimple',[['0','Completo'],['1','Simple']],S.nr.simple?'1':'0')}</div></div>
    ${S.nr.simple?'<p class="note">Modo simple: sin banderas, viento ni plan. Apuntas solo golpes, palos, fallos y putts; el GPS da distancias al centro del green. Lo puedes cambiar durante la vuelta.</p>':''}
    ${c?'<button class="btn pri big" data-a="newRound">Empezar vuelta</button>':''}</section>`
   :`<section class="card"><h2>Primero, un campo</h2><p>Búscalo en el mapa (cualquier país), tráelo de la RFEG si está en España, o añádelo a mano.</p><button class="btn pri big" data-a="osmOpen">Buscar en el mapa (cualquier país)</button><button class="btn" data-a="cpRfOpen" data-back="jugar">Buscar en la RFEG (España)</button><button class="btn" data-a="newCourse">Añadir a mano</button></section>`;
  const pend=isAdmin()&&S.users?S.users.filter(u=>u.status==='pending').length:0;if(isAdmin()&&!S.users)loadUsers();
  const welcome=S.prof.hi==null&&!roundList().length&&!isAdmin()?`<section class="card startb"><div><h2>¡Bienvenida/o!</h2><p class="lbl">Antes de la primera vuelta, pon en Más tu hándicap, si juegas con valoración de damas o caballeros y tu bolsa de palos.</p></div><button class="btn pri" data-a="tab" data-v="mas">Ir a Más</button></section>`:'';
  return `<header class="hd"><h1>Mi golf</h1>${syncLine()}</header>${copyNudge()}${pend?`<section class="card startb"><div><h2>${pend} cuenta${pend>1?'s':''} esperando</h2><p class="lbl">Alguien ha pedido entrar en la app.</p></div><button class="btn pri" data-a="tab" data-v="mas">Revisar</button></section>`:''}${typeof reqBanner==='function'?reqBanner():''}${welcome}${form}
  <section class="card"><h2>Vueltas</h2>${rs.length?`<ul class="rl">${rs.map(roundItem).join('')}</ul>`:'<p class="mut">Aún no hay vueltas apuntadas.</p>'}</section>`;
}
function roundItem(r){const t=roundTot(r);
  return `<li><button class="ri" data-a="open" data-id="${esc(r.id)}"><span class="ri-d">${esc(fdate(r.date))}</span><span class="ri-c"><b>${esc(rName(r))}</b><small>${r.name?esc(r.course)+' · ':''}${esc(r.tee||'')} · ${r.type==='competicion'?'Competición':'Entreno'}</small><span class="tag st-${roundState(r)==='Terminada'?'end':roundState(r)==='En juego'?'play':'prep'}">${roundState(r)}</span></span><span class="ri-s">${t.n?`<b>${t.score}</b><small>${esc(fmtPar(t.vs))} · ${t.n} h</small>`:'<small>sin hoyos</small>'}</span></button><button class="x" data-a="askDel" data-id="${esc(r.id)}" aria-label="Borrar vuelta">×</button></li>`}

function holeChip(r,k){const h=r.holes[k];const done=holeDone(r,k),s=holePlayed(h)?score(h):null;const p=(r.info[k-1]||{par:4}).par;
  return `<button class="hc ${k===S.hole?'on':''}${s!=null&&!done?' prog':''}" data-a="go" data-n="${k}" aria-label="Hoyo ${k}${s!=null?(done?', '+s+' golpes':', en juego, '+s+' golpes de momento'):''}"><span>${k}</span><i class="sc ${done?scCls(s-p):''}">${s??''}</i></button>`}
const totBar=t=>t.n?`<b>${esc(fmtPar(t.vs))}</b><small>${t.on?(t.od===0?'= obj.':(t.od>0?'+':'')+t.od+' obj.'):t.score+' golpes'}</small><small>${t.n} h</small>`:'<b>–</b><small>0 h</small>';
const totTxt=t=>t.n?`<b>${t.score}</b><small>${esc(fmtPar(t.vs))}${t.pts!=null?' · '+t.pts+' pts':''} · ${t.n} h</small>${t.on?`<small class="objd ${t.od<=0?'pos':'neg'}">${t.od===0?'en tu objetivo':(t.od>0?'+':'')+t.od+' vs objetivo'}</small>`:''}`:'<small>0 hoyos</small>';

function vHole(r){if(typeof playSimple==='function'&&playSimple())return vHoleS(r);
  if(!r.list.includes(S.hole))S.hole=r.list[0];
  const n=S.hole,info=r.info[n-1]||{par:4},h=ensureHole(r,n),comp=r.type==='competicion',idx=r.list.indexOf(n),prev=r.list[idx-1],next=r.list[idx+1],sm=strokesMap(r),st=sm?sm[n]:null;
  return `<header class="hh">
   <div class="hh-top"><button class="btn ghost sm" data-a="leave">‹ Vueltas</button><div class="hh-meta"><b>${esc(rName(r))}</b><small>${esc(fdate(r.date))} · ${r.name?esc(r.course)+' · ':''}${esc(r.tee)}${r.hj!=null?' · HJ '+esc(fmtHj(r.hj)):''}${comp?' · <span class="tag comp">Competición</span>':''}</small></div><div class="row tight">${themeBtn()}${r.simple?'':'<button class="btn sm" data-a="pins">Plan</button>'}</div></div>
   <div class="holes">${r.list.map(k=>holeChip(r,k)).join('')}</div>
   ${syncLine()}</header>
  <p class="jsback"><button class="link" data-a="jsMode" data-v="sencilla">‹ Volver a la pantalla sencilla</button></p>
  <div class="hb"><button class="hb-g" data-a="${r.simple?'simpleOff':'pins'}" aria-label="${r.simple?'Pasar a modo completo para apuntar la bandera':'Abrir el plan: banderas y objetivos'}"><svg id="hbGreen" class="green" viewBox="0 -6 120 154" aria-hidden="true">${greenSvg(h.pin,true)}</svg><small id="hbPin">${r.simple?'modo simple':esc(pinTxt(h.pin)||'sin bandera')}</small></button>
   <div class="hb-t"><p class="hb-1"><b class="hn">Hoyo ${n}</b> Par <b>${esc(info.par)}</b>${info.m?` · ${esc(info.m)} m`:''}${info.hcp?` · Hcp ${esc(info.hcp)}`:''}</p>${(()=>{const nm=(((S.courses[r.courseId]||{}).holes||[])[n-1]||{}).name;return nm?`<p class="hb-nm notr">${esc(nm)}</p>`:''})()}
    <p class="hb-2">${h.obj!=null?`Objetivo <b class="ob">${esc(h.obj)}</b>`:''}${st>0?` · <span class="rec">recibes ${st}</span>`:st<0?` · <span class="rec">das ${-st}</span>`:''}${windTxt(h.wind)?` · viento ${esc(windTxt(h.wind))}`:''}</p>
    ${h.plan?`<p class="hb-3">${esc(h.plan)}</p>`:''}${typeof wxLine==='function'?wxLine(r,n):''}</div>
   <div class="hb-r" id="tot">${totBar(roundTot(r))}</div>${gpsStrip(r,n)}</div>
  ${roundStarted(r)?'':`<section class="card startb"><div><h2>Vuelta preparada</h2><p class="lbl">Cuando estés en el tee, empieza la vuelta.</p></div><button class="btn pri" data-a="start">Empezar a jugar</button></section>`}
  ${prevCard(r,n)}
  ${guideCard(r,n)}
  ${r.simple?`<p class="simpl">Modo simple: sin bandera ni viento. <button class="link" data-a="simpleOff">Apuntarlos</button></p>`:cardPinWind(h)}
  ${h.shots.map((s,i)=>cardShot(s,i,info,comp,h)).join('')}
  <button class="btn add" data-a="addShot">+ Añadir golpe</button>
  ${cardGreen(h)}
  ${cardScore(h,info,st)}
  <div class="hnav">${prev?`<button class="btn" data-a="go" data-n="${prev}">‹ Hoyo ${prev}</button>`:'<span></span>'}${next?`<button class="btn" data-a="go" data-n="${next}">Hoyo ${next} ›</button>`:(r.done?'<span></span>':'<button class="btn pri" data-a="finish">Terminar vuelta</button>')}</div>`;
}
/* Guías de campo hechas por Norena: foto aérea por hoyo (archivos de la app) y medidas del green [fondo, ancho] en metros. */
const GUIDES={'rfeg-la-barganiza':{path:'guides/la-barganiza/',store:'',t:{1:[43.441075,-5.751006],2:[43.441477,-5.753554],7:[43.439787,-5.749514]},src:'tu libro de agosto de 2025',sl:{1:[[118,-2],[129,-2],[142,-4],[143,-3]],2:[[50,5],[99,8],[148,16]],3:[[47,1],[150,1],[100,1],[68,1]],4:[[49,-2],[102,-4],[84,-4],[149,-7]],5:[[101,-2],[84,2],[151,-1],[101,1],[177,-1]],6:[[113,-4],[148,-8],[154,-9],[158,-9]],7:[[50,2],[99,4],[150,8],[179,11]],8:[[83,4],[89,4],[94,4],[98,4]],9:[[102,-7],[152,-18]],10:[[49,-1],[99,-1],[154,-4]],11:[[46,-2],[101,-4],[84,-4],[150,-7]],13:[[52,4],[100,4],[99,4]],14:[[47,-2],[99,-3]],15:[[51,-5],[103,-5]],16:[[85,4],[92,4],[98,4],[102,5]],17:[[100,2],[151,4]],18:[[101,1]]},g:{1:[22,18],2:[20,17],3:[15,25],4:[24,27],5:[24,15],6:[12,29],7:[23,20],8:[25,26],9:[30,18],10:[22,24],11:[24,33],12:[20,21],13:[15,24],14:[20,19],15:[19,15],16:[22,15],17:[25,23],18:[21,18]}}};
const guideOf=r=>r&&GUIDES[r.courseId]||null;
/* Slope estimado: puntos (distancia, slope−distancia) de tus golpes en ese hoyo y de las placas de tu libro; se interpola. */
function slopePts(r,n){const P=[];const G=guideOf(r);((G&&G.sl&&G.sl[n])||[]).forEach(([d,dl])=>P.push({d,dl,b:1}));
  roundList().filter(x=>x.courseId===r.courseId).forEach(x=>{const h=x.holes[n];if(!h)return;h.shots.forEach(t=>{
    if(t.e!=null&&t.es!=null&&t.e>0)P.push({d:t.e,dl:t.es-t.e});else if(t.b!=null&&t.bs!=null&&t.b>0)P.push({d:t.b,dl:t.bs-t.b})})});
  P.sort((a,b)=>a.d-b.d);const M=[];P.forEach(p=>{const m=M[M.length-1];if(m&&p.d-m.d0<=4){m.ds+=p.d;m.ls+=p.dl;m.k++;m.d=m.ds/m.k;m.dl=m.ls/m.k;m.nb+=p.b?1:0;m.no+=p.b?0:1}else M.push({d0:p.d,d:p.d,ds:p.d,dl:p.dl,ls:p.dl,k:1,nb:p.b?1:0,no:p.b?0:1})});return M}
function slopeEst(r,n,x){if(x==null||!(x>0))return null;const M=slopePts(r,n);if(!M.length)return null;
  let lo=null,hi=null;for(const m of M){if(m.d<=x)lo=m;if(m.d>=x&&!hi)hi=m}
  let dl;if(lo&&hi)dl=hi.d===lo.d?lo.dl:lo.dl+(hi.dl-lo.dl)*(x-lo.d)/(hi.d-lo.d);else{const m=lo||hi;if(Math.abs(m.d-x)>30)return null;dl=m.dl}
  const used=[lo,hi].filter(Boolean);return{v:Math.max(0,Math.round(x+dl)),nb:used.reduce((a,m)=>a+m.nb,0),no:used.reduce((a,m)=>a+m.no,0)}}
function sugHtml(r,n,s,i,k){if(s[k]!=null)return 'con slope';const e=slopeEst(r,n,s[k==='es'?'e':'b']);if(!e)return 'con slope';
  const src=[e.no?`${e.no} medida${e.no>1?'s':''} tuya${e.no>1?'s':''}`:'',e.nb?'tu libro':''].filter(Boolean).join(' y ');
  return `<button type="button" class="sug" data-a="sugUse" data-i="${i}" data-k="${k}" data-v="${e.v}" aria-label="Usar ${uIn(e.v)} ${uL()} con slope, estimado con ${src}" title="Estimado con ${src}">≈ ${uIn(e.v)} · usar</button>`}
function gDims(n){const r=S.rounds[S.playId],G=guideOf(r),v=G&&G.g[n];if(v)return{d:v[0],w:v[1]};const g=r&&greenPts(r,n);return g&&g.dm?{d:g.dm[0],w:g.dm[1]}:null}
function pinXYd(p,dm){const s=Math.min(104/dm.w,122/dm.d),rx=dm.w*s/2,ry=dm.d*s/2,cy=144-ry;const y=144-Math.max(.5,Math.min(dm.d-.5,p.d))*s;
  const hw=rx*Math.sqrt(Math.max(0,1-((y-cy)/ry)**2));let x=60;if(p.s==='I'||p.s==='D'){const off=Math.min(hw,(p.l==null?hw/s/2:p.l)*s);x=p.s==='I'?60-hw+off:60+hw-off}return[x,y]}
function pinXY(p){const y=Math.max(20,Math.min(134,140-p.d*3.2));const hw=52*Math.sqrt(Math.max(0,1-((y-75)/69)**2));
  let x=60;if(p.s==='I'||p.s==='D'){const l=p.l==null?hw/3.2/2:p.l;const off=Math.max(0,hw-Math.min(hw,l*3.2));x=60+(p.s==='I'?-off:off)}return[x,y]}
function greenSvg(p,small,n){const dm=gDims(n==null?S.hole:n),has=p&&p.d!=null;let fl='';
  if(has){const[x,y]=dm?pinXYd(p,dm):pinXY(p);fl=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><line x1="0" y1="0" x2="0" y2="-24" class="pole"/><path d="M0 -24L15 -19L0 -14Z" class="flag"/><circle r="3" class="cup"/></g>`}
  if(dm){const sc=Math.min(104/dm.w,122/dm.d),rx=dm.w*sc/2,ry=dm.d*sc/2;return `<ellipse cx="60" cy="${(144-ry).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" class="gr"/><line x1="${(60-rx*.6).toFixed(1)}" y1="144" x2="${(60+rx*.6).toFixed(1)}" y2="144" class="front"/>${small?'':'<text x="60" y="157" text-anchor="middle">entrada</text>'}${fl}`}
  return `<path d="M60 6C95 6 114 40 112 78C110 118 90 144 60 144C30 144 8 120 8 80C8 40 26 6 60 6Z" class="gr"/><line x1="24" y1="144" x2="96" y2="144" class="front"/>${small?'':'<text x="60" y="157" text-anchor="middle">entrada</text>'}${fl}`}
function rose(act,cur,kind,i,ctrL,ctrV){const di=i!=null?` data-i="${i}"`:'';
  return `<div class="rose">${GRID.map(g=>{
    if(g==='C0')return kind==='wind'?`<button class="ctr" data-a="${act}" data-v=""${di} aria-pressed="${!cur}" aria-label="Sin dirección">·</button>`:`<button class="ctr ok${ctrL?' txt':''}" data-a="${act}" data-v="${ctrV||'O'}"${di} aria-pressed="${cur==='O'}" aria-label="${ctrL||'Acierto'}">${ctrL||'O'}</button>`;
    const lab=kind==='wind'?WIND_L[g]:MISS_L[g];return `<button data-a="${act}" data-v="${g}"${di} aria-pressed="${cur===g}" aria-label="${lab}" title="${lab}">${kind==='wind'?ARROW[OPP[g]]:ARROW[g]}</button>`}).join('')}</div>`}
function cardPinWind(h){const p=h.pin,w=h.wind;
  return `<section class="card pw">
  <div><h2>Bandera<span class="val" id="pinTxt">${esc(pinTxt(p))}</span><button class="link sm simpb" data-a="simpleOn">Modo simple</button></h2>
   <div class="pin-wrap"><div class="gwrap"><svg class="green" id="greenSvg" viewBox="0 -4 120 164" aria-hidden="true">${greenSvg(p)}</svg>${gDims(S.hole)?`<small class="gsz">Green ${gDims(S.hole).d} × ${gDims(S.hole).w} m</small>`:''}</div>
   <div class="pin-in"><div class="pin-2"><label class="mini"><input class="in" inputmode="decimal" data-f="pin.d" value="${esc(uIn(p.d))}" placeholder="–"><span>desde entrada</span></label>
    <label class="mini"><input class="in" inputmode="decimal" data-f="pin.l" value="${esc(uIn(p.l))}" placeholder="–"><span>al borde</span></label></div>
    <div class="seg s3">${[['I','Izq'],['C','Centro'],['D','Dcha']].map(([s,l])=>`<button data-a="pinS" data-v="${s}" aria-pressed="${p.s===s}">${l}</button>`).join('')}</div></div></div></div>
  <div><h2>Viento<span class="val">${esc(windTxt(w))}</span></h2>
   <div class="wind-wrap">${rose('wd',w.dir,'wind')}<div><div class="forces">${FORCES.map(f=>`<button class="ck" data-a="wf" data-v="${f}" aria-pressed="${w.f===f}">${fmtF(f)}</button>`).join('')}</div>
   <p class="hint">Fuerza en palos. Flecha: de dónde viene.</p></div></div></div>
  </section>`}
/* Golpes de madera, híbrido o driver: si van rectos suelen quedar en calle, no en green */
const isWood=c=>/^(Dr|M\d|H\d|W\d|\dW|\dH)$/i.test(String(c||''));
/* ¿Este golpe es de juego corto? (cerca del green o después de fallarlo) */
function nearGreen(h,i,info){if(i===0)return false;const s=h.shots[i],p=h.shots[i-1];if(s.kind)return true;if(s.b!=null)return s.b<=50;
  return !!(p&&p.miss&&p.miss!=='O'&&p.miss!=='F'&&!(i-1===0&&info.par>=4)&&!p.pen)}
const KINDS=[['putt','Putt fuera del green'],['chip','Chip'],['pitch','Pitch'],['bunker','Búnker']];
function resultLab(s,long){const okL=long?'Calle':'Green';let t=s.holed?'Embocada':s.miss==='O'?okL:s.miss==='F'?'Calle':s.miss?'Fallo '+MISS_L[s.miss].toLowerCase():'—';
  if(s.bunker&&!s.holed)t+=' · búnker';if(s.pen)t+=' · '+(PEN_T[s.penT]||'penalidad')+' (+1 golpe)';return t}
function cardShot(s,i,info,comp,h){const tee=i===0,long=tee&&info.par>=4,short=nearGreen(h,i,info),showD=!long||s.showD||hasDist(s);
  const rr=S.rounds[S.playId];const di=(k,lab)=>`<label class="mini"><input class="in" inputmode="decimal" data-f="shot.${i}.${k}" value="${esc(uIn(s[k]))}" placeholder="–"><span${k==='es'||k==='bs'?` id="sl-${i}-${k}"`:''}>${k==='es'||k==='bs'?sugHtml(rr,S.hole,s,i,k):lab}</span></label>`;
  /* El centro de la rosa: en la salida de par 4/5 o con madera es «Calle»; si no, «Green». Debajo se puede cambiar. */
  const ctrF=!long&&isWood(s.club)&&!short;
  return `<section class="card shot${short?' short':''}"><div class="shot-h"><h2>${tee?'Salida':short?'Juego corto':'Golpe '+(i+1)}${s.ns?'<small class="tag nsx">no cuenta</small>':''}${short&&!tee?`<small class="lbl"> · golpe ${i+1}</small>`:''}${s.club?`<span class="val">${esc(clubLab(s.club))}</span>`:''}</h2>${i>0?`<button class="x" data-a="delShot" data-i="${i}" aria-label="Quitar golpe">×</button>`:''}</div>
  ${s.at?`<p class="shot-gps">📍 Ubicación guardada <button class="link inl" data-a="atDel" data-i="${i}">Quitar</button>${(()=>{const L=shotLenX(h,i);return L?` · recorrió <b>${L.est?'≈ ':''}${Math.round(L.m)} m</b>${L.est?(L.err>1?` (± ${Math.round(L.err)} m: no sé si quedó larga, corta o a un lado)`:' (con el primer putt)'):''}`:''})()}</p>`:''}
  ${short?`<div class="kinds" role="group" aria-label="Tipo de golpe">${KINDS.map(([v,l])=>`<button class="ck" data-a="kind" data-i="${i}" data-v="${v}" aria-pressed="${s.kind===v}">${l}</button>`).join('')}</div>`:''}
  ${short?`<div class="dist"><div class="drow one"><span class="dl">A bandera</span>${di('b','metros')}</div></div>`
   :showD?`<div class="dist"><div class="drow${comp?' one':''}"><span class="dl">Entrada</span>${di('e',comp?'metros':'sin slope')}${comp?'':di('es','con slope')}</div><div class="drow${comp?' one':''}"><span class="dl">Bandera</span>${di('b',comp?'metros':'sin slope')}${comp?'':di('bs','con slope')}</div></div>`:`<button class="link" data-a="showD" data-i="${i}">+ Distancias</button>`}
  ${i>0&&s.kind!=='putt'?(()=>{const cur=lieAt(h.shots,i);return `<div class="lies"><span class="lbl">Desde</span>${LIES.filter(([v])=>(v!=='tee'||cur==='tee')&&(v!=='green'||!short||cur==='green')&&(v!=='fringe'||short||cur==='fringe')).map(([v,l])=>`<button class="ck sm lie${s.lie?'':' auto'}" data-a="lie" data-i="${i}" data-v="${v}" aria-pressed="${cur===v}">${lieIc(v,l)}${l}</button>`).join('')}</div>`})():''}
  <p class="cap">Palo</p><div class="clubs">${S.bag.map(c=>`<button class="ck" data-a="club" data-i="${i}" data-v="${esc(c)}" aria-pressed="${s.club===c}">${esc(clubLab(c))}</button>`).join('')}</div>
  ${long||s.kind==='putt'?'':`<div class="aims" role="group" aria-label="Objetivo"><span class="lbl">Apuntaba a</span>${AIM_L.map(([v,l])=>`<button class="ck sm" data-a="aim" data-i="${i}" data-v="${v}" aria-pressed="${(s.aim||'P')===v}">${l}</button>`).join('')}</div>`}
  <p class="cap">Dónde quedó <span class="capv">${esc(resultLab(s,long))}</span></p>
  <div class="missbox"><div class="rosewrap">${rose('miss',s.miss==='F'?'O':s.miss,'miss',i,long||ctrF?'Calle':'Green',ctrF?'F':'O')}</div>
   <div class="extras">${long?'':`<button class="ck" data-a="miss" data-i="${i}" data-v="F" aria-pressed="${s.miss==='F'}">Calle</button><button class="ck" data-a="miss" data-i="${i}" data-v="O" aria-pressed="${s.miss==='O'}">Green</button>`}<button class="ck" data-a="bunk" data-i="${i}" aria-pressed="${!!s.bunker}">Búnker</button>${short||i>0?`<button class="ck" data-a="holed" data-i="${i}" aria-pressed="${!!s.holed}">Embocada</button>`:''}</div></div>
  <details class="more"${s.pen||s.nd||s.ns?' open':''}><summary>Penalidad y más opciones${s.pen?` <span class="capv">${esc(s.penT==='ob'?'Out / perdida':PEN_T[s.penT]||'')}</span>`:''}${s.nd?` <span class="capv">${s.nd==='half'?'Golpe a medias':'Mal golpe'}</span>`:''}</summary>
    <p class="cap">Penalidad (suma 1 golpe)</p><div class="pens">${Object.entries(PEN_T).map(([v,l])=>`<button class="ck pen" data-a="pen" data-i="${i}" data-v="${v}" aria-pressed="${!!s.pen&&(s.penT||'')===v}">${v==='ob'?'Out / perdida':l}</button>`).join('')}</div>
    ${s.pen&&s.penT==='ob'?'<p class="note sm">+1 golpe. Golpe y distancia: el siguiente golpe sale del mismo sitio (ya te lo he añadido). Marca en la rosa hacia dónde se fue.</p>':''}
    <p class="cap">Estadísticas</p><div class="row tight"><button class="ck" data-a="ns" data-i="${i}" aria-pressed="${!!s.ns}">No contar este golpe en las estadísticas</button></div>${s.ns?'<p class="note sm">Suma al resultado del hoyo, pero no entra en golpes ganados, «Qué entrenar» ni las distancias de tus palos.</p>':''}
    ${s.kind==='putt'?'':`<p class="cap">No contar para el palo</p><div class="row tight"><button class="ck" data-a="nd" data-i="${i}" data-v="half" aria-pressed="${s.nd==='half'}">Golpe a medias</button><button class="ck" data-a="nd" data-i="${i}" data-v="bad" aria-pressed="${s.nd==='bad'}">Mal golpe</button></div>${s.nd?'<p class="hint">No cuenta en la distancia ni en la dispersión de este palo. Sí cuenta en el resultado y en los golpes ganados.</p>':''}`}
  </details>
  ${!long&&s.miss==='O'&&!s.holed?gdirBox(s,i):''}
  </section>`}
/* Si cogiste green: dónde quedó respecto a la bandera (sirve para medir el golpe con el primer putt) */
function gdirBox(s,i){return `<div class="gdir"><p class="lbl">En el green, ¿dónde quedó respecto a la bandera?</p><div class="rose sm">${GRID.map(g=>g==='C0'?`<button data-a="gdir" data-i="${i}" data-v="C" aria-pressed="${s.gdir==='C'}" aria-label="Al lado de la bandera">⚑</button>`:`<button data-a="gdir" data-i="${i}" data-v="${g}" aria-pressed="${s.gdir===g}" aria-label="${MISS_L[g]}" title="${MISS_L[g]}">${ARROW[g]}</button>`).join('')}</div><p class="hint">${s.gdir?esc(s.gdir==='C'?'Al lado de la bandera':MISS_L[s.gdir]):'Opcional. Arriba es largo, abajo corto.'}</p></div>`}
const PUTT_Q=[.5,1,1.5,2,3,4,5,6,8,10,12,15],PUTT_QF=[2,3,4,5,6,8,10,12,15,20,25,30,40,50];
/* Si el último golpe fue un putt desde fuera del green (antegreen), ese golpe ya cuenta: aquí van solo los putts desde el green */
function fringePutt(h){const sh=h.shots,k=sh.map((x,i)=>hasData(x)?i:-1).filter(i=>i>=0).pop();return k!=null&&k>=0&&sh[k].kind==='putt'&&!sh[k].holed?k:null}
function cardGreen(h){const n=h.putts.length,fk=fringePutt(h),fs=fk!=null?h.shots[fk]:null;return `<section class="card green-c"><div class="shot-h"><h2>Putts en el green</h2><p class="lbl"><b id="np">${n}</b> putt${n===1?'':'s'}</p></div>
  ${fs?`<p class="note sm"><span>Tu putt desde fuera del green (golpe ${fk+1}${fs.b!=null?`, a ${esc(uIn(fs.b))} ${uL()}`:''}) ya cuenta como golpe. Aquí apunta solo los putts que diste ya en el green.</span>${n?` <button class="link inl" data-a="puttDup">El 1º de aquí es ese mismo putt: quitarlo</button>`:''}</p>`:''}
  <div class="putts">${h.putts.map((p,i)=>`<span class="pt"><small>${i+1}º</small> ${esc(puttTxt(p))}<button data-a="puttDel" data-i="${i}" aria-label="Quitar putt ${i+1}">×</button></span>`).join('')||'<span class="hint">Toca la distancia de cada putt en el green, del primero al último. El último es el que entra. Un putt desde el antegreen va arriba, en juego corto.</span>'}</div>
  <p class="lbl">${UNITS==='yd'?(n?'Siguiente putt, pies:':'Primer putt, pies:'):(n?'Siguiente putt, metros:':'Primer putt, metros:')}</p>
  <div class="pq">${UNITS==='yd'?PUTT_QF.map(f=>`<button class="ck" data-a="puttQ" data-v="${uOutG(f)}">${f}</button>`).join(''):PUTT_Q.map(v=>`<button class="ck" data-a="puttQ" data-v="${v}">${String(v).replace('.',LANG==='en'?'.':',')}</button>`).join('')}<button class="ck" data-a="puttTI" title="Tap-in o dada: termina el hoyo">Tap-in</button></div>
  <div class="padd"><input class="in" id="puttIn" inputmode="decimal" placeholder="${UNITS==='yd'?'otros pies':'otros m'}" enterkeyhint="done" aria-label="Metros del putt"><button class="btn" data-a="puttAdd">Añadir</button></div></section>`}
const objTxt=(s,o)=>s==null||o==null?'':s===o?'objetivo cumplido':s<o?`${o-s} mejor que el objetivo`:`${s-o} por encima del objetivo`;
const netTxt=(s,par,st)=>s==null||st==null?'':`neto ${s-st} · ${ptsOf(s,par,st)} pts`;
function cardScore(h,info,st){const r=S.rounds[S.playId],n=S.hole,a=autoScore(h),s=score(h),d=s!=null?s-info.par:null,done=holeDone(r,n),idx=r.list.indexOf(n),next=r.list[idx+1];
  const nS=h.shots.filter(hasData).length,nP=pens(h),nU=h.putts.length;
  return `<section class="card sc-card${done?' done':''}"><div><h2>Resultado${done?' <span class="tag st-end">Terminado</span>':s!=null?' <span class="tag st-play">En juego</span>':''}</h2><p class="lbl">${h.score!=null?'Ajustado a mano':`${nS} golpe${nS===1?'':'s'}${nP?` + ${nP} de penalidad`:''} + ${nU} putt${nU===1?'':'s'}`}</p></div>
  <div class="scbox"><button class="btn rnd" data-a="sc" data-v="-1" aria-label="Uno menos">−</button><div class="scn"><b id="hs">${s??'–'}</b><small id="hsName">${d==null?'':esc(scName(d))}</small><small id="hsNet">${esc(netTxt(s,info.par,st))}</small><small id="hsObj" class="objd">${esc(objTxt(s,h.obj))}</small></div><button class="btn rnd" data-a="sc" data-v="1" aria-label="Uno más">+</button></div>
  ${h.score!=null?`<button class="link" data-a="scAuto">Volver al cálculo (${a??'–'})</button>`:''}
  ${s==null?'':done?`<button class="link" data-a="holeOpen">Reabrir el hoyo</button>`:`<button class="btn pri big" data-a="holeDone">Hoyo terminado${next?` · ir al ${next}`:''} ›</button><p class="hint">Hasta que lo termines, el hoyo no cuenta en el total.</p>`}</section>`}
/* Este hoyo en otras vueltas: salida, palos, distancias, dónde quedó, bandera, viento y resultado, para decidir rápido */
function prevCard(r,n){const rs=roundList().filter(x=>x.id!==r.id&&x.courseId===r.courseId&&holePlayed(x.holes[n])).slice(0,3);if(!rs.length)return '';
  const info=r.info[n-1]||{par:4},g=greenPts(r,n),tNow=r.holes[n]&&r.holes[n].shots[0]&&r.holes[n].shots[0].at;
  const teeD=x=>{const h=x.holes[n],t=h.shots[0];if(t&&t.at&&g&&g.c)return Math.round(hav(t.at,g.c));return null};
  const now=tNow&&g&&g.c?Math.round(hav(tNow,g.c)):null;
  const dm=v=>String(Math.round(v*10)/10).replace('.',',')+' m';
  const row=x=>{const h=x.holes[n],xi=x.info[n-1]||info,sh=h.shots.filter(hasData),sc=score(h),dd=sc!=null?sc-xi.par:null,td=teeD(x),SG=holeSG(h,xi);
    /* Cada golpe: de dónde sale y dónde queda. Lejos: palo y metros que hizo. Cerca: a cuánto de bandera salía y a cuánto la dejó */
    const shotTxt=(o,i)=>{const k=h.shots.indexOf(o),q=SG.seq[i]||{},nx=q.next,from=q.lie||(i===0?'tee':'fairway'),d0=i===0?null:q.d;
      /* Dónde quedó: el sitio del golpe siguiente (si se sabe) y su distancia a bandera, o los metros del primer putt si quedó en green.
         Si esa distancia no cuadra (más lejos de bandera que desde donde pegaste, sin penalidad), es un «aquí» mal marcado: no se da por buena. */
      const endLie=o.pen?'pen':o.holed?'holed':nx?nx.lie:null,endD=o.holed?0:nx?nx.d:null,near=i>0&&(o.kind||d0!=null&&d0<=50);
      const known=nx&&(nx.putt||nx.s.lie||o.miss||o.bunker),odd=endD!=null&&d0!=null&&!o.pen&&endD>d0+Math.max(25,d0*.5);
      const L=shotLenX(h,k),Lok=L&&!L.est&&!odd&&(d0==null||L.m<=d0*1.3+15)?Math.round(L.m):null;
      const club=`<b>${esc(o.club?clubLab(o.club):'¿palo?')}</b>`;
      const pv=i>0?SG.seq[i-1]:null,said=pv&&!pv.s.pen&&d0!=null;/* la distancia ya sale al final del golpe anterior */
      const left=near?`${club}${d0!=null&&!said?` desde ${dm(d0)}`:''}`:`${club}${Lok!=null?` · ${Lok} m`:d0!=null&&!said?` desde ${Math.round(d0)} m`:''}`;
      const endNm=endLie==='holed'?'Embocada':endLie==='pen'?'Penalidad':endLie&&known?LIE_L[endLie]:'';
      const dir=o.miss&&o.miss!=='O'&&o.miss!=='F'?'fallo '+MISS_L[o.miss].toLowerCase():'';
      const dTxt=endD==null?'':`a ${endD<=60?dm(endD):Math.round(endD)+' m'} de bandera`;
      const right=endLie==='holed'?'Embocada':endLie==='pen'||endD==null?resultLab(o,i===0&&xi.par>=4).toLowerCase()
        :odd?[dir,endNm].filter(Boolean).join(' · ')+(dir||endNm?' · ':'')+`¿${dTxt}? (GPS dudoso)`
        :[dir,[endNm,dTxt].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
      return `<li><span class="pn">${i===0?'S':i+1}</span><span class="sw">${lieIc(from,LIE_L[from]||'')}<span>${left}</span><span class="ar">→</span>${endLie&&(known||endLie==='holed'||endLie==='pen')?lieIc(endLie,endNm):''}<span>${esc(right)}</span></span></li>`};
    /* Cómo era ese día comparado con hoy: «4 m más largo que hoy» */
    const diff=td!=null&&now!=null?td-now:null,dTxt=diff==null?'':Math.abs(diff)<=3?'como hoy':`${Math.abs(diff)} m más ${diff>0?'largo':'corto'} que hoy`;
    const meta=[pinTxt(h.pin)?`⚑ ${esc(pinTxt(h.pin))}`:'',windTxt(h.wind)?`viento ${esc(windTxt(h.wind))}`:'',td!=null?`<b>${td} m al centro</b>${dTxt?` <span class="mut">(${dTxt})</span>`:''}`:''].filter(Boolean).join(' · ');
    return `<div class="pv"><div class="pvh"><b>${esc(fdate(x.date))}</b><span class="lbl">${esc(x.name||'')}${x.tee&&x.tee!==r.tee?' · '+esc(x.tee):''}</span>${sc!=null?`<i class="sc ${scCls(dd)}">${sc}</i>`:''}</div>
     ${meta?`<p class="pvm">${meta}</p>`:''}
     <ol class="pvl">${sh.map(shotTxt).join('')}${h.putts.length?`<li><span class="pn">⛳</span><span>${h.putts.length} putt${h.putts.length>1?'s':''}: ${esc(h.putts.map(puttShort).join(' · '))}</span></li>`:''}</ol></div>`};
  return `<details class="card prevc" ${S.prevClosed?'':'open'}><summary><h2>Otras veces en este hoyo</h2><span class="lbl">${now!=null?`hoy ${now} m al centro`:info.m?`tarjeta ${info.m} m`:''}</span></summary>${rs.map(row).join('')}
   ${now==null?'<p class="hint">Si tocas «Salida aquí» en el tee, te digo si hoy las barras están más adelante o más atrás que otros días.</p>':''}</details>`}

function sheetTable(rows,first,foot){return `<div class="scroll"><table class="sheet"><thead><tr><th>${first}</th><th>Pos. band.</th><th>Viento</th><th>Palo tee</th><th>Fallo</th><th>Entrada</th><th>Bandera</th><th>Palo</th><th>Fallo</th><th>Putts</th><th>Nº</th><th>Obj.</th><th>Res.</th><th>Pts</th></tr></thead><tbody>${rows.map(sheetRow).join('')}</tbody>${foot||''}</table></div>`}
function sheetRow({lab,sub,r,n}){const h=r.holes[n],info=r.info[n-1]||{par:4};
  const head=`<th>${esc(lab)}${sub?`<small>${esc(sub)}</small>`:''}</th>`;
  if(!holePlayed(h))return `<tr>${head}<td colspan="13" class="mut">${h&&h.obj!=null?'objetivo '+esc(h.obj):'—'}</td></tr>`;
  const sh=h.shots.filter(hasData),t=sh[0]||{},ap=info.par===3?sh.filter((s,i)=>i>0||hasDist(s)):sh.slice(1);
  const L=f=>ap.map(f).join('<br>');const s=score(h),sm=strokesMap(r),pt=sm?ptsOf(s,info.par,sm[n]):null;
  return `<tr>${head}<td>${esc(pinTxt(h.pin))}</td><td>${esc(windTxt(h.wind))}</td><td>${esc(clubLab(t.club))}</td><td>${esc(missSym(t))}</td><td>${L(x=>esc(dd(x.e,x.es)))}</td><td>${L(x=>esc(dd(x.b,x.bs)))}</td><td>${L(x=>esc(clubLab(x.club)))}</td><td>${L(x=>esc(missSym(x)))}</td><td>${esc(h.putts.map(puttShort).join(', '))}</td><td>${h.putts.length}</td><td class="${h.obj==null?'':s<=h.obj?'pos':'neg'}">${h.obj??''}</td><td class="res"><i class="sc ${scCls(s-info.par)}">${s}</i></td><td>${pt??''}</td></tr>`}

function vPlanObj(r){const sm=strokesMap(r);const hist=roundList().filter(x=>x.id!==r.id&&x.courseId===r.courseId);
  let tot=0,par=0,cnt=0;r.list.forEach(n=>{const o=(r.holes[n]||{}).obj;par+=(r.info[n-1]||{}).par||4;if(o!=null){tot+=o;cnt++}});
  return `<section class="card"><h2>Rellenar de golpe</h2><p class="lbl">Luego ajustas hoyo a hoyo con − y +.</p><div class="row">
    <button class="btn sm" data-a="objFill" data-v="par">Par en todos</button>${sm?'<button class="btn sm" data-a="objFill" data-v="net">Par + golpes que recibes</button>':''}${hist.length?`<button class="btn sm" data-a="objFill" data-v="avg">Tu media en cada hoyo (${hist.length} vueltas)</button>`:''}<button class="btn sm ghost" data-a="objFill" data-v="clear">Borrar</button></div>
    <p class="objsum">Objetivo total: <b>${cnt?tot:'–'}</b>${cnt?` (${esc(fmtPar(tot-r.list.filter(n=>(r.holes[n]||{}).obj!=null).reduce((a,n)=>a+((r.info[n-1]||{}).par||4),0)))})`:''} · ${cnt} de ${r.list.length} hoyos</p></section>
  <section class="card"><h2>Hoyo a hoyo</h2><p class="lbl">El resultado que esperas hacer y, si quieres, tu plan (palo de salida, a dónde apuntar…).</p>
   <div class="objs">${r.list.map(n=>{const h=r.holes[n]||{},info=r.info[n-1]||{},o=h.obj,s0=sm?sm[n]:0;
     const prev=hist.map(x=>x.holes[n]).filter(holePlayed).map(score),avg=prev.length?prev.reduce((a,b)=>a+b,0)/prev.length:null;
     return `<div class="objrow"><div class="pn"><b>${n}</b><small>Par ${esc(info.par||'')}${info.hcp?' · Hcp '+esc(info.hcp):''}</small>${s0>0?`<small class="rec">recibes ${s0}</small>`:''}</div>
      <div class="ostep"><button class="btn rnd sm2" data-a="objS" data-n="${n}" data-v="-1" aria-label="Hoyo ${n}: uno menos">−</button><b class="ov ${o==null?'mut':scCls(o-(info.par||4))}">${o??'–'}</b><button class="btn rnd sm2" data-a="objS" data-n="${n}" data-v="1" aria-label="Hoyo ${n}: uno más">+</button></div>
      <div class="onote"><input class="in left" data-pn="${n}" value="${esc(h.plan||'')}" placeholder="Plan (opcional)" maxlength="120" aria-label="Plan del hoyo ${n}">${avg!=null?`<small>Tu media aquí: ${dec(avg)}</small>`:''}</div></div>`}).join('')}</div></section>
  <div class="hnav"><button class="btn pri" data-a="pinsBack">Listo</button></div>`}
function vPins(r){const P=S.pinMsg||{};const set=r.list.filter(n=>r.holes[n]&&r.holes[n].pin&&r.holes[n].pin.d!=null).length;const pt=S.planTab||'pins';
  const head=`<header class="hd"><button class="btn ghost sm" data-a="pinsBack">‹ Hoyo ${S.hole}</button><h1>Plan de la vuelta</h1><p class="lbl">${esc(r.course)} · ${set} banderas · ${r.list.filter(n=>(r.holes[n]||{}).obj!=null).length} objetivos</p></header>
  ${r.done?'':roundStarted(r)?'':`<section class="card startb"><div><h2>Empezar a jugar</h2><p class="lbl">Prepara aquí banderas y objetivos. En el tee del ${r.list[0]}, toca para empezar.</p></div><button class="btn pri" data-a="start">Empezar</button></section>`}
  <section class="card"><h2>Datos de la vuelta</h2><div class="two"><label class="fld"><span>Fecha</span><input class="in left" type="date" data-rf="date" value="${esc(r.date||'')}"></label>
   <label class="fld"><span>Nombre (opcional)</span><input class="in left" data-rf="name" maxlength="60" value="${esc(r.name||'')}" placeholder="p. ej. Copa de Navidad"></label></div>
   <p class="hint">El nombre sale en la lista de vueltas, en la hoja y arriba en cada hoyo. Si lo dejas vacío, sale el campo.</p></section>
  <div class="seg wide">${seg('planTab',[['pins','Banderas'],['obj','Objetivos']],pt)}</div>`;
  if(pt==='obj')return head+vPlanObj(r);
  return head+`
  ${HAS_AI?'':'<!--'}<section class="card"><h2>Leer la hoja de posiciones</h2><p class="lbl">Haz una foto a la hoja de banderas de la competición y Claude rellena todos los hoyos. Revísalos después.</p>
   <div class="row"><label class="btn pri file ${P.busy?'busy':''}">${P.busy?'Leyendo la hoja…':'Elegir foto'}<input type="file" accept="image/jpeg,image/png,image/webp" multiple id="pinImg" ${P.busy?'disabled':''}></label></div>${P.msg?`<p class="note">${esc(P.msg)}</p>`:''}</section>${HAS_AI?'':'-->'}
  ${HAS_AI?'':ocrCard(r)}
  ${HAS_AI?'':`<section class="card"><h2>Pegar banderas</h2><p class="lbl">Pega aquí el texto de las banderas, un hoyo por línea: hoyo, metros desde la entrada y metros al borde con I o D (o C si está centrada). Por ejemplo:</p><pre class="ex">1 16 6D\n2 15 3I\n3 12 C</pre>
   <textarea class="in left ta" id="pinTxt" rows="6" placeholder="1 16 6D" aria-label="Texto de las banderas"></textarea><div class="row"><button class="btn pri" data-a="pinPaste">Rellenar banderas</button></div>${P.msg?`<p class="note">${esc(P.msg)}</p>`:''}</section>`}
  <section class="card"><h2>Hoyo a hoyo</h2><p class="lbl">Metros desde la entrada del green y metros al borde (izquierdo o derecho). Si está centrada, toca Centro.</p>
   <div class="pins">${r.list.map(n=>{const h=r.holes[n]||{},p=h.pin||{},info=r.info[n-1]||{};return `<div class="pinrow"><div class="pn"><b>${n}</b><small>Par ${esc(info.par||'')}</small></div><svg class="green mini" id="g-${n}" viewBox="0 0 120 150" aria-hidden="true">${greenSvg(p,true,n)}</svg>
     <div class="pf"><label class="mini"><input class="in" inputmode="decimal" data-pf="${n}.d" value="${esc(p.d??'')}" placeholder="–" aria-label="Hoyo ${n}: metros desde la entrada"><span>entrada</span></label><label class="mini"><input class="in" inputmode="decimal" data-pf="${n}.l" value="${esc(p.l??'')}" placeholder="–" aria-label="Hoyo ${n}: metros al borde"><span>borde</span></label>
     <div class="seg s3">${[['I','I'],['C','C'],['D','D']].map(([v,l])=>`<button data-a="pinSide" data-n="${n}" data-v="${v}" aria-pressed="${p.s===v}" aria-label="${{I:'Izquierda',C:'Centro',D:'Derecha'}[v]}">${l}</button>`).join('')}</div></div></div>`}).join('')}</div></section>
  <div class="hnav"><button class="btn pri" data-a="pinsBack">Listo</button></div>`}
function roundSGLine(r){const c={drive:0,app:0,atg:0,putt:0};let tot=0,th=0,ok=0,nn=0;const base=S.st.base||'me',ctx=sgCtx(base);
  for(const n of r.list){const h=r.holes[n];if(!holePlayed(h))continue;const H=holeSG(h,r.info[n-1]||{par:4},ctx);if(H.total!=null){tot+=H.total;th++}H.seq.forEach(x=>{if(x.ns)return;nn++;if(x.sg!=null){ok++;c[x.cat]+=x.sg}})}
  if(!th)return '';return `<div class="sgline"><span>Golpes ganados ${esc(BASE_L[base])} <b class="${sgCls(tot)}">${sgn(tot)}</b></span>${CATS.map(([k,l])=>`<span>${l} <b class="${sgCls(c[k])}">${sgn(c[k])}</b></span>`).join('')}</div>`}
