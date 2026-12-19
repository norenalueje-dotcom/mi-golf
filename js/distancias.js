/* ---------- Estadísticas › Distancias ----------
   Tu distancia con cada palo en unas condiciones que eliges: las de referencia, las de ahora donde estás, las de otro sitio un
   día concreto (previsión si es en los próximos 15 días; si no, lo normal en esa fecha y hora según los 5 años anteriores) o a mano.
   Las distancias salen de tus prácticas (carry y total, últimas 20 sesiones, solo golpes completos) y de tus golpes en el campo,
   equalizadas a la referencia y llevadas a las condiciones elegidas con el mismo cálculo que el resto de la app. */
const DI_GEO='https://geocoding-api.open-meteo.com/v1/search';
const DI_M=[['ref','Referencia'],['now','Ahora aquí'],['site','Otro sitio'],['man','A mano']];
function diSt(){S.prof.dc=S.prof.dc||{m:'ref'};return S.prof.dc}
function diSave(){S.bagAt=Date.now();queueSave('settings','main',300)}
/* Condiciones elegidas (null = aún sin datos) */
function diCond(){const d=diSt();if(d.m==='man'){const R=wxRef(),T=d.T!=null?d.T:R.T,el=d.el!=null?d.el:R.el;return{T,el,P:pAlt(el),RH:60}}
  if(d.m==='now'||d.m==='site')return d.w&&d.w.m===d.m?d.w:null;return wxRef()}
/* Distancias equalizadas por palo: prácticas (completos) y campo */
function diData(){const out={};const add=(c,k,v)=>{const o=out[c]=out[c]||{ca:[],to:[],cp:[],pt:{}};o[k].push(v)};
  if(typeof lmList==='function')for(const s0 of lmList().slice(0,20)){const s=lmEqSess(s0);for(const x of s.shots){const c=lmCode(x.c);if(x.l){if(/^\d+ m$/.test(x.l)){const o=out[c]=out[c]||{ca:[],to:[],cp:[],pt:{}};(o.pt[x.l]=o.pt[x.l]||[]).push(x.ca)}continue}add(c,'ca',x.ca);if(x.to!=null)add(c,'to',x.to)}}
  /* Campo: golpes con el punto de llegada guardado y, si no, el último golpe al green estimado con la distancia a bandera, el primer putt y hacia dónde quedó */
  for(const r of Object.values(S.rounds))for(const n of (r.list||[])){const h=r.holes[n];if(!h)continue;h.shots.forEach((x,i)=>{if(!x.club||x.nd||x.ns||lieAt(h.shots,i)==='recovery')return;const L=shotLenX(h,i);if(!L||L.m<=20||(L.est&&L.err>6))return;add(x.club,'cp',wxEq(wxHoleCond(r,n),x.club,L.m));if(L.est){const o=out[x.club];o.ce=(o.ce||0)+1}})}
  return out}
const diDl=(dl,r)=>{if(dl==null)return '–';const v=r(Math.abs(dl));return v===0?'0':(dl>0?'+':'−')+v};
const diMed=a=>a.length?lmQ(a,.5):null;
/* Distancia equalizada → en las condiciones w (parcial: solo el aire) */
const diAt=(w,c,d,part)=>d==null?null:d/wxF(w,c,d,part);
function diTab(){const d=diSt(),w=diCond(),R=wxRef(),K=uK(),U=uL(),r=v=>v==null?'–':Math.round(v*K);
  const mode=`<section class="card filt"><div class="seg">${seg('diM',DI_M,d.m)}</div>${diForm(d,w)}</section>`;
  if(!w)return mode+`<section class="card"><p class="mut">${d.m==='now'?'Buscando el tiempo de donde estás…':'Elige el sitio y el día.'}</p></section>`;
  const D=diData(),codes=S.bag.filter(c=>c!=='P'&&c!=='Pt'&&D[c]&&(D[c].ca.length>=5||D[c].cp.length>=3));
  if(!codes.length)return mode+`<section class="card"><h2>Tus distancias</h2><p class="mut">Aún no hay golpes suficientes: importa tus sesiones de launch monitor (Más → Prácticas) o apunta dónde queda cada golpe en el campo.</p></section>`;
  const p7=(1/wxF(w,'7',130)-1)*100,B=wxBody(),out=B.use&&(w.T<B.Tmin-3||w.T>B.Tmax+3);
  const head=d.m==='ref'?`<p class="lbl">Condiciones de referencia: <b>${dec(R.T,0)} °C</b> y <b>${R.el} m</b> de altitud.</p>`
    :`<p class="lbl"><span class="notr">${esc(wxTxt(w,true))}</span>${w.name?` · <span class="notr">${esc(w.name)}</span>`:''}</p><p class="lbl"><span>Frente a la referencia la bola vuela</span> <b class="${p7>=0?'pos':'neg'}">${p7>=0?'+':'−'}${dec(Math.abs(p7))} %</b> <span>(hierro 7).</span></p>`;
  const anyCp=codes.some(c=>D[c].cp.length>=3),anyPr=codes.some(c=>D[c].ca.length>=5),mm=S.st.diR==='abs'?'abs':'hab',mt=S.st.diV==='to'?'to':'ca';
  /* Mínimo y máximo: «habitual» = sin el 10 % más corto ni el 10 % más largo (quita topadas y golpes raros); «absoluto» = el peor y el mejor golpe */
  const lo=a=>mm==='abs'?Math.min(...a):lmQ(a,.1),hi=a=>mm==='abs'?Math.max(...a):lmQ(a,.9);
  const rows=codes.map(c=>{const o=D[c],A=mt==='to'&&o.to.length>=5?o.to:o.ca,pr=A.length>=5,md=pr?diMed(A):null,cp=o.cp.length>=3?diMed(o.cp):null;
    const k=pr?diAt(w,c,md)/md:null,mw=pr?md*k:null,lw=pr?lo(A)*k:null,hw=pr?hi(A)*k:null,pw=diAt(w,c,cp),ce=cp!=null&&o.ce>0,dl=d.m==='ref'?null:mw!=null?mw-md:pw!=null?pw-cp:null;
    return `<tr><td><b>${esc(clubLab(c))}</b></td>${anyPr?`<td>${r(lw)}</td><td><b>${r(mw)}</b></td><td>${r(hw)}</td>`:''}${anyCp?`<td>${ce&&pw!=null?'≈ ':''}${r(pw)}</td>`:''}${d.m==='ref'?'':`<td class="${dl==null?'':dl>=.5?'pos':dl<=-.5?'neg':''}">${diDl(dl,r)}</td>`}</tr>`}).join('');
  const opts=anyPr?`<div class="row dopt"><div class="seg">${seg('diV',[['ca','Carry'],['to','Total']],mt)}</div><div class="seg">${seg('diR',[['hab','Habitual'],['abs','Absoluto']],mm)}</div></div>`:'';
  const tab=`<section class="card"><h2>Tus distancias</h2>${head}${opts}<div class="scroll"><table class="st dit"><thead><tr><th>Palo</th>${anyPr?'<th>Mín.</th><th>Mediana</th><th>Máx.</th>':''}${anyCp?'<th>Campo</th>':''}${d.m==='ref'?'':'<th>Dif.</th>'}</tr></thead><tbody>${rows}</tbody></table></div>
   <p class="hint">${anyPr?`<span>${mt==='to'?'Total':'Carry'} en tus prácticas (últimas 20 sesiones, golpes completos).</span> <span>${mm==='abs'?'Mín. y máx.: tu golpe más corto y el más largo, incluidas topadas y golpes raros.':'Mín. y máx. habituales: 8 de cada 10 golpes caen entre los dos (sin el 10 % más corto ni el 10 % más largo).'}</span> `:''}${anyCp?'<span>Campo: lo que recorre la bola en tus vueltas, con el bote.</span> ':''}${codes.some(c=>D[c].ce&&D[c].cp.length>=3)?'<span>≈: incluye golpes al green estimados con la distancia a bandera, el primer putt y hacia dónde quedó la bola.</span> ':''}${d.m==='ref'?'':'<span>Dif.: metros de más o de menos (mediana) frente a la referencia.</span> '}<span>En ${U}.</span></p>
   ${out?`<p class="note">A ${dec(w.T,0)} °C estás fuera de las temperaturas de tus prácticas (${dec(B.Tmin,0)}–${dec(B.Tmax,0)} °C): el efecto en tu swing se calcula como mucho hasta ${dec(w.T<B.Tmin?B.Tmin-3:B.Tmax+3,0)} °C.</p>`:''}</section>`;
  /* Wedges con objetivo de metros (golpes parciales: solo cambia el aire) */
  const pr=[];for(const c of S.bag)if(D[c])for(const l in D[c].pt)if(D[c].pt[l].length>=5)pr.push({c,l,v:diMed(D[c].pt[l])});
  pr.sort((a,b)=>lmOrd(a.c)-lmOrd(b.c)||parseFloat(b.l)-parseFloat(a.l));
  const part=pr.length?`<section class="card"><h2>Golpes parciales</h2><p class="lbl">Wedges con objetivo de metros en tus prácticas</p><div class="scroll"><table class="st dit"><thead><tr><th>Palo</th><th>Objetivo</th><th>Carry</th>${d.m==='ref'?'':'<th>Dif.</th>'}</tr></thead><tbody>
   ${pr.map(o=>{const v=diAt(w,o.c,o.v,true),dl=v-o.v;return `<tr><td><b>${esc(clubLab(o.c))}</b></td><td>${esc(o.l)}</td><td><b>${r(v)}</b></td>${d.m==='ref'?'':`<td>${diDl(dl,r)}</td>`}</tr>`}).join('')}</tbody></table></div>
   <p class="hint">En los parciales solo se corrige el aire: en tus datos, el frío no cambia la distancia cuando controlas el golpe.</p></section>`:'';
  const why=`<section class="card"><details class="lmd"><summary>¿Por qué no todo el mundo pega más en altura?</summary><p class="hint">El aire fino frena menos la bola, pero también la sustenta menos. Cuanto más rápida va la bola, más pesa el frenado y más ganas; con velocidades más bajas o golpes muy altos y con mucho spin se gana menos. Por eso el cálculo usa tu velocidad, salida y spin para cada palo, y no una regla fija. No incluye el bote ni el lie (bola en rough, calle dura o blanda, cuesta), que cambian la distancia total aparte del clima.</p></details></section>`;
  return mode+tab+part+why}
function diForm(d,w){if(d.m==='ref'){const R=wxRef();return `<p class="hint">${dec(R.T,0)} °C a ${R.el} m. Se cambian en Más → Clima y distancias.</p>`}
  if(d.m==='man'){const R=wxRef();return `<div class="two dform"><label class="fld"><span>Temperatura (°C)</span><input class="in" type="number" step="1" inputmode="decimal" data-di="T" value="${d.T!=null?d.T:''}" placeholder="${R.T}"></label><label class="fld"><span>Altitud (m)</span><input class="in" type="number" step="10" inputmode="numeric" data-di="el" value="${d.el!=null?d.el:''}" placeholder="${R.el}"></label></div>`}
  if(d.m==='now'){if(!w)setTimeout(diNow,50);return `<div class="row"><button class="btn sm" data-a="diNow">Actualizar</button></div>${S.diErr?`<p class="note">${esc(S.diErr)}</p>`:''}`}
  const cs=Object.values(S.courses).filter(c=>wxCourseLL(c)).sort((a,b)=>String(a.name).localeCompare(String(b.name))).slice(0,40);
  const res=(S.diRes||[]).map((p,i)=>`<li><button class="lnk" data-a="diPick" data-v="${i}">${esc(p.name)}<small> · ${esc([p.admin1,p.country].filter(Boolean).join(', '))}${p.elevation!=null?' · '+Math.round(p.elevation)+' m':''}</small></button></li>`).join('');
  const hh=[];for(let h=7;h<=20;h++)hh.push(`<option value="${h}"${(d.h!=null?d.h:11)===h?' selected':''}>${h}:00</option>`);
  return `<label class="fld"><span>Dónde</span><input class="in left" type="search" data-di="q" value="${esc(d.name||'')}" placeholder="Pueblo, ciudad o campo" autocomplete="off" enterkeyhint="search"></label>
   ${res?`<ul class="dres">${res}</ul>`:''}${cs.length?`<details class="lmd"><summary>O uno de tus campos</summary><div class="dcs">${cs.map(c=>`<button class="btn sm" data-a="diCourse" data-v="${esc(c.id)}"><span class="notr">${esc(c.name)}</span></button>`).join('')}</div></details>`:''}
   <div class="two dform"><label class="fld"><span>Día</span><input class="in" type="date" data-di="date" value="${esc(d.date||todayIso())}"></label><label class="fld"><span>Hora</span><select class="in" data-di="h">${hh.join('')}</select></label></div>
   ${d.ll?`<div class="row"><button class="btn sm pri" data-a="diGo">Ver distancias</button></div>`:''}
   ${S.diBusy?'<p class="hint">Buscando el tiempo…</p>':w&&w.src?`<p class="hint">${w.src==='típico'?'Tiempo normal en esa fecha y hora (media de los 5 años anteriores).':w.src==='histórico'?'Tiempo que hizo ese día.':'Previsión del tiempo.'}</p>`:''}${S.diErr?`<p class="note">${esc(S.diErr)}</p>`:''}`}
async function diNow(){const d=diSt();S.diErr='';const go=async ll=>{try{const w=await wxNow(ll);if(w){w.m='now';d.w=w;diSave();render()}}catch(e){S.diErr='No se pudo descargar el tiempo.';render()}};
  const me=myLL();if(me)return go(me);if(!navigator.geolocation){S.diErr='Este navegador no da la ubicación.';return softRender()}
  navigator.geolocation.getCurrentPosition(p=>go([p.coords.latitude,p.coords.longitude]),()=>{S.diErr='Sin permiso de ubicación: usa «Otro sitio».';softRender()},{timeout:15000,maximumAge:600000})}
/* Lo normal en esa fecha y hora: media de los 5 años anteriores */
async function diTypical(ll,date,h){const y=+date.slice(0,4),md=date.slice(4),now=new Date().getFullYear(),A=[];
  const R=await Promise.all([1,2,3,4,5].map(k=>wxAt(ll,(Math.min(y,now)-k)+md,h).catch(()=>null)));R.forEach(o=>{if(o)A.push(o)});
  if(!A.length)return null;const m=k=>{const v=A.map(o=>o[k]).filter(Number.isFinite);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  return{T:Math.round(m('T')*10)/10,P:Math.round(m('P')*10)/10,RH:Math.round(m('RH')),ws:m('ws'),wd:null,el:A[0].el,src:'típico',n:A.length}}
async function diGo(){const d=diSt();if(!d.ll)return;S.diErr='';S.diBusy=true;softRender();const date=d.date||todayIso(),h=d.h!=null?d.h:11,days=(Date.parse(date)-Date.parse(todayIso()))/864e5;
  try{let w=null;if(days>15)w=await diTypical(d.ll,date,h);else w=await wxAt(d.ll,date,h);
    if(!w){S.diErr='No hay datos del tiempo para ese día.';}else{w.m='site';w.name=d.name;d.w=w;diSave()}}
  catch(e){S.diErr='No se pudo descargar el tiempo.'}finally{S.diBusy=false;render()}}
async function diSearch(q){const d=diSt();d.name=q;if(q.length<2){S.diRes=[];return render()}
  try{const j=await wxGet(`${DI_GEO}?name=${encodeURIComponent(q)}&count=6&language=${LANG==='en'?'en':'es'}&format=json`);S.diRes=j.results||[];S.diErr=S.diRes.length?'':'No encuentro ese sitio.'}catch(e){S.diErr='No se pudo buscar el sitio.'}render()}
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('[data-di]'))return;const d=diSt(),k=t.getAttribute('data-di'),v=t.value;
  if(k==='q'){diSearch(v.trim());return}
  if(k==='T'||k==='el'){if(v===''||!Number.isFinite(+v))delete d[k];else d[k]=+v;diSave();render();return}
  if(k==='date')d.date=v||todayIso();else if(k==='h')d.h=+v;diSave();if(d.ll)diGo();else render()});
function diAct(a,dt){const d=diSt();
  if(a==='diV'||a==='diR'){S.st[a]=dt.v;render();return}
  if(a==='diM'){d.m=dt.v;S.diErr='';if(d.m==='site'&&d.ll&&!(d.w&&d.w.m==='site'))setTimeout(diGo,30)}
  else if(a==='diNow'){if(d.w&&d.w.m==='now')delete d.w;diNow()}
  else if(a==='diPick'){const p=(S.diRes||[])[+dt.v];if(!p)return;d.ll=[p.latitude,p.longitude];d.elv=p.elevation!=null?Math.round(p.elevation):null;d.name=p.name+(p.admin1?' ('+p.admin1+')':'');S.diRes=[];diGo()}
  else if(a==='diCourse'){const c=S.courses[dt.v],ll=wxCourseLL(c);if(!ll)return;d.ll=ll;d.elv=null;d.name=c.name;S.diRes=[];diGo()}
  else if(a==='diGo')diGo();else return;diSave();render()}

/* Distancia completa de un palo en tus prácticas: mediana del total (o del carry), equalizada, últimas 20 sesiones, con al menos 10 golpes */
let _lmF=null,_lmFt=0;
function lmFull(c){if(!_lmF||Date.now()-_lmFt>60000){_lmF={};_lmFt=Date.now();const A={};
    if(typeof lmList==='function')for(const s0 of lmList().slice(0,20)){const s=lmEqSess(s0);for(const x of s.shots){if(x.l)continue;const k=lmCode(x.c),v=x.to!=null?x.to:x.ca;if(v>5)(A[k]=A[k]||[]).push(v)}}
    for(const k in A)if(A[k].length>=10)_lmF[k]=lmQ(A[k],.5)}
  return _lmF[c]!=null?_lmF[c]:null}
