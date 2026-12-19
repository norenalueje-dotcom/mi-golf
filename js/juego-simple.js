// Mi golf · Pantalla de juego sencilla (la de por defecto) y mini guía del hoyo.
// Arriba el hoyo con ‹ ›, las distancias del GPS y «Golpe aquí»; luego el palo, dónde quedó la bola, los putts y el resultado.
// Lo demás (bandera, viento, lie, distancias a mano…) está en «Detalles» de cada golpe o en la pantalla completa.
'use strict';
const JS_K='migolf-pantalla',JS_GUIA='migolf-guia-hoyo';
const jsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const jsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const playSimple=()=>jsGet(JS_K)!=='completa';
const JS_RES=[['F','Calle'],['O','Green'],['W','Izquierda'],['E','Derecha'],['S','Corto'],['N','Largo']];
function jsResTxt(s){if(!s)return '';const t=[];if(s.miss)t.push(MISS_L[s.miss]||'');if(s.bunker)t.push('búnker');if(s.pen)t.push((PEN_T[s.penT]||'penalidad').toLowerCase());return t.filter(Boolean).join(' · ')}
function jsShotRow(r,h,s,i,info,comp){const open=S.jsOpen===i,ns=!!s.ns;
  return `<div class="jsrow${ns?' ns':''}"><button class="jsrow-m" data-a="jsOpen" data-i="${i}" aria-expanded="${open}"><span class="jsn">${i+1}</span>
    <span class="jst"><b>${s.club?esc(clubLab(s.club)):i===0?'Salida':'Golpe '+(i+1)}</b><small>${esc(jsResTxt(s))||'sin resultado'}${s.at?' · 📍':''}</small></span><span class="jsch">${open?'Cerrar':'Detalles'}</span></button>
    <button class="jsns" data-a="ns" data-i="${i}" aria-pressed="${!ns}" title="Si lo quitas, suma al resultado pero no entra en las estadísticas">${ns?'No cuenta':'Cuenta'}</button></div>
    ${open?cardShot(s,i,info,comp,h):''}`}
function vHoleS(r){
  if(!r.list.includes(S.hole))S.hole=r.list[0];
  const n=S.hole,info=r.info[n-1]||{par:4},h=ensureHole(r,n),comp=r.type==='competicion',idx=r.list.indexOf(n),prev=r.list[idx-1],next=r.list[idx+1],sm=strokesMap(r),st=sm?sm[n]:null;
  const sh=h.shots,t=shotTarget(h),last=sh.length-1,ls=last>=0?sh[last]:null,tc=sh[t]&&sh[t].club;
  /* Paso a paso: primero el palo; cuando el golpe ya tiene palo o ubicación, se pregunta dónde quedó */
  const asking=ls&&(ls.club||ls.at)&&!ls.miss&&!ls.pen&&!ls.bunker&&!ls.holed&&!h.putts.length;
  const shown=sh.map((x,i)=>[x,i]).filter(([x])=>hasData(x)||x.at);
  /* El golpe que toca: elegir palo; y del último golpe, dónde quedó (mientras no haya putts) */
  const clubs=`<section class="card jsnow" id="jsClubs"><h2>${t===0?'Salida':'Golpe '+(t+1)}<span class="val">${tc?esc(clubLab(tc)):'elige palo'}</span></h2>
    <div class="clubs">${S.bag.map(c=>`<button class="ck" data-a="jsClub" data-v="${esc(c)}" aria-pressed="${tc===c}">${esc(clubLab(c))}</button>`).join('')}</div>
    ${GPS.on?'':`<button class="btn add" data-a="jsAdd">+ Apuntar el golpe ${t+1}</button>`}</section>`;
  const res=asking?`<section class="card jsres" id="jsRes"><h2>¿Dónde quedó el ${last===0?'golpe de salida':'golpe '+(last+1)}?${ls.club?`<span class="val">${esc(clubLab(ls.club))}</span>`:''}</h2>
    <div class="jsgrid">${JS_RES.map(([v,l])=>`<button class="ck" data-a="miss" data-i="${last}" data-v="${v}" aria-pressed="${ls.miss===v}">${l}</button>`).join('')}
    <button class="ck" data-a="bunk" data-i="${last}" aria-pressed="${!!ls.bunker}">Búnker</button><button class="ck pen" data-a="pen" data-i="${last}" data-v="agua" aria-pressed="${!!ls.pen&&ls.penT==='agua'}">Agua</button><button class="ck pen" data-a="pen" data-i="${last}" data-v="ob" aria-pressed="${!!ls.pen&&ls.penT==='ob'}">Out</button></div>
    <p class="hint">¿Otro palo? <button class="link inl" data-a="jsOpen" data-i="${last}">Cámbialo en Detalles</button></p></section>`:'';
  return `<header class="hh jshh"><div class="hh-top"><button class="btn ghost sm" data-a="leave">‹ Vueltas</button><div class="hh-meta"><b>${esc(rName(r))}</b><small>${esc(r.tee)}${r.hj!=null?' · HJ '+esc(fmtHj(r.hj)):''}</small></div>
    <button class="btn ghost sm jsq" data-a="jsHelp" aria-label="Guía de esta pantalla">?</button></div>${syncLine()}</header>
  <div class="jsbar"><button class="jsar" data-a="go" data-n="${prev||''}"${prev?'':' disabled'} aria-label="Hoyo anterior">‹</button>
    <div class="jsho" id="jsHole"><b>Hoyo ${n}</b><small>Par ${esc(info.par)}${info.m?` · ${esc(info.m)} m`:''}${info.hcp?` · Hcp ${esc(info.hcp)}`:''}${st>0?` · recibes ${st}`:st<0?` · das ${-st}`:''}</small><small class="jstot" id="tot">${totBar(roundTot(r))}</small></div>
    <button class="jsar" data-a="go" data-n="${next||''}"${next?'':' disabled'} aria-label="Hoyo siguiente">›</button></div>
  ${roundStarted(r)?'':`<section class="card startb"><div><h2>Vuelta preparada</h2><p class="lbl">Cuando estés en el tee, empieza la vuelta.</p></div><button class="btn pri" data-a="start">Empezar a jugar</button></section>`}
  <div class="jsgps" id="jsGps">${gpsStrip(r,n)}</div>
  ${shown.length?`<section class="card jslist"><h2>Golpes del hoyo</h2>${shown.map(([s,i])=>jsShotRow(r,h,s,i,info,comp)).join('')}</section>`:''}
  ${asking?res:h.putts.length?'':clubs}
  ${h.putts.length||(shown.length&&!asking)?`<div id="jsPutts">${cardGreen(h)}</div>`:''}
  ${cardScore(h,info,st)}
  <p class="jsfull"><button class="link" data-a="jsMode" data-v="completa">Pantalla completa (bandera, viento y todos los datos)</button></p>`}
function jsAct(a,d){const r=S.playId&&S.rounds[S.playId];
  switch(a){
  case 'jsMode':jsSet(JS_K,d.v);S.jsOpen=null;render();window.scrollTo(0,0);toast(d.v==='completa'?'Pantalla completa. Para volver: «Pantalla sencilla» arriba':'Pantalla sencilla');return;
  case 'jsOpen':S.jsOpen=S.jsOpen===+d.i?null:+d.i;render();return;
  case 'jsHelp':jsCoach(0);return;
  case 'jsClub':case 'jsAdd':{if(!r)return;const h=ensureHole(r,S.hole);if(h.done===undefined&&!r.done&&!h.putts.length)h.done=false;
    const t=shotTarget(h);if(!h.shots[t])h.shots[t]={};if(a==='jsClub'){const s=h.shots[t];s.club=s.club===d.v?'':d.v;if(!s.club&&!hasData(s)&&t===h.shots.length-1&&!s.at)h.shots.pop()}
    touch(r);render();return}}}
/* ---------- Mini guía: tres pasos sobre la pantalla del hoyo, la primera vez (y con «?») ---------- */
const JS_STEPS=[['jsHole','Cambia de hoyo con las flechas ‹ ›. Aquí ves el par, los metros y cómo vas.'],
  ['jsGps','Activa el GPS para ver la distancia al green. Antes de pegar, toca «📍 Golpe aquí» y la app mide cuánto recorrió cada golpe.'],
  ['jsClubs','Toca el palo con el que vas a pegar. Después, marca dónde quedó la bola: calle, green, izquierda… Si un golpe no debe contar en tus estadísticas, en la lista de golpes pon «No cuenta». En el green, toca los metros de cada putt.'],
  ['jsPutts','En el green, toca los metros de cada putt. Al acabar, «Hoyo terminado».']];
function jsCoach(k){document.querySelectorAll('.coach-hl').forEach(e=>e.classList.remove('coach-hl'));let ov=document.getElementById('coach');
  const steps=JS_STEPS.filter(([id])=>document.getElementById(id));
  if(k>=steps.length){if(ov)ov.remove();jsSet(JS_GUIA,'1');return}
  const [id,txt]=steps[k],el=document.getElementById(id);el.classList.add('coach-hl');el.scrollIntoView({block:'center',behavior:'smooth'});
  if(!ov){ov=document.createElement('div');ov.id='coach';ov.setAttribute('role','dialog');ov.setAttribute('aria-live','polite');document.body.appendChild(ov)}
  ov.innerHTML=`<p class="cs">${k+1} de ${steps.length}</p><p>${txt}</p><div class="mrow"><button class="btn sm" data-coach="end">Saltar</button><button class="btn sm pri" data-coach="${k+1}">${k+1<steps.length?'Siguiente':'Entendido'}</button></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-coach]');if(!b)return;const v=b.dataset.coach;jsCoach(v==='end'?99:+v)});
/* La primera vez que alguien ve la pantalla sencilla del hoyo */
function jsAfterRender(){if(S.view!=='jugar'||!S.playId||!playSimple()||jsGet(JS_GUIA)||document.getElementById('coach')||!document.getElementById('jsHole'))return;setTimeout(()=>{if(document.getElementById('jsHole')&&!document.getElementById('coach'))jsCoach(0)},400)}
