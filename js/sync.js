// Mi golf · Guardado local y sincronización con la cuenta
'use strict';
/* ---------- storage and sync ---------- */
function loadCache(){const c=LS.get('golf:cache');
  if(c){for(const id in c.courses||{}){const x=normCourse(c.courses[id]);if(x)S.courses[id]=x}
    for(const id in c.rounds||{}){const x=normRound(c.rounds[id]);if(x)S.rounds[id]=x}
    for(const id in c.lm||{}){const x=typeof normLm==='function'?normLm(c.lm[id]):null;if(x)S.lm[id]=x}
    if(Array.isArray(c.bag)&&c.bag.length){S.bag=c.bag.map(String);S.bagAt=c.bagAt||0}if(c.prof&&typeof c.prof==='object')S.prof=Object.assign(S.prof,c.prof)}
  const u=LS.get('golf:ui');if(u){/* Al abrir la app se empieza siempre en Inicio; la vuelta y el hoyo abiertos se recuerdan */S.view='inicio';if(u.playId)S.playId=u.playId;if(u.hole)S.hole=+u.hole||1;
    if(u.hoja)Object.assign(S.hoja,u.hoja);if(u.st)Object.assign(S.st,u.st);
    if(u.nr){S.nr.course=u.nr.course||'';S.nr.tee=u.nr.tee||'';S.nr.type=u.nr.type==='competicion'?'competicion':'entreno';S.nr.simple=!!u.nr.simple}}}
let cacheT=0;
const writeCache=()=>{clearTimeout(cacheT);LS.set('golf:cache',{uid:S.uid||null,courses:S.courses,rounds:S.rounds,lm:S.lm,bag:S.bag,bagAt:S.bagAt,prof:S.prof})};
function cacheSoon(){clearTimeout(cacheT);cacheT=setTimeout(writeCache,250)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')writeCache()});window.addEventListener('pagehide',writeCache);
function saveUi(){LS.set('golf:ui',{view:S.view,playId:S.playId,hole:S.hole,hoja:S.hoja,st:S.st,nr:{course:S.nr.course,tee:S.nr.tee,type:S.nr.type,simple:!!S.nr.simple}})}
const SYNC={cargando:'Conectando…',ok:'Guardado en tu cuenta',guardando:'Guardando…',local:'Guardado solo en este dispositivo','sin conexión':'Sin conexión: guardado en el móvil, se subirá luego',lento:'Aún sin conexión: trabajas en local','solo lectura':'Esta copia no puede guardar en tu cuenta',lleno:'La base de datos está llena'};
const syncTxt=()=>SYNC[S.sync]||'';
function setSync(s){S.sync=s;const el=document.getElementById('sync');if(el)el.textContent=syncTxt()}
const Q={};
function objFor(col,id){return col==='rounds'?S.rounds[id]:col==='courses'?S.courses[id]:col==='lm'?S.lm[id]:col==='settings'?{bag:S.bag,prof:S.prof,updatedAt:S.bagAt}:null}
function queueSave(col,id,delay=700){cacheSoon();if(!db)return;const k=col+'/'+id;const q=Q[k]||(Q[k]={busy:false,again:false,t:0});clearTimeout(q.t);q.t=setTimeout(()=>flush(col,id),delay);if(S.ready)setSync('guardando')}
async function flush(col,id,retried){const k=col+'/'+id,q=Q[k];if(q.busy){q.again=true;return}
  const o=objFor(col,id);if(!o)return;q.busy=true;const at=o.updatedAt;
  try{await db.doc(k).set(clean(o));if(o.updatedAt===at&&o._dirty)delete o._dirty;if(col==='courses'){if(o._cat)delete o._cat;if(typeof catPush==='function')catPush(id,o)}cacheSoon();if(S.ready)setSync('ok')}
  catch(e){const c=e&&e.code;
    if(c==='unavailable'&&!retried){q.busy=false;setTimeout(()=>flush(col,id,true),1500+Math.random()*1500);return}
    setSync(c==='invalid_argument'?'solo lectura':c==='quota_exceeded'?'lleno':'sin conexión')}
  q.busy=false;if(q.again){q.again=false;flush(col,id)}}
function touch(r){r.updatedAt=Date.now();r._dirty=true;queueSave('rounds',r.id);if(typeof liveSoon==='function')liveSoon(r)}
async function remove(col,id){delete S[col][id];cacheSoon();if(!db)return;DEL.add(id);LS.set('golf:del',[...DEL]);
  try{await db.doc(col+'/'+id).delete();DEL.delete(id);LS.set('golf:del',[...DEL])}catch(e){}}
function mergeDoc(col,c){const id=c.doc.id,store=S[col];
  if(DEL.has(id)){db.doc(col+'/'+id).delete().then(()=>{DEL.delete(id);LS.set('golf:del',[...DEL])}).catch(()=>{});return false}
  if(c.type==='removed'){if(store[id]&&!store[id]._dirty){delete store[id];return true}return false}
  const d=c.doc.data();if(!d)return false;const loc=store[id];
  if(loc&&(loc.updatedAt||0)>=(d.updatedAt||0))return false;
  let x=Object.assign(clone(d),{id});if(col==='rounds'){x=normRound(x);if(!x)return false}else if(col==='lm'){x=typeof normLm==='function'?normLm(x):null;if(!x)return false}else{x=normCourse(x);if(!x)return false}
  store[id]=x;return true}
function subscribe(){
  const first={rounds:false,courses:false};
  const timer=setTimeout(()=>{if(!S.ready)setSync('lento')},10000);
  const done=()=>{if(first.rounds&&first.courses&&!S.ready){S.ready=true;clearTimeout(timer);setSync('ok');
    for(const col of ['rounds','courses'])for(const id in S[col])if(S[col][id]._dirty)queueSave(col,id,80)}};
  for(const col of ['rounds','courses']){
    db.collection(col).onSnapshot(snap=>{let ch=false;
      for(const c of snap.docChanges())if(mergeDoc(col,c))ch=true;
      if(!snap.metadata.fromCache&&!first[col]){first[col]=true;const ids=new Set(snap.docs.map(d=>d.id));
        for(const id in S[col])if(!ids.has(id)&&!S[col][id]._dirty&&!S[col][id]._cat){delete S[col][id];ch=true}
        done()}
      if(ch){cacheSoon();softRender()}
    },()=>{clearTimeout(timer);setSync('sin conexión')});}
  {let lmFirst=false;db.collection('lm').onSnapshot(snap=>{let ch=false;
    for(const c of snap.docChanges())if(mergeDoc('lm',c))ch=true;
    if(!snap.metadata.fromCache&&!lmFirst){lmFirst=true;const ids=new Set(snap.docs.map(d=>d.id));
      for(const id in S.lm)if(!ids.has(id)&&!S.lm[id]._dirty){delete S.lm[id];ch=true}
      for(const id in S.lm)if(S.lm[id]._dirty)queueSave('lm',id,200)}
    if(ch){cacheSoon();softRender()}},()=>{})}
  db.doc('settings/main').onSnapshot(d=>{if(!d.exists)return;const v=d.data();
    if((v.updatedAt||0)>(S.bagAt||0)){if(Array.isArray(v.bag)&&v.bag.length)S.bag=v.bag.map(String).slice(0,24);if(v.prof&&typeof v.prof==='object')S.prof=Object.assign({hi:null,sex:'F',pct:100},v.prof);if(S.prof.lang&&S.prof.lang!==LANG)setTimeout(()=>setLang(S.prof.lang),0);if(S.prof.units&&S.prof.units!==UNITS)setTimeout(()=>setUnits(S.prof.units),0);S.bagAt=v.updatedAt;cacheSoon();softRender()}},()=>{});
}
let PTR=false,PEND=false;
document.addEventListener('pointerdown',()=>{PTR=true},true);
document.addEventListener('pointerup',()=>{PTR=false;if(PEND){PEND=false;setTimeout(softRender,0)}},true);
document.addEventListener('pointercancel',()=>{PTR=false},true);
function softRender(){if(PTR){PEND=true;return}const a=document.activeElement;if(a&&app.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)){S.pendingRender=true;return}render()}
