// Mi golf · Campos compartidos: traerlos de la RFEG, quién los mantiene, propuestas de cambio y hándicap de la RFEG
'use strict';
/* ---------- Quién puede cambiar cada campo del catálogo ----------
   Cualquier cuenta aprobada añade campos (quedan a su nombre). Solo los cambia quien los añadió o la administradora.
   Si otra persona cambia algo, se queda en su copia y puede proponérselo a quien lo mantiene. */
const myId=()=>S.me&&S.me.user_id||S.uid||null;
const myName=()=>S.me&&(S.me.name||S.me.email)||'';
const catHas=id=>!!(S.catOwn&&S.catOwn.has(id));
function canEditCat(id){if(isAdmin())return true;if(!S.catOwn)return false;if(!S.catOwn.has(id))return true;return S.catOwn.get(id)===myId()}
function ownerName(id){const d=S.catData&&S.catData.get(id),o=S.catOwn&&S.catOwn.get(id);if(o&&o===myId())return 'ti';return d&&d.ownerName||'Norena'}
function catPush(id,o){const st=window.GolfStore;if(!st||!st.catalog||!S.catOwn||!canEditCat(id))return;
  if(!catHas(id)&&!o.ownerName)o.ownerName=myName();const data=catClean(o);
  st.catalog.put(id,data).then(()=>{if(!S.catOwn.has(id))S.catOwn.set(id,myId());S.catData.set(id,data)}).catch(()=>{})}
/* Comparación estable (sin depender del orden de las claves) */
const SKIP_CMP=new Set(['updatedAt','_dirty','_cat','ownerName']);
function stable(v){if(Array.isArray(v))return '['+v.map(stable).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).filter(k=>!SKIP_CMP.has(k)&&v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';return JSON.stringify(v===undefined?null:v)}
const catBase=id=>S.catData&&S.catData.has(id)?normCourse(Object.assign(clone(S.catData.get(id)),{id})):null;
function hasPrivate(c){if(!c||!catHas(c.id)||canEditCat(c.id))return false;const b=catBase(c.id);return !!b&&stable(b)!==stable(c)}

/* ---------- Qué cambia entre dos versiones de un campo ---------- */
const GPS_L={c:'centro del green',f:'entrada del green',b:'fondo del green',t:'salida'};
function diffCourse(a,b){const out=[],n0=v=>v==null||v===''?'–':v;a=a||{};b=b||{};
  if((a.name||'')!==(b.name||''))out.push(`Nombre: ${a.name||'–'} → ${b.name||'–'}`);
  const N=Math.max((a.holes||[]).length,(b.holes||[]).length);
  for(let i=0;i<N;i++){const x=(a.holes||[])[i]||{},y=(b.holes||[])[i]||{};
    if(+x.par!==+y.par)out.push(`Hoyo ${i+1}: par ${n0(x.par)} → ${n0(y.par)}`);
    if((x.hcp??null)!==(y.hcp??null))out.push(`Hoyo ${i+1}: hándicap ${n0(x.hcp)} → ${n0(y.hcp)}`)}
  const tn=new Set([...(a.tees||[]),...(b.tees||[])].map(t=>t.name));
  for(const name of tn){const x=(a.tees||[]).find(t=>t.name===name),y=(b.tees||[]).find(t=>t.name===name);
    if(!x){out.push(`Barras nuevas: ${name}`);continue}if(!y){out.push(`Quita las barras ${name}`);continue}
    for(let i=0;i<N;i++){const p=x.m[i]??null,q=y.m[i]??null;if(p!==q)out.push(`${name}, hoyo ${i+1}: ${n0(p)} → ${n0(q)} m`)}
    for(const s of ['F','M']){const p=(x.rating||{})[s]||{},q=(y.rating||{})[s]||{};if(p.vc!==q.vc||p.vs!==q.vs)out.push(`${name} ${s==='F'?'damas':'caballeros'}: Vc ${n0(p.vc!=null?dec(p.vc):null)} → ${n0(q.vc!=null?dec(q.vc):null)} · Vs ${n0(p.vs)} → ${n0(q.vs)}`)}}
  const ga=a.gps||{},gb=b.gps||{};const hs=[...new Set([...Object.keys(ga),...Object.keys(gb)])].sort((p,q)=>p-q);
  for(const h of hs){for(const k of ['c','f','b','t']){const p=(ga[h]||{})[k],q=(gb[h]||{})[k];
    if(!p&&q)out.push(`Hoyo ${h}: marca ${GPS_L[k]}`);else if(p&&!q)out.push(`Hoyo ${h}: quita ${GPS_L[k]}`);
    else if(p&&q){const d=hav(p,q);if(d>=2)out.push(`Hoyo ${h}: mueve ${GPS_L[k]} ${Math.round(d)} m`)}}}
  return out}
const diffList=(L,max=10)=>L.length?`<ul class="dif">${L.slice(0,max).map(x=>`<li>${esc(x)}</li>`).join('')}${L.length>max?`<li class="mut">y ${L.length-max} cambio${L.length-max>1?'s':''} más</li>`:''}</ul>`:'<p class="mut">Sin diferencias.</p>';

/* ---------- Traer un campo de la RFEG ---------- */
const STOPW=new Set(['real','club','de','del','golf','la','las','el','los','campo','municipal','recorrido','y','c','g','rcg','cg','rc']);
const keyW=s=>fold(s).replace(/\(.*?\)/g,' ').split(/[^a-z0-9]+/).filter(w=>w&&!STOPW.has(w));
function sameCourse(slug,course,title){const all=courseList();
  const exact=all.find(c=>c.rfeg&&c.rfeg.slug===slug&&fold(c.rfeg.course)===fold(course));if(exact)return exact;
  const tw=new Set([...keyW(course),...keyW(title)]);
  return all.find(c=>{if(c.rfeg)return false;const w=keyW(c.name);return w.length&&w.every(x=>tw.has(x))})||null}
const slugW=s=>fold(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function rfegCourse(D,k){const R=D.courses[k],multi=D.courses.length>1;const N=R.n===9?9:18;
  return {id:'rfeg-'+D.slug+(multi?'-'+slugW(R.name):''),name:R.name.slice(0,60),club:D.title||'',source:'rfeg',url:'https://rfegolf.es/club/'+D.slug,rfeg:{slug:D.slug,course:R.name},n:N,
    holes:range(1,N).map(n=>{const h=R.holes[n-1]||{};return{par:+h.par||4,hcp:h.hcp!=null?+h.hcp:null}}),
    tees:R.tees.slice(0,8).map(t=>({name:t.name.slice(0,30),m:range(1,N).map(n=>t.m[n-1]!=null?+t.m[n-1]:null),rating:t.rating||{}}))}}
function rfState(){return S.rf||(S.rf={q:'',busy:false,msg:'',clubs:null,data:null,back:'mas'})}
async function rfCall(action,body){const st=await window.storeReady;if(!st||!st.rfeg)throw{message:'Sin conexión con tu cuenta.'};return st.rfeg(action,body)}
async function rfSearch(q){const R=rfState();q=String(q||'').trim();R.q=q;if(q.length<3){R.msg='Escribe al menos 3 letras del club o una provincia.';render();return}
  R.busy='search';R.msg='';R.clubs=null;R.data=null;render();
  try{const d=await rfCall('search',{q});R.clubs=d.clubs||[];if(!R.clubs.length)R.msg=`La RFEG no tiene ningún club con «${q}». Prueba con otra palabra del nombre (por ejemplo, sin «Club de Golf») o con la provincia.`}
  catch(e){R.msg=e&&e.message||'No se ha podido buscar en la RFEG.'}R.busy=false;render()}
async function rfClub(slug){const R=rfState();R.busy='club:'+slug;R.msg='';render();
  try{const d=await rfCall('club',{slug});if(!d.courses||!d.courses.length){R.msg='Ese club no tiene recorridos con tarjeta en la RFEG (o no he sabido leerla). Puedes añadirlo a mano.';R.data=null}else R.data=d}
  catch(e){R.msg=e&&e.message||'No se ha podido leer el club.'}R.busy=false;render();window.scrollTo(0,0)}
function rfAdd(k){const R=rfState(),D=R.data;if(!D)return;const c=rfegCourse(D,k);
  if(S.courses[c.id]){rfUse(c.id);return}
  c.ownerName=myName();c.updatedAt=Date.now();c._dirty=true;S.courses[c.id]=normCourse(c);queueSave('courses',c.id,60);toast('Campo añadido: '+c.name);rfUse(c.id)}
function rfUpdate(k,id){const R=rfState(),D=R.data,old=S.courses[id];if(!D||!old)return;const c=rfegCourse(D,k);
  const nc=Object.assign({},old,{club:c.club,source:'rfeg',url:c.url,rfeg:c.rfeg,n:c.n,holes:c.holes,tees:c.tees,updatedAt:Date.now(),_dirty:true});delete nc._cat;
  S.courses[id]=normCourse(nc);queueSave('courses',id,60);
  toast(canEditCat(id)?'Datos de la RFEG puestos en «'+old.name+'»':'Datos de la RFEG guardados en tu copia. Puedes proponérselos a '+ownerName(id)+'.');rfUse(id)}
function rfUse(id){const R=rfState();if(R.back==='jugar'){S.nr.course=id;S.nr.q='';S.view='jugar';S.mas='main'}else{S.mas='main'}S.rf=null;render();window.scrollTo(0,0)}
function vRfeg(){const R=rfState(),D=R.data;
  const head=`<header class="hd"><button class="btn ghost sm" data-a="cpRfBack">‹ ${R.back==='jugar'?'Nueva vuelta':'Más'}</button><h1>Campo de la RFEG</h1></header>`;
  if(D){const multi=D.courses.length>1;
    return head+`<section class="card"><h2>${esc(D.title||'Club')}</h2><p class="lbl">${multi?'Este club tiene varios recorridos. Añade el que vayas a jugar.':'Datos de la tarjeta oficial: par, hándicap de cada hoyo, metros y valoración de cada barra.'}</p>
     <ul class="rfl">${D.courses.map((C,k)=>{const c=rfegCourse(D,k),same=S.courses[c.id]||sameCourse(D.slug,C.name,D.title),par=c.holes.reduce((a,h)=>a+(+h.par||0),0);
      return `<li><div class="ri-c"><b>${esc(C.name)}</b><small>${c.n} hoyos · par ${par} · ${esc(c.tees.map(t=>t.name).join(', ')||'sin barras')}</small><span class="tees">${c.tees.map(t=>`<i style="background:${teeColor(t.name)}"></i>`).join('')}</span></div>
       ${same?`<p class="note">Ya está en la app como <b>${esc(same.name)}</b>.</p><div class="row"><button class="btn pri sm" data-a="cpRfUse" data-id="${esc(same.id)}">Usar «${esc(same.name)}»</button><button class="btn sm" data-a="cpRfUpd" data-k="${k}" data-id="${esc(same.id)}">Poner los datos de la RFEG</button>${same.id!==c.id?`<button class="btn sm ghost" data-a="cpRfAdd" data-k="${k}">Añadir aparte</button>`:''}</div>`
        :`<div class="row"><button class="btn pri sm" data-a="cpRfAdd" data-k="${k}">Añadir</button></div>`}</li>`}).join('')}</ul>
     <p class="hint">Los greenes no vienen en la RFEG: márcalos una vez en el mapa del hoyo y servirán para todas las cuentas.</p>
     <div class="row"><button class="btn" data-a="cpRfBackList">‹ Otros clubes</button></div></section>`}
  return head+`<section class="card"><p class="lbl">Busca el club por su nombre (basta una palabra, por ejemplo «Barganiza» o «Castiello») o escribe una provincia para ver todos sus clubes.</p>
   <div class="srow"><input class="in left" type="search" id="rfq" value="${esc(R.q)}" placeholder="Club o provincia" autocomplete="off" enterkeyhint="search"><button class="btn pri" data-a="cpRfGo" ${R.busy?'disabled':''}>${R.busy==='search'?'Buscando…':'Buscar'}</button></div>
   ${R.msg?`<p class="note">${esc(R.msg)}</p>`:''}
   ${R.clubs&&R.clubs.length?`<ul class="cl">${R.clubs.map(c=>{const none=/sin campo/i.test(c.holes||'');return `<li><button class="ri" data-a="cpRfClub" data-v="${esc(c.slug)}" ${R.busy?'disabled':''}><span class="ri-c"><b>${esc(c.name)}</b><small>${esc([c.town,c.prov].filter(Boolean).join(' · '))}${c.holes?' · '+esc(c.holes):''}${none?' (club sin campo propio)':''}</small></span><span class="go">${R.busy==='club:'+c.slug?'…':'›'}</span></button></li>`}).join('')}</ul>`:''}</section>
   <section class="card"><h2>¿No está en la RFEG?</h2><p class="lbl">Puedes añadirlo a mano con la tarjeta del campo.</p><div class="row"><button class="btn" data-a="newCourse">Añadir a mano</button></div></section>`}

/* ---------- Avisos y propuestas de cambio ---------- */
async function loadReqs(){const st=window.GolfStore;if(!st||!st.requests)return;try{const L=await st.requests.list();S.reqsOff=L===null;S.reqs=L||[]}catch(e){S.reqs=S.reqs||[]}softRender()}
const canResolve=r=>isAdmin()||!!(S.catOwn&&S.catOwn.get(r.course_id)===myId());
const reqTodo=()=>(S.reqs||[]).filter(r=>r.status==='pendiente'&&r.user_id!==myId()&&canResolve(r));
function reqBanner(){const n=reqTodo().length;return n?`<section class="card startb"><div><h2>${n} ${n>1?'propuestas':'propuesta'} sobre campos</h2><p class="lbl">Alguien ha visto algo distinto en un campo que mantienes.</p></div><button class="btn pri" data-a="tab" data-v="mas">Revisar</button></section>`:''}
const RQ_ST={pendiente:'Pendiente',aceptada:'Aceptada',rechazada:'Rechazada'};
function reqCard(){if(S.reqsOff)return '';const todo=reqTodo(),mine=(S.reqs||[]).filter(r=>r.user_id===myId()).slice(0,6);if(!todo.length&&!mine.length)return '';
  const when=r=>fdate(String(r.created_at||'').slice(0,10));
  return `<section class="card" id="reqCard"><h2>Propuestas sobre campos</h2>
   ${todo.map(r=>{const base=catBase(r.course_id),prop=r.data&&r.data.course,changed=r.kind==='cambio'&&base&&r.data&&(S.catData.get(r.course_id)||{}).updatedAt>(r.data.base||0);
     return `<div class="rq"><p><b>${esc(r.user_name||'Alguien')}</b> · ${esc(r.course_name||r.course_id)} · ${esc(when(r))}</p>${r.note?`<p class="rqn">«${esc(r.note)}»</p>`:''}
      ${r.kind==='cambio'?diffList(diffCourse(base,prop?normCourse(clone(prop)):null)):''}${changed?'<p class="note">Ojo: el campo ha cambiado desde que se hizo la propuesta. Si la aceptas, se queda la versión propuesta.</p>':''}
      <div class="row">${r.kind==='cambio'?`<button class="btn pri sm" data-a="cpReqOk" data-id="${esc(r.id)}">Aceptar</button><button class="btn sm" data-a="cpReqNo" data-id="${esc(r.id)}">Rechazar</button>`:`<button class="btn pri sm" data-a="cpReqDone" data-id="${esc(r.id)}">Hecho</button>`}</div></div>`}).join('')}
   ${mine.length?`<h3>Tus propuestas</h3><ul class="rqm">${mine.map(r=>`<li><span>${esc(r.course_name||r.course_id)} · ${r.kind==='cambio'?'cambios':'aviso'} · ${esc(when(r))}</span><span class="tag rq-${esc(r.status)}">${RQ_ST[r.status]||esc(r.status)}</span>${r.status==='pendiente'?`<button class="btn sm ghost" data-a="cpReqDel" data-id="${esc(r.id)}">Retirar</button>`:''}</li>`).join('')}</ul>`:''}</section>`}
async function reqSend(id,kind){const c=S.courses[id],st=window.GolfStore;if(!c||!st||!st.requests)return;
  const el=document.getElementById(kind==='cambio'?'propNote':'avisoNote'),note=String(el&&el.value||'').trim().slice(0,1000);
  if(kind==='aviso'&&!note){toast('Escribe qué has visto');return}
  const row={course_id:id,course_name:c.name,user_name:myName(),kind,note:note||null,data:kind==='cambio'?{course:catClean(c),base:(S.catData.get(id)||{}).updatedAt||0}:null};
  try{await st.requests.add(row);toast((kind==='cambio'?'Propuesta enviada a ':'Aviso enviado a ')+ownerName(id));if(el)el.value='';loadReqs()}catch(e){toast(S.reqsOff?'Falta activar las propuestas en Supabase.':'No se ha podido enviar. Prueba otra vez.')}}
async function reqResolve(id,status){const st=window.GolfStore,r=(S.reqs||[]).find(x=>x.id===id);if(!r||!st)return;
  if(status==='aceptada'&&r.kind==='cambio'&&r.data&&r.data.course){const cid=r.course_id,old=S.courses[cid]||catBase(cid)||{};
    const nc=normCourse(Object.assign(clone(r.data.course),{id:cid,ownerName:old.ownerName||(S.catData.get(cid)||{}).ownerName,updatedAt:Date.now(),_dirty:true}));if(!nc){toast('La propuesta no es válida');return}delete nc._cat;
    S.courses[cid]=nc;queueSave('courses',cid,60)}
  try{await st.requests.resolve(id,status);r.status=status;toast(status==='rechazada'?'Propuesta rechazada':r.kind==='cambio'?'Cambios aceptados: ya los ve todo el mundo':'Marcado como hecho')}catch(e){toast('No se ha podido guardar. Prueba otra vez.')}render()}
async function reqDel(id){const st=window.GolfStore;try{await st.requests.remove(id);S.reqs=(S.reqs||[]).filter(r=>r.id!==id);toast('Propuesta retirada')}catch(e){toast('No se ha podido retirar')}render()}
function revertCourse(id){const b=catBase(id);if(!b)return;remove('courses',id);b._cat=true;S.courses[id]=b;cacheSoon();toast('Vuelves a tener la versión común');S.edit=null;S.mas='main';render()}

/* Tarjeta de arriba del editor de un campo */
function campoBanner(E){if(E.isNew)return `<section class="card"><p class="lbl">¿Está en la RFEG? Tráelo con sus barras, metros y valoración sin escribir nada.</p><div class="row"><button class="btn pri" data-a="cpRfOpen">Buscar en la RFEG</button></div></section>`;
  const c=S.courses[E.id];if(!c)return '';const rf=c.rfeg?`<button class="btn sm" data-a="cpRfRefresh" data-id="${esc(c.id)}">Traer datos nuevos de la RFEG</button>`:'';
  if(!catHas(c.id))return rf?`<section class="card"><div class="row">${rf}</div></section>`:'';
  if(canEditCat(c.id)){const o=ownerName(c.id);return `<section class="card"><p class="lbl">${o==='ti'?'Este campo lo mantienes tú: lo que cambies lo verá todo el mundo.':`Campo añadido por ${esc(o)}. Como administradora, lo que cambies lo verá todo el mundo.`}</p>${rf?`<div class="row">${rf}</div>`:''}</section>`}
  const o=ownerName(c.id),priv=hasPrivate(c);
  return `<section class="card camp"><h2>Campo común</h2><p class="lbl">Lo mantiene <b>${esc(o)}</b>. Lo que cambies aquí (barras, metros, greenes en el mapa) solo lo verás tú hasta que ${esc(o)} lo acepte.</p>
   ${priv?`<h3>Tus cambios</h3>${diffList(diffCourse(catBase(c.id),c),12)}<label class="fld"><span>Nota (opcional)</span><textarea class="in left" id="propNote" rows="2" maxlength="1000" placeholder="Por ejemplo: han movido las amarillas del 7"></textarea></label>
     <div class="row"><button class="btn pri" data-a="cpPropose" data-id="${esc(c.id)}">Proponer estos cambios</button><button class="btn" data-a="cpRevert" data-id="${esc(c.id)}">Volver a la versión común</button></div>`
    :`<p class="hint">Para proponer cambios: corrige abajo, guarda y vuelve a abrir el campo. O cuéntalo sin tocar nada:</p><label class="fld"><span>¿Ha cambiado algo?</span><textarea class="in left" id="avisoNote" rows="2" maxlength="1000" placeholder="Por ejemplo: el green del 12 es nuevo"></textarea></label><div class="row"><button class="btn" data-a="cpAviso" data-id="${esc(c.id)}">Enviar aviso</button></div>`}
   ${rf?`<div class="row">${rf}</div>`:''}</section>`}

/* ---------- Hándicap desde la RFEG ----------
   La licencia se guarda en tu perfil. Si no la tienes puesta y estás en el grupo de los sábados con el mismo nombre, se coge de allí. */
async function licGuess(){if(S.prof.lic||S.licTried||!S.me||!S.me.name)return;S.licTried=true;const st=window.GolfStore;if(!st||!st.sabadosPlayers)return;
  const L=await st.sabadosPlayers(),me=fold(S.me.name).trim();if(!me)return;
  const m=L.filter(j=>j&&j.lic&&(fold(j.n)===me||fold(j.n).startsWith(me+' ')));
  if(m.length===1&&!S.prof.lic){S.prof.lic=String(m[0].lic).toUpperCase();S.bagAt=Date.now();queueSave('settings','main',60);softRender()}}
async function hiFromRfeg(){let lic=S.prof.lic||'';const el=document.getElementById('profLic');if(el)lic=el.value;lic=String(lic).trim().toUpperCase().replace(/\s+/g,'');
  if(!/^[A-Z0-9]{4,20}$/.test(lic)){toast('Escribe tu número de licencia');return}
  if(lic!==S.prof.lic){S.prof.lic=lic;S.bagAt=Date.now();queueSave('settings','main',60)}
  S.licEdit=false;S.hiBusy=true;render();
  try{const d=await rfCall('handicap',{lic});if(d.error||d.hi==null)toast(d.error||'La RFEG no da hándicap para esa licencia');
    else{const was=S.prof.hi;S.prof.hi=d.hi;S.prof.hiAt=String(d.fecha||'').slice(0,10)||todayIso();S.prof.hiChk=todayIso();S.nr.hi='';S.bagAt=Date.now();queueSave('settings','main',60);
      toast(was!=null&&was!==d.hi?`Hándicap actualizado: ${fmtHi(was)} → ${fmtHi(d.hi)}`:'Hándicap de la RFEG: '+fmtHi(d.hi)+(was===d.hi?' (sin cambios)':''))}}
  catch(e){toast(e&&e.message||'No se ha podido consultar la RFEG')}S.hiBusy=false;render()}
function hiRfegHtml(){licGuess();const lic=S.prof.lic,edit=!lic||S.licEdit;
  const btn=`<button class="btn ${edit?'':'pri'}" data-a="cpHi" ${S.hiBusy?'disabled':''}>${S.hiBusy?'Consultando…':edit?'Guardar y actualizar':'Actualizar desde la RFEG'}</button>`;
  return `<div class="lic">${edit?`<div class="srow"><label class="fld grow"><span>Licencia RFEG</span><input class="in left" id="profLic" value="${esc(lic||'')}" placeholder="Tu número de licencia" autocomplete="off" autocapitalize="characters" inputmode="text"></label>${btn}</div>`
    :`<div class="srow"><p class="licn">Licencia RFEG <b>${esc(lic)}</b> <button class="lnk" data-a="cpLicEdit">Cambiar</button></p>${btn}</div>`}
   ${S.prof.hiChk?`<p class="hint">Último dato de la RFEG: <b>${esc(fmtHi(S.prof.hi))}</b>${S.prof.hiAt?', actualizado por la RFEG el '+esc(fdate(S.prof.hiAt)):''}. Consultado el ${esc(fdate(S.prof.hiChk))}.</p>`:''}</div>`}

function camposAct(a,d){switch(a){
  case 'cpRfOpen':S.rf={q:'',busy:false,msg:'',clubs:null,data:null,back:d.back||'mas'};if(d.q)S.rf.q=d.q;S.view='mas';S.mas='rfeg';S.edit=null;render();window.scrollTo(0,0);if(d.q&&d.q.length>=3)rfSearch(d.q);return;
  case 'cpRfBack':{const R=rfState();if(R.data){R.data=null;render();return}if(R.back==='jugar')S.view='jugar';S.mas='main';S.rf=null;render();window.scrollTo(0,0);return}
  case 'cpRfBackList':rfState().data=null;render();return;
  case 'cpRfGo':{const el=document.getElementById('rfq');rfSearch(el?el.value:rfState().q);return}
  case 'cpRfClub':rfClub(d.v);return;
  case 'cpRfAdd':rfAdd(+d.k);return;
  case 'cpRfUpd':rfUpdate(+d.k,d.id);return;
  case 'cpRfUse':rfUse(d.id);return;
  case 'cpRfRefresh':{const c=S.courses[d.id];if(!c||!c.rfeg)return;S.rf={q:'',busy:false,msg:'',clubs:null,data:null,back:'mas'};S.edit=null;S.mas='rfeg';rfClub(c.rfeg.slug);return}
  case 'cpPropose':reqSend(d.id,'cambio');return;
  case 'cpAviso':reqSend(d.id,'aviso');return;
  case 'cpRevert':S.confirm={t:'¿Descartar tus cambios en este campo y volver a la versión común?',a:'cpRevert2',id:d.id,ok:'Descartar'};render();return;
  case 'cpReqOk':reqResolve(d.id,'aceptada');return;
  case 'cpReqNo':reqResolve(d.id,'rechazada');return;
  case 'cpReqDone':reqResolve(d.id,'aceptada');return;
  case 'cpReqDel':reqDel(d.id);return;
  case 'cpHi':hiFromRfeg();return;
  case 'cpLicEdit':S.licEdit=true;render();setTimeout(()=>{const el=document.getElementById('profLic');if(el)el.focus()},50);return}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(/^cp/.test(b.dataset.a))camposAct(b.dataset.a,b.dataset)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='rfq'){e.preventDefault();rfSearch(e.target.value)}});
