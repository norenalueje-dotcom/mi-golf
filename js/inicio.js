// Mi golf · Pantalla de inicio: se abre siempre al abrir la app. Lo de hoy arriba (seguir la vuelta), los accesos de siempre en grande
// y una guía corta que sale abierta mientras no tengas vueltas y plegada cuando ya conoces la app.
'use strict';
const HM_ICON={
  play:'<svg viewBox="0 0 24 24"><path d="M6 21V3" stroke="currentColor" stroke-width="2" fill="none"/><path d="M6 4h11l-3 4 3 4H6" fill="currentColor"/></svg>',
  stats:'<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
  train:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="5" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
  map:'<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14M15 6v14" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>',
  range:'<svg viewBox="0 0 24 24"><circle cx="6" cy="18" r="2.4" fill="currentColor"/><path d="M8 16C11 9 15 6 21 5" stroke="currentColor" stroke-width="2" fill="none" stroke-dasharray="3 3" stroke-linecap="round"/></svg>',
  more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>'};
/* La vuelta que está a medias: la abierta ahora, o una sin terminar de hoy o de ayer */
function hmActive(){const r=S.playId&&S.rounds[S.playId];if(r&&!r.done)return r;
  const y=new Date(Date.now()-864e5),ay=y.getFullYear()+'-'+pad(y.getMonth()+1)+'-'+pad(y.getDate());
  return roundList().find(x=>!x.done&&(x.date===todayIso()||x.date===ay))||null}
function hmHello(){const h=new Date().getHours(),n=(myName()||'').split(/[ @]/)[0];return (h<6?'Buenas noches':h<14?'Buenos días':h<21?'Buenas tardes':'Buenas noches')+(n?', '+n:'')}
function vHome(){const act=hmActive(),rs=roundList(),last=rs.find(r=>r.done&&r!==act)||null,first=!rs.length;
  let hero='';
  if(act){const t=roundTot(act),n=firstOpen(act),st=roundStarted(act);
    hero=`<section class="hmhero"><p class="hmk">${st?'Vuelta a medias':'Vuelta preparada'}</p><h2>${esc(rName(act))}</h2>
      <p class="lbl">${esc(fdate(act.date))}${act.tee?' · barras '+esc(act.tee):''}${t.n?` · ${t.n} ${t.n===1?'hoyo':'hoyos'} · ${t.score} golpes (${fmtPar(t.vs)})`:''}</p>
      <button class="btn pri big" data-a="open" data-id="${esc(act.id)}">${st?'Seguir en el hoyo '+n:'Empezar a jugar'}</button></section>`}
  const tile=(a,ic,t,s,extra)=>`<button class="hmt" data-a="${a}"${extra||''}><i>${HM_ICON[ic]}</i><b>${t}</b><small>${s}</small></button>`;
  const tiles=[tile('hmNew','play','Nueva vuelta',act?'Otro campo u otra fecha':'Elige campo y barras y a jugar'),
    tile('hmStats','stats','Estadísticas',rs.length?'Resultados y golpes ganados':'Se llenan al jugar tu primera vuelta'),
    tile('hmTrain','train','Qué entrenar','Lo que más golpes te cuesta'),
    tile('hmCourses','map','Campos y mapas','Busca en la RFEG o crea uno'),
    tile('lmGo','range','Prácticas','Sesiones de launch monitor'),
    tile('hmMore','more','Más','Ajustes, copia y cuenta')].join('');
  const lastL=last?(()=>{const t=roundTot(last);return `<button class="hmlast" data-a="hmLast" data-id="${esc(last.id)}"><span><small>Tu última vuelta</small><b>${esc(rName(last))}</b><small>${esc(fdate(last.date))}</small></span>
    <span class="hmsc"><b>${t.score||'–'}</b><small>${fmtPar(t.vs)}${t.pts!=null?' · '+t.pts+' pts':''}</small></span></button>`})():'';
  const guide=`<details class="hmguide"${first?' open':''}><summary>${first?'Así funciona Mi golf':'¿Cómo funciona? Guía rápida'}</summary><ol>
    <li><b>Prepara la vuelta.</b> En «Nueva vuelta» eliges campo, barras y fecha. Si el campo no está, búscalo en la RFEG desde «Campos y mapas».</li>
    <li><b>Apunta cada golpe.</b> En cada hoyo tocas el palo y dónde acaba la bola, y después los putts. Con el GPS encendido, la app mide las distancias por ti.</li>
    <li><b>Mira el mapa.</b> Desde el hoyo abres el mapa: distancias al green, obstáculos por delante y a qué apuntar.</li>
    <li><b>Aprende de tus vueltas.</b> En «Estadísticas» ves dónde ganas y pierdes golpes, y en «Qué entrenar», por dónde empezar.</li></ol>
    <p class="hint">Abajo tienes siempre las pestañas para moverte. Esta pantalla sale cada vez que abres la app.</p></details>`;
  return `<header class="hd hmhd"><h1>${esc(hmHello())}</h1>${syncLine()}</header>${hero}
    ${first?`<p class="hmintro">Mi golf es tu libreta de campo: apuntas tus vueltas golpe a golpe y la app te dice qué mejorar. Empieza por <b>Nueva vuelta</b>.</p>`:''}
    <section class="hmgrid" aria-label="¿Qué quieres hacer?">${tiles}</section>${lastL}${guide}`}
function homeAct(a,d){switch(a){
  case 'hmNew':S.view='jugar';S.playId=null;S.pinsView=false;break;
  case 'hmStats':S.view='stats';S.st.tab='res';S.st.round='all';break;
  case 'hmTrain':S.view='stats';S.st.tab='ent';break;
  case 'hmCourses':case 'hmMore':S.view='mas';S.mas='main';S.edit=null;if(a==='hmCourses'){render();setTimeout(()=>{const el=document.getElementById('crsCard');if(el)el.scrollIntoView({block:'start'})},60);return}break;
  case 'hmLast':S.view='stats';S.st.round=d.id;S.st.tab='res';break;
  default:return}
  render();window.scrollTo(0,0)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a^="hm"]');if(!b||b.disabled)return;homeAct(b.dataset.a,b.dataset)});
