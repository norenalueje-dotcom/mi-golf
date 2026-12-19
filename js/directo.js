// Mi golf · Seguimiento en directo: publica la vuelta en curso para quien tenga el enlace
'use strict';
/* El código del enlace se guarda en tus ajustes (S.prof.live = {code, pos}). Solo quien tiene el enlace puede leer la vuelta. */
const LIVE={t:0,busy:false,again:false,rid:null,key:'',last:0,err:'',ok:0};
const liveCfg=()=>S.prof&&S.prof.live&&S.prof.live.code?S.prof.live:null;
const liveUrl=c=>location.origin+location.pathname.replace(/[^/]*$/,'')+'ver.html?c='+encodeURIComponent(c);
function newCode(){const a=new Uint8Array(18);crypto.getRandomValues(a);return btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
const rnd=(ll,k=5)=>ll?[+ll[0].toFixed(k),+ll[1].toFixed(k)]:null;

/* Lo que ven: datos de esta vuelta (hoyos, golpes, putts, greens) y, si lo permites, dónde estás. Nada más. */
function liveSnap(r){const holes={};
  for(const n of r.list){const h=r.holes[n]||null,info=r.info[n-1]||{par:4},g=greenPts(r,n)||{},t=teeOf(r,n);
    const shots=h?h.shots.map((s,i)=>({s,i})).filter(({s})=>hasData(s)||s.at).map(({s,i})=>{const L=typeof shotLenX==='function'&&h?shotLenX(h,i):null;
      return{club:s.club||'',miss:s.miss||'',pen:s.pen?(s.penT||'pen'):'',bunker:!!s.bunker,gdir:s.gdir||'',lie:s.lie||'',kind:s.kind||'',holed:!!s.holed,b:s.b??null,at:rnd(s.at),len:L?Math.round(L.m):null,est:L?!!L.est:false,ob:rnd(obPoint(r,n,i)),end:rnd(estEnd(r,n,i))}}):[];
    holes[n]={par:info.par||4,m:info.m??null,hcp:info.hcp??null,score:h&&holePlayed(h)?score(h):null,manual:!!(h&&h.score!=null),done:holeDone(r,n),strokes:h?(autoScore(h)||0):0,
      shots,putts:h?h.putts.slice():[],gAt:h&&h.gAt?rnd(h.gAt):null,pin:h&&h.pin&&h.pin.d!=null?{d:h.pin.d,l:h.pin.l,s:h.pin.s||''}:null,
      pinLL:rnd(pinLL(r,n,t||null)),g:{c:rnd(g.c),f:rnd(g.f),b:rnd(g.b),t:rnd(t)},dims:gDims(n)}}
  const sm=strokesMap(r),tot=roundTot(r);/* started: */
  return{v:1,name:r.name||'',course:r.course||'',date:r.date||'',tee:r.tee||'',hj:r.hj??null,type:r.type||'',done:!!r.done,started:roundStarted(r),list:r.list.slice(),
    cur:S.playId===r.id?S.hole:null,strokesRec:sm||null,tot:{n:tot.n,score:tot.score,vs:tot.vs,pts:tot.pts},holes}}
function livePos(){const c=liveCfg();if(!c||c.pos===false||!GPS.on||!GPS.pos||Date.now()-GPS.pos.t>120000)return null;return{ll:rnd([GPS.pos.lat,GPS.pos.lon]),acc:Math.round(GPS.pos.acc),t:GPS.pos.t}}
/* Se llama al apuntar algo o al moverte. Sube solo si algo cambió; la posición sola, como mucho cada 30 s. */
function liveSoon(r,delay=1500){if(!liveCfg()||!r)return;LIVE.rid=r.id;clearTimeout(LIVE.t);LIVE.pend=true;LIVE.t=setTimeout(()=>{LIVE.pend=false;livePush()},delay)}
async function livePush(force){const c=liveCfg(),r=LIVE.rid&&S.rounds[LIVE.rid],st=window.GolfStore;if(!c||!r||!st||!st.live)return;
  if(LIVE.busy){LIVE.again=true;return}
  const snap=liveSnap(r),key=JSON.stringify(snap),pos=livePos();
  if(!force&&key===LIVE.key&&(!pos||Date.now()-LIVE.last<30000))return;
  LIVE.busy=true;
  try{await st.live.put(c.code,Object.assign(snap,{pos,sent:Date.now()}));LIVE.key=key;LIVE.last=Date.now();LIVE.err='';LIVE.ok++}
  catch(e){LIVE.err=e&&e.code==='invalid_argument'?'No se puede publicar (¿falta preparar la base de datos?)':'Sin conexión: se publicará en cuanto haya red';if(!(e&&e.code==='invalid_argument'))setTimeout(()=>livePush(),15000)}
  LIVE.busy=false;liveCard();if(LIVE.again){LIVE.again=false;livePush()}}
function liveTick(){if(LIVE.pend)return;const r=S.playId&&S.rounds[S.playId];if(r&&liveCfg())liveSoon(r,800)}

/* ---------- tarjeta en «Más» ---------- */
function liveCardHtml(){const c=liveCfg();
  if(!c)return `<h2>Seguimiento en directo</h2><p>Crea un enlace para que otras personas (familia, amigos…) vean desde su móvil tu vuelta en curso: cuántas llevas, el mapa del hoyo con tus golpes y, si quieres, dónde estás.</p><p class="hint">Solo quien tenga el enlace puede verla. Puedes cortarlo cuando quieras.</p><button class="btn pri" data-a="liveNew">Crear enlace</button>`;
  const url=liveUrl(c.code),r=LIVE.rid&&S.rounds[LIVE.rid]||S.playId&&S.rounds[S.playId];
  return `<h2>Seguimiento en directo</h2><p class="lbl">Enlace activo. Quien lo abra ve la vuelta que estés jugando.</p>
   <input class="in left" readonly value="${esc(url)}" aria-label="Enlace de seguimiento" id="liveUrl">
   <div class="row"><button class="btn pri" data-a="liveShare">Enviar enlace</button><button class="btn" data-a="liveCopy">Copiar</button></div>
   <label class="ckrow"><input type="checkbox" id="livePos" ${c.pos!==false?'checked':''}> Que vean dónde estoy (con el GPS activado)</label>
   <p class="hint" id="liveStat">${esc(LIVE.err||(LIVE.last?'Última publicación: '+new Date(LIVE.last).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})+(r?' · '+(r.name||r.course):''):'Se publica sola mientras juegas.'))}</p>
   <div class="row"><button class="btn" data-a="liveNew2">Cambiar enlace</button><button class="btn danger" data-a="liveOff">Dejar de compartir</button></div>
   <p class="hint">«Cambiar enlace» deja sin acceso a quien tuviera el anterior.</p>`}
function liveCard(){const el=document.getElementById('liveCard');if(el){const v=liveCardHtml();if(el.innerHTML!==v&&document.activeElement&&document.activeElement.id!=='liveUrl')el.innerHTML=v}}
function saveLive(v){S.prof.live=v;S.bagAt=Date.now();queueSave('settings','main',60)}
async function liveAct(a){const st=window.GolfStore,c=liveCfg();
  switch(a){
  case 'liveNew':case 'liveNew2':{if(a==='liveNew2'&&c&&st&&st.live)st.live.del(c.code).catch(()=>{});saveLive({code:newCode(),pos:c?c.pos!==false:true});LIVE.key='';LIVE.last=0;LIVE.err='';
    const r=S.playId&&S.rounds[S.playId]||roundList().find(x=>!x.done)||roundList()[0];if(r){LIVE.rid=r.id;livePush(true)}render();toast(a==='liveNew'?'Enlace creado':'Enlace cambiado: el anterior ya no funciona');return}
  case 'liveOff':if(c&&st&&st.live)st.live.del(c.code).catch(()=>{});delete S.prof.live;S.bagAt=Date.now();queueSave('settings','main',60);LIVE.key='';LIVE.last=0;render();toast('Has dejado de compartir');return;
  case 'liveCopy':if(!c)return;try{await navigator.clipboard.writeText(liveUrl(c.code));toast('Enlace copiado')}catch(e){const i=document.getElementById('liveUrl');if(i){i.select();toast('Mantén pulsado para copiar')}}return;
  case 'liveShare':if(!c)return;if(navigator.share){try{await navigator.share({title:'Mi vuelta en directo',text:'Sigue mi vuelta de golf en directo:',url:liveUrl(c.code)})}catch(e){}}else liveAct('liveCopy');return}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(/^live/.test(b.dataset.a))liveAct(b.dataset.a)});
document.addEventListener('change',e=>{if(e.target.id==='livePos'){const c=liveCfg();if(!c)return;saveLive(Object.assign({},c,{pos:e.target.checked}));LIVE.key='';liveTick();toast(e.target.checked?'Verán dónde estás':'Ya no verán dónde estás')}});
