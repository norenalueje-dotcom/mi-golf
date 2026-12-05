// Mi golf · Arranque de la app
'use strict';
loadCache();render();
async function startSync(){const st=await window.storeReady;if(!st){setSync('local');return}
  const ses=await st.auth.session();if(!ses){S.login={email:'',msg:''};render();return}
  db=await st.migolf();if(!db){setSync('local');return}setSync('cargando');subscribe();
  const G=Object.values(GUIDES)[0];if(G)loadGuideUrls(G)}
startSync();
