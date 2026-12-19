// Mi golf · Varias cuentas: registro con aprobación, catálogo común de campos y panel de la administradora
'use strict';
/* ---------- Catálogo común de campos ----------
   Los campos (barras, greens marcados, salidas) los ven todas las cuentas aprobadas. Cada campo lo mantiene quien lo añadió
   (y la administradora). Si otra persona cambia algo, su copia (más nueva) manda para ella y puede proponer el cambio (campos.js). */
async function loadCatalog(){const st=window.GolfStore;if(!st||!st.catalog)return;let rows;try{rows=await st.catalog.list()}catch(e){return}let ch=false;
  S.catOwn=new Map(rows.map(r=>[r.id,r.owner]));S.catData=new Map(rows.filter(r=>r.data).map(r=>[r.id,r.data]));
  for(const{id,data}of rows){if(!data)continue;const cur=S.courses[id];if(cur&&(cur._dirty||(cur.updatedAt||0)>=(data.updatedAt||0)))continue;const x=normCourse(Object.assign(clone(data),{id}));if(!x)continue;x._cat=true;S.courses[id]=x;ch=true}
  S.catIds=new Set(rows.map(r=>r.id));if(typeof seedGreens==='function')seedGreens();if(ch)cacheSoon();softRender();publishCatalog();if(typeof loadReqs==='function')loadReqs()}
/* Cada cuenta publica en el catálogo sus campos nuevos y los cambios de los campos que mantiene */
async function publishCatalog(){const st=window.GolfStore;if(!st||!st.catalog||!S.catData)return;
  for(const c of Object.values(S.courses)){if(!c||!c.id||c._cat||!canEditCat(c.id))continue;const d=S.catData.get(c.id);if((d?d.updatedAt||0:-1)<(c.updatedAt||0))catPush(c.id,c)}}
const catClean=c=>JSON.parse(JSON.stringify(c,(k,v)=>k==='_dirty'||k==='_cat'?undefined:v));
const isAdmin=()=>!!(S.me&&S.me.is_admin);

/* ---------- Campo de contraseña con ojo: tocarlo enseña u oculta lo escrito (en todos los campos de la pantalla) ---------- */
const EYE_ON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const EYE_OFF='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20L20 4" stroke="currentColor" stroke-width="2"/></svg>';
const pwEyeL=()=>S.pwShow?'Ocultar contraseña':'Mostrar contraseña';
function pwIn(id,ac){return `<span class="pwwrap"><input class="in left" type="${S.pwShow?'text':'password'}" id="${id}" autocomplete="${ac}" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="button" class="pweye" data-pweye="1" aria-label="${pwEyeL()}" aria-pressed="${S.pwShow?'true':'false'}">${S.pwShow?EYE_OFF:EYE_ON}</button></span>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pweye]');if(!b)return;e.preventDefault();S.pwShow=!S.pwShow;
  document.querySelectorAll('.pwwrap input').forEach(i=>{i.type=S.pwShow?'text':'password'});
  document.querySelectorAll('[data-pweye]').forEach(x=>{x.innerHTML=S.pwShow?EYE_OFF:EYE_ON;x.setAttribute('aria-label',pwEyeL());x.setAttribute('aria-pressed',S.pwShow?'true':'false')});
  const inp=b.parentNode.querySelector('input');if(inp){inp.focus();const n=inp.value.length;try{inp.setSelectionRange(n,n)}catch(_){}}});

/* ---------- Registro y espera de aprobación ---------- */
function vGate(){const g=S.gate,me=S.me||{};
  if(g==='blocked')return `<section class="card login"><h1>Mi golf</h1><p>Esta cuenta está bloqueada. Si crees que es un error, habla con Norena.</p><button class="btn" data-a="gateOut">Cerrar sesión</button></section>`;
  gatePoll();
  return `<section class="card login"><h1>Mi golf</h1><p class="pend">⏳ Pendiente de aprobar</p>
   <p>${me.name?esc(me.name)+', tu':'Tu'} cuenta está creada y se ha enviado a Norena para que la apruebe. <b>No tienes que hacer nada más.</b></p>
   <p class="lbl">Esta pantalla se comprueba sola cada minuto: en cuanto esté aprobada, entrarás directamente. También puedes cerrar la app y volver más tarde con tu email y contraseña.</p>
   <div class="row"><button class="btn" data-a="gateCheck">Comprobar ahora</button><button class="btn ghost" data-a="gateOut">Cerrar sesión</button></div>${S.gateMsg?`<p class="note" role="status">${esc(S.gateMsg)}</p>`:''}</section>`}
/* Mientras la cuenta espera aprobación, se vuelve a mirar cada minuto */
let gateT=0;function gatePoll(){if(gateT)return;gateT=setInterval(()=>{if(S.gate!=='pending'){clearInterval(gateT);gateT=0;return}if(document.hidden)return;startSync()},60000)}
function vSignup(){const L=S.login;return `<section class="card login"><h1>Crear cuenta</h1><p class="lbl">Para apuntar tus vueltas y ver tus estadísticas. Norena aprueba cada cuenta nueva.</p>
  <label class="fld"><span>Nombre</span><input class="in left" id="suName" autocomplete="name" maxlength="60" value="${esc(L.name||'')}"></label>
  <label class="fld"><span>Email</span><input class="in left" type="email" id="suEmail" autocomplete="username" value="${esc(L.email||'')}"></label>
  <label class="fld"><span>Contraseña (mínimo 8)</span>${pwIn('suPw','new-password')}</label>
  <p class="note sm">Tus vueltas son privadas: solo las ves tú y Norena, que administra la app y puede consultarlas para ayudarte. Puedes pedirle que borre tu cuenta cuando quieras.</p>
  ${L.msg?`<p class="err" role="alert">${esc(L.msg)}</p>`:''}<button class="btn pri big" data-a="signup"${L.busy?' disabled':''}>${L.busy?'Creando…':'Crear cuenta'}</button>
  <button class="link" data-a="loginMode" data-v="in">Ya tengo cuenta: entrar</button></section>`}
async function doSignup(){const L=S.login,v=id=>((document.getElementById(id)||{}).value||'').trim();const name=v('suName'),em=v('suEmail'),pw=(document.getElementById('suPw')||{}).value||'';
  Object.assign(L,{name,email:em});if(!name||!em||!pw){L.msg='Rellena nombre, email y contraseña.';render();return}if(pw.length<8){L.msg='La contraseña tiene que tener al menos 8 caracteres.';render();return}
  L.busy=true;L.msg='';render();
  try{const st=await window.storeReady;const r=await st.auth.signUp(em,pw,name);L.busy=false;
    if(r&&r.session){S.login=null;startSync();return}
    L.mode='in';L.msg='Cuenta creada y pendiente de aprobar. Antes, confirma tu email con el correo que te hemos enviado; después entra aquí con tu email y contraseña.';render()}
  catch(e){L.busy=false;const m=(e&&e.message)||'';L.msg=/not allowed|disabled/i.test(m)?'Ahora mismo no se pueden crear cuentas. Pídele a Norena que lo active.':/already|registered/i.test(m)?'Ya hay una cuenta con ese email. Entra con ella.':/password/i.test(m)?'Esa contraseña no vale: prueba una más larga.':'No se ha podido crear la cuenta. Revisa la conexión y prueba otra vez.';render()}}

/* ---------- Recuperar la contraseña ----------
   1) «¿Has olvidado la contraseña?» manda un correo con un enlace a esta misma página.
   2) Al abrir el enlace, la app pide la contraseña nueva y la guarda. Aprobar o bloquear cuentas no cambia. */
function vForgot(){const L=S.login;return `<section class="card login"><h1>Recuperar la contraseña</h1>
  ${L.sent?`<p>Si hay una cuenta con <b>${esc(L.email)}</b>, te hemos mandado un correo con un enlace para elegir una contraseña nueva.</p>
   <p class="lbl">Mira también en correo no deseado. El enlace sirve una vez y caduca en una hora.</p>`
  :`<p class="lbl">Escribe el email de tu cuenta y te mandaremos un enlace para elegir una contraseña nueva.</p>
  <label class="fld"><span>Email</span><input class="in left" type="email" id="fgEmail" autocomplete="username" value="${esc(L.email||'')}"></label>
  ${L.msg?`<p class="err" role="alert">${esc(L.msg)}</p>`:''}<button class="btn pri big" data-a="pwReset"${L.busy?' disabled':''}>${L.busy?'Enviando…':'Enviarme el enlace'}</button>`}
  <button class="link" data-a="loginMode" data-v="in">Volver a entrar</button></section>`}
function vNewPw(){const L=S.login;return `<section class="card login"><h1>Contraseña nueva</h1><p class="lbl">Elige la contraseña nueva para tu cuenta (mínimo 8 caracteres).</p>
  <label class="fld"><span>Contraseña nueva</span>${pwIn('npPw','new-password')}</label>
  <label class="fld"><span>Repítela</span>${pwIn('npPw2','new-password')}</label>
  ${L.msg?`<p class="err" role="alert">${esc(L.msg)}</p>`:''}<button class="btn pri big" data-a="pwNew"${L.busy?' disabled':''}>${L.busy?'Guardando…':'Guardar contraseña'}</button></section>`}
async function doReset(){const L=S.login,em=((document.getElementById('fgEmail')||{}).value||'').trim();L.email=em;
  if(!/^\S+@\S+\.\S+$/.test(em)){L.msg='Escribe el email de tu cuenta.';render();return}L.busy=true;L.msg='';render();
  try{const st=await window.storeReady;await st.auth.reset(em);L.busy=false;L.sent=true;render()}
  catch(e){L.busy=false;const m=(e&&e.message)||'';L.msg=/security purposes|seconds|rate|limit/i.test(m)?'Ya se ha pedido hace poco. Espera un minuto y vuelve a probar.':'No se ha podido enviar. Revisa la conexión y prueba otra vez.';render()}}
async function doNewPw(){const L=S.login,a=(document.getElementById('npPw')||{}).value||'',b=(document.getElementById('npPw2')||{}).value||'';
  if(a.length<8){L.msg='La contraseña tiene que tener al menos 8 caracteres.';render();return}if(a!==b){L.msg='Las dos contraseñas no coinciden.';render();return}
  L.busy=true;L.msg='';render();
  try{const st=await window.storeReady;await st.auth.setPassword(a);st.auth.doneRecovery();S.login=null;toast('Contraseña cambiada');startSync()}
  catch(e){L.busy=false;const m=(e&&e.message)||'';L.msg=/different|same/i.test(m)?'Tiene que ser distinta de la anterior.':/session|expired|jwt/i.test(m)?'El enlace ha caducado. Pide otro desde «¿Has olvidado la contraseña?».':/weak|password/i.test(m)?'Esa contraseña no vale: prueba una más larga.':'No se ha podido guardar. Prueba otra vez.';render()}}

/* ---------- Panel de la administradora ---------- */
async function loadUsers(){const st=window.GolfStore;if(!isAdmin()||!st)return;try{S.users=await st.admin.list();S.usersErr=''}catch(e){S.usersErr='No se han podido cargar las cuentas.'}softRender()}
function usersCard(){if(!isAdmin())return '';const U=S.users;if(!U){loadUsers();return `<section class="card"><h2>Cuentas</h2><p class="mut">Cargando…</p></section>`}
  const tag=u=>u.is_admin?'<span class="tag st-end">Administradora</span>':u.status==='approved'?'<span class="tag st-end">Aprobada</span>':u.status==='blocked'?'<span class="tag st-prep">Bloqueada</span>':'<span class="tag st-play">Pendiente</span>';
  const pend=U.filter(u=>u.status==='pending').length;
  return `<section class="card"><div class="shot-h"><h2>Cuentas</h2>${pend?`<span class="tag st-play">${pend} pendiente${pend>1?'s':''}</span>`:''}</div>
   <p class="lbl">Quien tenga el enlace de la app puede crear una cuenta; no entra hasta que la apruebas.</p>
   <ul class="ul">${U.map(u=>`<li><div class="uinfo"><b>${esc(u.name||u.email||'Sin nombre')}</b><small>${u.name?esc(u.email||'')+' · ':''}desde ${esc(fdate((u.created_at||'').slice(0,10)))}</small>${tag(u)}</div>
     <div class="row tight">${u.is_admin?'':u.status!=='approved'?`<button class="btn sm pri" data-a="uSet" data-id="${esc(u.user_id)}" data-v="approved">Aprobar</button>`:''}${!u.is_admin&&u.status!=='blocked'?`<button class="btn sm" data-a="uSet" data-id="${esc(u.user_id)}" data-v="blocked">Bloquear</button>`:''}${u.is_admin?'':`<button class="btn sm" data-a="uPeek" data-id="${esc(u.user_id)}">Ver sus datos</button>`}</div></li>`).join('')}</ul>
   ${S.usersErr?`<p class="err">${esc(S.usersErr)}</p>`:''}<button class="link" data-a="uReload">Actualizar</button>
   <p class="hint">Para borrar una cuenta del todo: Supabase › Authentication › Users.</p></section>`}
/* Ver los datos de otra persona: solo lectura, en Estadísticas */
async function peekUser(uid){const st=window.GolfStore,u=(S.users||[]).find(x=>x.user_id===uid);if(!st)return;toast('Cargando sus vueltas…');
  try{const rows=await st.admin.docs(uid);const rounds={};for(const r of rows){if(r.col!=='rounds'||!r.data)continue;const x=normRound(Object.assign(clone(r.data),{id:r.id}));if(x)rounds[r.id]=x}
    const set=rows.find(r=>r.col==='settings'&&r.id==='main');S.peek={uid,name:(u&&(u.name||u.email))||'esta cuenta',rounds,prof:set&&set.data&&set.data.prof||null};
    S.view='stats';S.st.round='all';S.st.tab='res';render();window.scrollTo(0,0)}catch(e){toast('No se han podido cargar sus datos')}}
const roundsSrc=()=>S.peek?S.peek.rounds:S.rounds;
function peekBar(){return S.peek?`<section class="card peek"><div><b>Viendo los datos de ${esc(S.peek.name)}</b><small>${Object.keys(S.peek.rounds).length} vueltas · solo lectura${S.peek.prof&&S.peek.prof.hi!=null?' · hándicap '+esc(fmtHi(S.peek.prof.hi)):''}</small></div><button class="btn sm pri" data-a="peekOff">Volver a lo mío</button></section>`:''}

function cuentasAct(a,d){switch(a){
  case 'loginMode':S.login={mode:d.v,email:(S.login||{}).email||'',msg:''};render();return true;
  case 'signup':doSignup();return true;
  case 'pwReset':doReset();return true;
  case 'pwNew':doNewPw();return true;
  case 'gateCheck':S.gateMsg='';startSync().then(()=>{if(S.gate){S.gateMsg='Sigue pendiente de aprobar (comprobado a las '+new Date().toTimeString().slice(0,5)+').';render()}});return true;
  case 'gateOut':window.storeReady.then(st=>st.auth.signOut()).finally(()=>{['golf:cache','golf:del','golf:gurl','golf:ui','golf:gps'].forEach(k=>localStorage.removeItem(k));location.reload()});return true;
  case 'uReload':S.users=null;render();return true;
  case 'uSet':{const st=window.GolfStore;if(!st)return true;st.admin.setStatus(d.id,d.v).then(()=>{toast(d.v==='approved'?'Cuenta aprobada':'Cuenta bloqueada');loadUsers()}).catch(()=>toast('No se ha podido cambiar'));return true}
  case 'uPeek':peekUser(d.id);return true;
  case 'peekOff':S.peek=null;S.view='mas';render();window.scrollTo(0,0);return true}
  return false}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(/^(loginMode|signup|pwReset|pwNew|gate|uReload|uSet|uPeek|peekOff)/.test(b.dataset.a))cuentasAct(b.dataset.a,b.dataset)});
