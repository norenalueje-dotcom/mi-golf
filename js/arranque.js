// Mi golf · Arranque de la app
'use strict';
loadCache();render();
async function startSync(){const st=await window.storeReady;if(!st){setSync('local');return}
  const ses=await st.auth.session();
  /* Sin respuesta del servidor (sin cobertura o bloqueo de la operadora) pero con sesión guardada en el móvil:
     no se pide entrar otra vez; se sigue con lo guardado y se reintenta en un rato */
  if(!ses&&hasSavedSession()){const c=LS.get('golf:cache');if(c&&c.uid)S.uid=c.uid;setSync('local');clearTimeout(startSync.t);startSync.t=setTimeout(startSync,30000);return}
  if(!ses){S.login={email:'',msg:st.auth.linkError?'El enlace para cambiar la contraseña ha caducado o ya se usó. Pide otro con «¿Has olvidado la contraseña?».':''};if(st.auth.linkError)st.auth.linkError=false;render();return}
  /* Vienes del enlace del correo de recuperar contraseña: primero se elige la nueva */
  if(st.auth.recovery){S.login={mode:'new',msg:''};render();return}
  /* Cuenta pendiente o bloqueada: no entra hasta que la administradora la aprueba */
  let me=null;try{me=st.profile?await st.profile():null}catch(e){me=null}S.me=me;
  if(me&&!me.is_admin&&(me.status==='pending'||me.status==='blocked')){S.gate=me.status==='blocked'?'blocked':'pending';render();return}
  const wasGate=!!S.gate;S.gate=null;
  /* La copia local es de cada cuenta: si en este móvil había otra, se empieza de cero */
  const c=LS.get('golf:cache');if(c&&c.uid&&c.uid!==ses.user.id){S.rounds={};S.courses={};LS.set('golf:cache',null)}S.uid=ses.user.id;
  if(db)return;if(wasGate)render();
  db=await st.migolf();if(!db){setSync('local');return}setSync('cargando');subscribe();loadCatalog();if(isAdmin())loadUsers()
  loadBooks()}
function hasSavedSession(){try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^sb-.+-auth-token$/.test(k)&&localStorage.getItem(k))return true}}catch(e){}return false}
window.addEventListener('online',()=>{if(!db)startSync()});
startSync();
