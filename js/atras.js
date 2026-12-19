// Mi golf · Botón «atrás» (Android y gesto de volver): se mueve dentro de la app en vez de cerrarla.
// Mapa abierto → lo cierra; hoyo → lista de vueltas; otra pestaña → Inicio; en Inicio pregunta «¿Salir de Mi golf?».
'use strict';
(function(){
  if(!window.history||!history.pushState)return;
  let leaving=false;
  const arm=()=>{try{if(!history.state||history.state.mg!=='top')history.pushState({mg:'top'},'')}catch(e){}};
  try{if(!history.state||history.state.mg!=='top'){history.replaceState({mg:'base'},'');history.pushState({mg:'top'},'')}}catch(e){}
  window.migolfExit=()=>{leaving=true;history.go(-2)};
  window.addEventListener('popstate',()=>{
    if(leaving)return;
    if(typeof S==='undefined'||S.login||S.gate){history.go(-1);return}   // en la pantalla de entrar, «atrás» sale como siempre
    const coach=document.getElementById('coach');
    if(coach){coach.remove();document.querySelectorAll('.coach-hl').forEach(e=>e.classList.remove('coach-hl'))}
    else if(S.confirm){S.confirm=null;render()}
    else if(typeof MAP!=='undefined'&&MAP.open)mapClose();
    else if(S.view==='jugar'&&S.playId&&S.pinsView){S.pinsView=false;render()}
    else if(S.view==='jugar'&&S.playId){S.playId=null;render();window.scrollTo(0,0)}
    else if(S.view==='mas'&&(S.mas!=='main'||S.edit)){S.mas='main';S.edit=null;render();window.scrollTo(0,0)}
    else if(S.view!=='inicio'){S.view='inicio';render();window.scrollTo(0,0)}
    else{S.confirm={t:'¿Salir de Mi golf? Todo lo que has apuntado ya está guardado.',a:'exitApp',ok:'Salir',no:'Quedarme'};render()}
    arm()});
})();
