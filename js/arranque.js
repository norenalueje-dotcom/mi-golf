// Mi golf · Arranque de la app
'use strict';
loadCache();render();
async function startSync(){const st=await window.storeReady;if(!st){setSync('local');return}
  const ses=await st.auth.session();if(!ses){S.login={email:'',msg:''};render();return}
  /* Cuenta pendiente o bloqueada: no entra hasta que la administradora la aprueba */
  let me=null;try{me=st.profile?await st.profile():null}catch(e){me=null}S.me=me;
  if(me&&!me.is_admin&&(me.status==='pending'||me.status==='blocked')){S.gate=me.status==='blocked'?'blocked':'pending';render();return}
  const wasGate=!!S.gate;S.gate=null;
  /* La copia local es de cada cuenta: si en este móvil había otra, se empieza de cero */
  const c=LS.get('golf:cache');if(c&&c.uid&&c.uid!==ses.user.id){S.rounds={};S.courses={};LS.set('golf:cache',null)}S.uid=ses.user.id;
  if(db)return;if(wasGate)render();
  db=await st.migolf();if(!db){setSync('local');return}setSync('cargando');subscribe();loadCatalog();if(isAdmin()){setTimeout(publishCatalog,5000);loadUsers()}
  const G=Object.values(GUIDES)[0];if(G)loadGuideUrls(G)}
startSync();
