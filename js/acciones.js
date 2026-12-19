// Mi golf · Botones, campos y teclado
'use strict';
/* ---------- actions ---------- */
function newRound(){const c=S.courses[S.nr.course];if(!c){toast('Elige un campo');return}
  const N=(c.n||18)===9?9:18,list=nrList(c);
  const tees=Array.isArray(c.tees)?c.tees:[];const tee=tees.find(t=>t.name===S.nr.tee)||tees[0];
  const info=range(1,N).map(n=>{const h=(c.holes||[])[n-1]||{};return{par:+h.par||4,hcp:h.hcp!=null?+h.hcp:null,m:tee&&Array.isArray(tee.m)&&tee.m[n-1]!=null?+tee.m[n-1]:null}});
  const hi=nrHi(),rt=teeRating(tee,S.prof.sex),par=list.reduce((a,n)=>a+info[n-1].par,0),hj=playHcp(hi,rt,par,list.length,S.prof.pct);
  const now=Date.now();const r={id:uid(),date:S.nr.date||todayIso(),courseId:c.id,course:c.name,tee:tee?tee.name:'',type:S.nr.type,...(S.nr.simple?{simple:true}:{}),list,info,holes:{},done:false,
    hi,sex:S.prof.sex,pct:S.prof.pct,vc:rt?rt.vc:null,vs:rt?rt.vs:null,hj,createdAt:now,updatedAt:now,_dirty:true};
  if(hi!=null&&hi!==S.prof.hi){S.prof.hi=hi;S.bagAt=now;queueSave('settings','main',200)}
  S.rounds[r.id]=r;queueSave('rounds',r.id,60);S.playId=r.id;S.hole=list[0];S.view='jugar';S.pinsView=!r.simple;render();window.scrollTo(0,0);toast(r.simple?'Vuelta preparada en modo simple. En el tee, toca «Empezar a jugar».':'Vuelta preparada. Rellena el plan y, en el tee, toca «Empezar a jugar».')}
const firstOpen=r=>r.list.find(n=>!holeDone(r,n))||r.list[r.list.length-1];
function newCourseState(){return{id:uid(),isNew:true,name:'',n:18,holes:[],tees:[{name:'Amarillas',m:[],rating:{}},{name:'Rojas',m:[],rating:{}}],busy:false,msg:''}}
function saveCourse(){const E=S.edit;const name=String(E.name||'').trim();if(!name){toast('Ponle nombre al campo');return}
  const N=E.n===9?9:18;
  const oh=(S.courses[E.id]||{}).holes||[];const holes=range(1,N).map(n=>{const h=E.holes[n-1]||{},o={par:num(h.par)||4,hcp:num(h.hcp)},nm=h.name||(oh[n-1]||{}).name;if(nm)o.name=String(nm).slice(0,40);return o});
  const rat=t=>{const o={};for(const x of ['F','M']){const r=(t.rating||{})[x]||{},vc=num(r.vc),vs=num(r.vs);if(vc!=null&&vs!=null)o[x]={vc,vs:Math.round(vs)}}return o};
  const tees=E.tees.filter(t=>String(t.name||'').trim()).map(t=>({name:String(t.name).trim().slice(0,30),...(/^#[0-9a-f]{6}$/i.test(t.col||'')?{col:t.col}:{}),m:range(1,N).map(n=>num((t.m||[])[n-1])),rating:rat(t)}));
  const old=S.courses[E.id]||{};S.courses[E.id]={id:E.id,name:name.slice(0,60),club:old.club||'',source:old.source||'',url:old.url||'',...(old.rfeg?{rfeg:old.rfeg}:{}),...(old.ownerName?{ownerName:old.ownerName}:{}),n:N,holes,tees,...(old.gps?{gps:old.gps}:{}),...(old.loc?{loc:old.loc}:{}),...(old.fixV?{fixV:old.fixV}:{}),...(E.same9!=null?{same9:!!E.same9}:old.same9!=null?{same9:old.same9}:{}),updatedAt:Date.now(),_dirty:true};
  queueSave('courses',E.id,60);if(E.isNew)S.nr.course=E.id;S.edit=null;S.mas='main';toast('Campo guardado');render()}
function setEdit(path,val){const E=S.edit;if(!E)return;const p=path.split('.');
  if(p[0]==='name')E.name=val;
  else if(p[0]==='hole'){const i=+p[1];E.holes[i]=E.holes[i]||{};E.holes[i][p[2]]=val}
  else if(p[0]==='tee'){const t=E.tees[+p[1]];if(!t)return;if(p[2]==='name'){t.name=val;const dot=document.querySelector('[data-a="teeColPick"][data-i="'+p[1]+'"]');if(dot)dot.style.background=teeCol(t)}else if(p[2]==='r'){t.rating=t.rating||{};t.rating[p[3]]=t.rating[p[3]]||{};t.rating[p[3]][p[4]]=val}else{t.m=t.m||[];const v=num(val);t.m[+p[3]]=v==null?val:uOut(v)}}}
function setField(path,val){const r=S.rounds[S.playId];if(!r)return;const h=ensureHole(r,S.hole),p=path.split('.');
  if(p[0]==='pin')h.pin[p[1]]=uOut(num(val));
  else if(p[0]==='shot'){const s=h.shots[+p[1]];if(!s)return;s[p[2]]=uOut(num(val))}
  touch(r);updateLive(r,h)}
function autofill(t){const m=/^shot\.(\d+)\.(e|es|b|bs)$/.exec(t.dataset.f||'');if(!m)return;const r=S.rounds[S.playId];if(!r)return;
  const h=ensureHole(r,S.hole),s=h.shots[+m[1]],dep=h.pin.d;if(!s||dep==null)return;
  const pair={e:'b',es:'bs',b:'e',bs:'es'}[m[2]],v=s[m[2]];if(v==null||s[pair]!=null)return;
  s[pair]=Math.max(0,Math.round(m[2].startsWith('b')?v-dep:v+dep));
  const inp=app.querySelector(`[data-f="shot.${m[1]}.${pair}"]`);if(inp)inp.value=uIn(s[pair]);touch(r);updateLive(r,h)}
function updateLive(r,h){h.shots.forEach((s,i)=>['es','bs'].forEach(k=>{const el=document.getElementById(`sl-${i}-${k}`);if(el){const v=sugHtml(r,S.hole,s,i,k);if(el.innerHTML!==v)el.innerHTML=v}}));const info=r.info[S.hole-1]||{par:4},s=score(h);const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v};
  const sm=strokesMap(r);set('hs',s??'–');set('hsName',s==null?'':scName(s-info.par));set('hsNet',netTxt(s,info.par,sm?sm[S.hole]:null));set('hsObj',objTxt(s,h.obj));set('pinTxt',pinTxt(h.pin));
  const g=document.getElementById('greenSvg');if(g)g.innerHTML=greenSvg(h.pin);
  const tot=document.getElementById('tot');if(tot)tot.innerHTML=totBar(roundTot(r));const hg=document.getElementById('hbGreen');if(hg)hg.innerHTML=greenSvg(h.pin,true);set('hbPin',pinTxt(h.pin)||'sin bandera');
  const chip=app.querySelector('.holes .hc.on');if(chip)chip.outerHTML=holeChip(r,S.hole)}
let toastT=0;function toast(m){toastEl.textContent=m;toastEl.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{toastEl.hidden=true},2800)}

const CARD_PROMPT=`Las imágenes son la tarjeta de un campo de golf (puede venir en varias fotos, por ejemplo ida y vuelta). Extrae los datos y responde solo con JSON con esta forma:
{"name": "nombre del campo o null", "holes": [{"n": 1, "par": 4, "hcp": 7}], "tees": [{"name": "Amarillas", "m": [345, 120], "vc_damas": 72.1, "vs_damas": 128, "vc_caballeros": 68.3, "vs_caballeros": 125}]}
Reglas:
- Un elemento en "holes" por hoyo (9 o 18), con su número en "n".
- Si la tarjeta da par u hándicap distinto para damas y caballeros, usa los de damas.
- "m" lleva los metros de esas barras para cada hoyo, en orden del hoyo 1 al último. Si están en yardas, conviértelas a metros (multiplica por 0,9144) y redondea.
- Nombra cada barra por su color en español (Blancas, Amarillas, Azules, Rojas, Negras, Verdes, Naranjas). Si no hay color, usa el nombre que ponga la tarjeta.
- Si la tarjeta trae valor de campo (CR, Vc) y slope (Vs) por barras, ponlos en vc_damas, vs_damas, vc_caballeros y vs_caballeros; si no, null.
- No incluyas filas de totales (Ida, Vuelta, Total, Out, In).
- Usa null en cualquier dato que no se lea con claridad. No inventes números.`;
async function readCard(files){const E=S.edit;if(!E||!files.length)return;
  const sample=await use('sample');if(!sample){E.msg='Esta vista no puede usar a Claude para leer fotos. Rellena la tabla a mano.';render();return}
  const lim=await sample.limits().catch(()=>null);if(!lim||!lim.images){E.msg='Esta vista no puede enviar fotos a Claude. Rellena la tabla a mano.';render();return}
  E.busy=true;E.msg='';render();
  try{const d=await sample.json(CARD_PROMPT,{images:files.slice(0,lim.images.maxCount)});applyCard(d);E.msg='Listo. Revisa los números antes de guardar: en fotos con reflejos se puede escapar alguno.'}
  catch(e){E.msg=({not_granted:'No se ha dado permiso para usar a Claude en esta página.',sampling_disabled:'Claude no está disponible para esta cuenta.',rate_limited:'Demasiadas peticiones seguidas; prueba dentro de un rato.',image_rejected:'No he podido abrir esa foto. Prueba con otra en JPG o PNG.',invalid_json:'No he sabido leer la tarjeta. Prueba con una foto más recta y con buena luz.',refused:'No he podido leer esa imagen.'})[e&&e.code]||'No se ha podido leer la tarjeta. Prueba otra vez o rellénala a mano.'}
  E.busy=false;if(S.edit===E)render()}
const PIN_PROMPT=`La imagen es la hoja de posiciones de bandera de una competición de golf (puede venir en varias fotos). Para cada hoyo que aparezca, extrae:
- "n": número del hoyo.
- "fondo": metros desde la entrada (parte delantera) del green hasta la bandera.
- "lateral": metros desde el borde lateral del green hasta la bandera, tal como lo dé la hoja.
- "lado": "I" si ese borde es el izquierdo, "D" si es el derecho, "C" si la bandera está en el centro.
Las hojas suelen escribirlo como "18 / 5D" o "18-5I" (18 m de fondo, a 5 m del borde derecho o izquierdo). Si la hoja solo dibuja un punto en un green, estima los metros a partir del dibujo y marca "estimado": true en ese hoyo.
Responde solo con JSON: {"holes":[{"n":1,"fondo":18,"lateral":5,"lado":"D"}],"nota":"cualquier convención distinta que veas, o null"}. Usa null en lo que no se lea. No inventes hoyos.`;
async function readPins(files){const r=S.rounds[S.playId];if(!r||!files.length)return;S.pinMsg={busy:false,msg:''};
  const sample=await use('sample');if(!sample){S.pinMsg.msg='Esta vista no puede usar a Claude para leer fotos. Rellénalas a mano.';render();return}
  const lim=await sample.limits().catch(()=>null);if(!lim||!lim.images){S.pinMsg.msg='Esta vista no puede enviar fotos a Claude. Rellénalas a mano.';render();return}
  S.pinMsg.busy=true;render();
  try{const d=await sample.json(PIN_PROMPT,{images:files.slice(0,lim.images.maxCount)});if(!d||!Array.isArray(d.holes))throw{code:'invalid_json'};let k=0,est=0;
    for(const x of d.holes){const n=+(x&&x.n);if(!r.list.includes(n))continue;const hh=ensureHole(r,n);const f=num(x.fondo),l=num(x.lateral),sd=['I','D','C'].includes(x.lado)?x.lado:'';
      if(f==null&&l==null&&!sd)continue;hh.pin={d:f,l:sd==='C'?null:l,s:sd};k++;if(x.estimado)est++}
    if(!k)throw{code:'invalid_json'};touch(r);S.pinMsg.msg=`He rellenado ${k} hoyos${est?`, ${est} estimados a partir del dibujo`:''}. Revísalos antes de salir.${d.nota?' Nota: '+String(d.nota).slice(0,200):''}`}
  catch(e){S.pinMsg.msg=({not_granted:'No se ha dado permiso para usar a Claude en esta página.',rate_limited:'Demasiadas peticiones seguidas; prueba dentro de un rato.',image_rejected:'No he podido abrir esa foto. Prueba con otra en JPG o PNG.',invalid_json:'No he sabido leer la hoja. Prueba con una foto más recta y con buena luz, o rellénalas a mano.'})[e&&e.code]||'No se ha podido leer la hoja. Prueba otra vez o rellénalas a mano.'}
  S.pinMsg.busy=false;if(S.pinsView)render()}
/* Banderas pegadas como texto: «1 16 6D», «2: 15/3I», «3 12 C»… una por línea */
function parsePins(txt){const out=[];for(const raw of String(txt).split(/[\n;]+/)){const t=raw.trim().replace(/,(?=\d)/g,'.');if(!t)continue;
  const m=t.match(/^h?(?:oyo)?\s*(\d{1,2})\s*[:.)\-–]?\s+(\d{1,2}(?:\.\d)?)\s*(?:m)?\s*[\/\-–,\s]*\s*(?:(\d{1,2}(?:\.\d)?)\s*(?:m)?\s*([IDid])\b|([Cc])\b)/i);
  if(m)out.push({n:+m[1],d:+m[2],l:m[3]!=null?+m[3]:null,s:m[5]?'C':m[4].toUpperCase()})}return out}
function pastePins(){const r=S.rounds[S.playId],el=document.getElementById('pinTxt');if(!r||!el)return;const ps=parsePins(el.value);let k=0;const bad=[];
  for(const p of ps){if(!r.list.includes(p.n)){bad.push(p.n);continue}const hh=ensureHole(r,p.n);hh.pin={d:p.d,l:p.s==='C'?null:p.l,s:p.s};k++}
  if(k)touch(r);S.pinMsg={busy:false,msg:k?`He rellenado ${k} hoyos.${bad.length?' No están en esta vuelta: '+bad.join(', ')+'.':''} Revísalos abajo.`:'No he entendido el texto. Pon un hoyo por línea, por ejemplo «1 16 6D».'};render()}
function applyCard(d){const E=S.edit;if(!d||!Array.isArray(d.holes))throw{code:'invalid_json'};
  const hs=d.holes.filter(h=>h&&Number.isFinite(+h.n)&&+h.n>=1&&+h.n<=18);if(!hs.length)throw{code:'invalid_json'};
  const N=Math.max(...hs.map(h=>+h.n))>9?18:9;E.n=N;
  E.holes=range(1,N).map(n=>{const h=hs.find(x=>+x.n===n)||{};return{par:num(h.par),hcp:num(h.hcp)}});
  if(Array.isArray(d.tees)){const t=d.tees.filter(x=>x&&x.name).slice(0,8).map(x=>({name:String(x.name).slice(0,30),m:range(1,N).map(n=>num(Array.isArray(x.m)?x.m[n-1]:null)),rating:{F:{vc:num(x.vc_damas),vs:num(x.vs_damas)},M:{vc:num(x.vc_caballeros),vs:num(x.vs_caballeros)}}}));if(t.length)E.tees=t}
  if(d.name&&!String(E.name||'').trim())E.name=String(d.name).slice(0,60)}

const csvCell=v=>v==null||v===''?'':typeof v==='number'?String(v).replace('.',','):(/^[=+\-@]/.test(String(v))?'"\''+String(v).replace(/"/g,'""')+'"':'"'+String(v).replace(/"/g,'""')+'"');
const base=(r,n)=>{const i=r.info[n-1]||{};return[r.id,r.date,r.course,r.tee,r.type==='competicion'?'Competición':'Entreno',n,i.par,i.hcp,i.m]};
function csvShots(rs){const rows=[['vuelta','fecha','campo','barras','tipo','hoyo','par','hcp','metros','bandera_fondo','bandera_lateral','bandera_lado','viento_fuerza','viento_desde','golpe','palo','entrada','entrada_slope','bandera','bandera_slope','resultado','bunker','penalidad','tipo_penalidad']];
  for(const r of rs)for(const n of r.list){const h=r.holes[n];if(!holePlayed(h))continue;
    h.shots.filter(hasData).forEach((s,i)=>rows.push([...base(r,n),h.pin.d,h.pin.l,h.pin.s,h.wind.f,h.wind.dir?WIND_L[h.wind.dir]:'',i+1,clubLab(s.club),s.e,s.es,s.b,s.bs,s.miss==='O'?'Acierto':s.miss?MISS_L[s.miss]:'',s.bunker?1:0,s.pen?1:0,s.pen?(PEN_T[s.penT]||''):'']))}
  return rows}
function csvHoles(rs){const rows=[['vuelta','fecha','campo','barras','tipo','hoyo','par','hcp','metros','palo_salida','salida','calle','golpes_hasta_green','green_regulacion','putts','distancias_putt','primer_putt','resultado','sobre_par']];
  for(const r of rs)for(const n of r.list){const h=r.holes[n];if(!holePlayed(h))continue;const par=(r.info[n-1]||{}).par||4,sh=h.shots.filter(hasData),t=sh[0]||{},np=h.putts.length,s=score(h),stg=sh.length+pens(h),lastS=sh[sh.length-1];
    rows.push([...base(r,n),clubLab(t.club),t.miss==='O'?'Acierto':t.miss?MISS_L[t.miss]:'',par>=4&&t.miss?(t.miss==='O'?1:0):'',stg,np>0&&stg<=par-2&&!(lastS&&lastS.miss&&lastS.miss!=='O')?1:0,np,h.putts.map(puttShort).join(' '),np?(h.putts[0]==='TI'?.5:h.putts[0]):'',s,s-par])}
  return rows}
function downloadFile(name,data,type){const b=new Blob([data],{type}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Descargado: '+name)}
async function exportData(kind){const rs=roundList().slice().reverse();let name,data;
  if(kind==='json'){name=`golf-copia-${todayIso()}.json`;data=JSON.stringify({app:'mi-golf',version:1,exported:new Date().toISOString(),courses:Object.values(S.courses).map(clean),rounds:Object.values(S.rounds).map(clean),lm:Object.values(S.lm||{}).map(clean),bag:S.bag,prof:S.prof})}
  else{const rows=kind==='golpes'?csvShots(rs):csvHoles(rs);if(rows.length<2){toast('Aún no hay datos que exportar');return}name=`golf-${kind}-${todayIso()}.csv`;data='﻿'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n')}
  if(kind==='json')LS.set('golf:lastCopy',Date.now());
  if(!HAS_AI){downloadFile(name,data,kind==='json'?'application/json':'text/csv;charset=utf-8');return}
  const dl=await use('downloads');
  if(dl){try{await dl.save({filename:name,data});return}catch(e){const c=e&&e.code;if(c==='declined')return;if(c==='host_unavailable'){toast('Esta app no guarda archivos: abre la página en el ordenador o en el navegador.');return}}}
  try{await navigator.clipboard.writeText(data);toast('No se puede descargar aquí: lo he copiado al portapapeles')}catch(e){toast('No se ha podido exportar desde esta vista')}}
async function importJson(file){try{const d=JSON.parse(await file.text());if(!d||!Array.isArray(d.rounds)||!Array.isArray(d.courses))throw 0;let n=0;
  for(const [col,arr] of [['courses',d.courses],['rounds',d.rounds]])for(const x of arr){if(!x||typeof x.id!=='string'||!SAFE_ID.test(x.id))continue;
    let o=clone(x);if(col==='rounds'){o=normRound(o);if(!o)continue}else if(!o.name)continue;
    const loc=S[col][o.id];if(loc&&(loc.updatedAt||0)>=(o.updatedAt||0))continue;o._dirty=true;S[col][o.id]=o;queueSave(col,o.id,150+n*120);n++}
  if(Array.isArray(d.lm))for(const x of d.lm){if(!x||typeof x.id!=='string'||!SAFE_ID.test(x.id))continue;const o=typeof normLm==='function'?normLm(clone(x)):null;if(!o)continue;const loc=S.lm[o.id];if(loc&&(loc.updatedAt||0)>=(o.updatedAt||0))continue;o._dirty=true;S.lm[o.id]=o;queueSave('lm',o.id,150+n*120);n++}
  if(Array.isArray(d.bag)&&d.bag.length){S.bag=d.bag.map(String).slice(0,24);S.bagAt=Date.now();queueSave('settings','main',100)}
  if(d.prof&&typeof d.prof==='object'){S.prof=Object.assign({hi:null,sex:'F',pct:100},S.prof,d.prof);S.bagAt=Date.now();queueSave('settings','main',100)}
  toast(n?`Restaurados ${n} campos y vueltas`:'No había nada nuevo que restaurar');render()}catch(e){toast('Ese archivo no es una copia de esta app')}}

function act(a,d){const r=S.playId?S.rounds[S.playId]:null,h=r?ensureHole(r,S.hole):null,i=d.i!=null?+d.i:null,s=h&&i!=null?h.shots[i]:null;
  if(/^lm[A-Z]/.test(a)&&typeof lmAct==='function'){lmAct(a,d);return}
  if(/^wx[A-Z]/.test(a)&&typeof wxAct==='function'){wxAct(a,d);return}
  if(/^di[A-Z]/.test(a)&&typeof diAct==='function'){diAct(a,d);return}
  if(/^js[A-Z]/.test(a)&&typeof jsAct==='function'){jsAct(a,d);return}
  if(h&&h.done===undefined&&!r.done&&!h.putts.length&&/^(club|miss|bunk|pen|lie|kind|addShot|sc|puttQ|puttAdd|gdir|sugUse)$/.test(a))h.done=false;
  switch(a){
  case 'tab':S.view=d.v;S.pinsView=false;if(d.v==='mas'){S.mas='main';S.edit=null}render();window.scrollTo(0,0);return;
  case 'nrType':S.nr.type=d.v;break;case 'nrSimple':S.nr.simple=d.v==='1';break;case 'nrTee':S.nr.tee=d.v;break;case 'nrCourse':S.nr.course=d.id;S.nr.q='';S.nr.tee='';break;case 'nrClear':S.nr.course='';S.nr.q='';render();{const q=document.getElementById('cq');if(q)q.focus()}return;
  case 'profLang':setLang(d.v);return;case 'profUnits':setUnits(d.v);return;
  case 'profSex':S.prof.sex=d.v;S.bagAt=Date.now();queueSave('settings','main',60);break;case 'pctEdit':S.pctEdit=true;break;case 'profPct':S.prof.pct=+d.v;S.bagAt=Date.now();queueSave('settings','main',60);break;case 'nrHoles':S.nr.holes=d.v;break;case 'nrStart':S.nr.start=d.v;break;
  case 'newRound':newRound();return;
  case 'open':{const x=S.rounds[d.id];if(!x)return;S.view='jugar';S.playId=x.id;S.hole=firstOpen(x);S.pinsView=!x.simple&&!roundStarted(x);render();window.scrollTo(0,0);return}
  case 'leave':S.playId=null;S.pinsView=false;break;
  case 'go':if(h&&h.done===false&&h.putts.length&&+d.n!==S.hole){h.done=true;touch(r)}S.guideFull=0;S.hole=+d.n;S.pinsView=false;render();window.scrollTo(0,0);return;
  case 'sugUse':{const s=h&&h.shots[+d.i];if(!s)return;s[d.k]=Number(d.v);touch(r);break}
  case 'guide':S.guideOpen=!S.guideOpen;break;
  case 'guideFull':S.guideFull=1;break;case 'guideClose':S.guideFull=0;break;case 'guideZoom':S.guideFull=S.guideFull===2?1:2;break;
  case 'simpleOn':if(!r)return;r.simple=true;touch(r);break;case 'simpleOff':if(!r)return;delete r.simple;touch(r);break;
  case 'pins':S.pinsView=true;S.pinMsg=null;render();window.scrollTo(0,0);return;case 'pinsBack':S.pinsView=false;render();window.scrollTo(0,0);return;
  case 'planTab':S.planTab=d.v;break;
  case 'objS':{const hh=ensureHole(r,+d.n),par=(r.info[+d.n-1]||{}).par||4;const v=(hh.obj??par)+(hh.obj==null?0:Number(d.v));hh.obj=Math.max(1,Math.min(15,v));touch(r);break}
  case 'objFill':{const sm=strokesMap(r),hist=roundList().filter(x=>x.id!==r.id&&x.courseId===r.courseId);
    r.list.forEach(n=>{const hh=ensureHole(r,n),par=(r.info[n-1]||{}).par||4;
      if(d.v==='clear')delete hh.obj;else if(d.v==='par')hh.obj=par;else if(d.v==='net')hh.obj=par+Math.max(0,sm?sm[n]:0);
      else{const prev=hist.map(x=>x.holes[n]).filter(holePlayed).map(score);if(prev.length)hh.obj=Math.round(prev.reduce((a,b)=>a+b,0)/prev.length)}});touch(r);break}
  case 'pinSide':{const hh=ensureHole(r,+d.n);hh.pin.s=hh.pin.s===d.v?'':d.v;touch(r);break}
  case 'pinS':h.pin.s=h.pin.s===d.v?'':d.v;touch(r);break;
  case 'wf':{const f=+d.v;h.wind.f=h.wind.f===f?null:f;touch(r);break}
  case 'wd':h.wind.dir=h.wind.dir===d.v?'':d.v;touch(r);break;
  case 'club':if(!s)return;s.club=s.club===d.v?'':d.v;touch(r);break;
  case 'pinPaste':pastePins();return;
  case 'miss':if(!s)return;s.miss=s.miss===d.v?'':d.v;touch(r);break;
  case 'aim':if(!s)return;if(d.v==='P')delete s.aim;else s.aim=d.v;touch(r);break;
  case 'gdir':if(!s)return;s.gdir=s.gdir===d.v?'':d.v;if(!s.gdir)delete s.gdir;touch(r);break;
  case 'lie':if(!s)return;s.lie=s.lie===d.v?'':d.v;touch(r);break;
  case 'bunk':if(!s)return;s.bunker=!s.bunker;touch(r);break;
  case 'pen':{if(!s)return;if(s.pen&&(s.penT||'')===d.v){s.pen=0;delete s.penT}else{s.pen=1;s.penT=d.v;
    /* Out: golpe y distancia. Se añade el siguiente golpe desde el mismo sitio, con sus distancias */
    if(d.v==='ob'&&i===h.shots.length-1){const nx={};['e','es','b','bs','at','acc'].forEach(k=>{if(s[k]!=null)nx[k]=Array.isArray(s[k])?s[k].slice():s[k]});if(hasDist(nx))nx.showD=true;h.shots.push(nx)}
    toast(d.v==='ob'?'Out: +1 golpe. El siguiente sale del mismo sitio.':(PEN_T[d.v]||'Penalidad')+': +1 golpe')}touch(r);break}
  case 'showD':if(!s)return;s.showD=true;break;
  case 'addShot':h.shots.push({});touch(r);render();requestAnimationFrame(()=>{const c=app.querySelectorAll('.shot');const l=c[c.length-1];if(l)l.scrollIntoView({behavior:'smooth',block:'start'})});return;
  case 'delShot':if(i>0){h.shots.splice(i,1);touch(r)}break;
  case 'puttAdd':{const el=document.getElementById('puttIn'),v0=num(el&&el.value),v=uOutG(v0);if(v==null||v<0||v>80){toast('Escribe la distancia del putt');return}h.putts.push(v);touch(r);render();const n=document.getElementById('puttIn');if(n)n.focus({preventScroll:true});return}
  case 'puttTI':h.putts.push('TI');h.done=true;touch(r);toast(`Hoyo ${S.hole} terminado: ${score(h)}`);break;
  case 'puttQ':{const v=Number(d.v);h.putts.push(v);touch(r);break}
  case 'holeDone':{if(!holePlayed(h))return;h.done=true;touch(r);const nx=r.list[r.list.indexOf(S.hole)+1],sc=score(h),pr=(r.info[S.hole-1]||{par:4}).par;toast(`Hoyo ${S.hole}: ${sc} (${scName(sc-pr).toLowerCase()})`);if(nx){S.hole=nx;S.guideFull=0;render();window.scrollTo(0,0);return}break}
  case 'holeOpen':h.done=false;touch(r);break;
  case 'start':r.startedAt=Date.now();S.pinsView=false;S.hole=r.list[0];touch(r);render();window.scrollTo(0,0);toast('¡A jugar! Suerte');return;
  case 'kind':{if(!s)return;s.kind=s.kind===d.v?'':d.v;if(!s.kind)delete s.kind;if(s.kind==='putt')toast('Este putt cuenta como golpe: en «Putts» apunta solo los que des desde el green');if(s.kind==='bunker')s.lie='sand';else if(s.lie==='sand'&&!s.kind)delete s.lie;touch(r);break}
  case 'holed':{if(!s)return;s.holed=!s.holed;if(s.holed){s.miss='O';h.shots.splice(i+1);h.putts=[];h.done=true;toast('¡Embocada!')}else{delete s.holed;h.done=false}touch(r);break}
  case 'puttDel':h.putts.splice(i,1);touch(r);break;
  case 'ns':{if(!s)return;if(s.ns)delete s.ns;else s.ns=1;touch(r);break}
  case 'nd':{if(!s)return;if(s.nd===d.v)delete s.nd;else s.nd=d.v;_realT=0;touch(r);break}
  case 'theme':setTheme(d.v);render();return;
  case 'atDel':{if(!s)return;delete s.at;delete s.acc;touch(r);toast('Ubicación quitada: vuelve a marcarla con el GPS o en el mapa');break}
  case 'puttDup':{const k=fringePutt(h);if(k==null||!h.putts.length)return;const fs=h.shots[k],p0=h.putts[0];if(fs.b==null&&typeof p0==='number')fs.b=p0;h.putts.splice(0,1);touch(r);toast('Quitado: ahora '+score(h)+' golpes');break}
  case 'sc':{const b=score(h)??((r.info[S.hole-1]||{}).par||4);h.score=Math.max(1,b+Number(d.v));touch(r);break}
  case 'scAuto':h.score=null;touch(r);break;
  case 'finish':r.done=true;r.list.forEach(n=>{const x=r.holes[n];if(x&&holePlayed(x))x.done=true});touch(r);
    if(typeof GPS!=='undefined'&&GPS.on){GPS.on=false;GPS.pos=null;LS.set('golf:gps',0);gpsUnwatch()}
    S.playId=null;S.pinsView=false;S.view='stats';S.st.round=r.id;S.st.tab='res';toast('Vuelta terminada. El GPS se ha apagado.');render();window.scrollTo(0,0);return;
  case 'askDel':S.confirm={t:'¿Borrar esta vuelta? No se puede deshacer.',a:'delRound',id:d.id};break;
  case 'askDelCourse':{const id=S.edit&&S.edit.id,shared=typeof catHas==='function'&&catHas(id);S.confirm={t:shared?'¿Borrar este campo? Desaparece también para el resto de cuentas. Las vueltas ya jugadas se conservan.':'¿Borrar este campo? Las vueltas que ya jugaste en él se conservan.',a:'delCourse',id};break}
  case 'no':S.confirm=null;break;
  case 'yes':{const c=S.confirm;S.confirm=null;if(!c)break;if(c.a==='exitApp'){render();if(window.migolfExit)window.migolfExit();return}if(c.a==='logout2'){writeCache();window.storeReady.then(st=>st.auth.signOut()).finally(()=>{['golf:cache','golf:del','golf:gurl','golf:ui','golf:gps'].forEach(k=>localStorage.removeItem(k));location.reload()});return}if(c.a==='delRound'){remove('rounds',c.id);if(S.playId===c.id)S.playId=null;toast('Vuelta borrada')}else if(c.a==='cpRevert2'){revertCourse(c.id);return}else if(c.a==='lbDel2'){bkDelete(c.id);return}else if(/^lm/.test(c.a)&&typeof lmAct==='function'){lmAct(c.a,c);return}else{if(typeof catHas==='function'&&catHas(c.id)&&canEditCat(c.id)&&window.GolfStore&&window.GolfStore.catalog){window.GolfStore.catalog.del(c.id).catch(()=>{});S.catOwn.delete(c.id);S.catData.delete(c.id)}remove('courses',c.id);S.edit=null;S.mas='main';toast('Campo borrado')}break}
  case 'hojaMode':S.hoja.mode=d.v;break;case 'hojaHole':S.hoja.hole=+d.n;break;
  case 'stN':S.st.n=d.v;break;case 'stBase':S.st.base=d.v;break;case 'stTab':if(d.v==='juego')S.st.tab=S.st.jt||'drv';else{S.st.tab=d.v;if(isJ(d.v))S.st.jt=d.v}render();window.scrollTo(0,0);requestAnimationFrame(()=>{const b=document.querySelector('.stabs [aria-pressed=true]');if(b)b.scrollIntoView({block:'nearest',inline:'center'})});return;case 'stTbLie':S.st.tbLie=d.v;break;case 'stTr':S.st.tr=d.v;break;case 'stEnt':S.st.ent=d.v;break;case 'dpB':S.st.dpB=d.v;break;case 'stRefN':S.st.refN=d.v;break;case 'stEv':S.st.ev=d.v;break;case 'stRound':S.st.round=d.v;S.st.tab='res';render();window.scrollTo(0,0);return;case 'stType':S.st.type=d.v;break;
  case 'newCourse':S.view='mas';S.mas='edit';S.edit=newCourseState();render();window.scrollTo(0,0);return;
  case 'editCourse':{const c=S.courses[d.id];if(!c)return;S.view='mas';S.mas='edit';S.edit={id:c.id,isNew:false,name:c.name,n:c.n||18,same9:same9(c),holes:clone(c.holes||[]),tees:clone(c.tees||[]),busy:false,msg:''};render();window.scrollTo(0,0);return}
  case 'cancelEdit':S.edit=null;S.mas='main';break;
  case 'setN':S.edit.n=+d.v;break;case 'setS9':S.edit.same9=d.v==='1';break;
  case 'addTee':S.edit.tees.push({name:'',m:[],rating:{}});break;
  case 'delTee':S.edit.tees.splice(i,1);S.edit.colPick=null;break;
  case 'teeColPick':S.edit.colPick=S.edit.colPick===i?null:i;break;
  case 'teeColSet':{const t=S.edit.tees[i];if(t){if(d.v)t.col=d.v;else delete t.col}S.edit.colPick=null;break}
  case 'saveCourse':saveCourse();return;
  case 'saveBag':{const el=document.getElementById('bagIn');const b=[...new Set(String(el&&el.value||'').split(',').map(clubCode).filter(Boolean))].slice(0,24);if(!b.length){toast('Pon al menos un palo');return}S.bag=b;S.bagAt=Date.now();queueSave('settings','main',60);toast('Bolsa guardada');break}
  case 'exp':exportData(d.v);return;
  case 'login':{const em=(document.getElementById('lgEmail')||{}).value||'',pw=(document.getElementById('lgPw')||{}).value||'';S.login.email=em.trim();
    if(!em.trim()||!pw){S.login.msg='Escribe tu email y tu contraseña.';render();return}S.login.busy=true;S.login.msg='';render();
    window.storeReady.then(st=>st.auth.signIn(em.trim(),pw)).then(()=>{S.login=null;render();startSync()}).catch(e=>{S.login.busy=false;S.login.msg=/invalid/i.test((e&&e.message)||'')?'Email o contraseña incorrectos.':'No se ha podido entrar. Revisa la conexión y prueba otra vez.';render()});return}
  case 'logout':S.confirm={t:'¿Cerrar sesión en este dispositivo? Tus datos siguen guardados en tu cuenta.',a:'logout2',ok:'Cerrar sesión'};render();return;
  default:return}
  render()}

document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;act(b.dataset.a,b.dataset)});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='cq'){S.nr.q=t.value;const r=document.getElementById('cres');if(r)r.innerHTML=courseResults();return}if(t.dataset.pn){const r=S.rounds[S.playId];if(!r)return;const hh=ensureHole(r,+t.dataset.pn);const v=t.value.slice(0,120);if(v.trim())hh.plan=v;else delete hh.plan;touch(r);return}
  if(t.dataset.pf){const r=S.rounds[S.playId];if(!r)return;const[n,k]=t.dataset.pf.split('.');const hh=ensureHole(r,+n);hh.pin[k]=num(t.value);touch(r);const g=document.getElementById('g-'+n);if(g)g.innerHTML=greenSvg(hh.pin,true,+n);return}
  if(t.dataset.f)setField(t.dataset.f,t.value);else if(t.dataset.ef)setEdit(t.dataset.ef,t.value)});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='cardImg'){const f=[...t.files];t.value='';readCard(f);return}
  if(t.id==='pinImg'){const f=[...t.files];t.value='';readPins(f);return}
  if(t.dataset.rf){const r=S.rounds[S.playId];if(!r)return;const k=t.dataset.rf,v=t.value.trim();
    if(k==='date'){if(!/^\d{4}-\d{2}-\d{2}$/.test(v)){toast('Elige una fecha');render();return}r.date=v}else{if(v)r.name=v.slice(0,60);else delete r.name}
    touch(r);render();toast(k==='date'?'Fecha cambiada':'Nombre guardado');return}
  if(t.id==='impJson'){const f=t.files[0];t.value='';if(f)importJson(f);return}
  if(t.id==='profHi'){const v=parseHi(t.value);if(t.value.trim()&&v==null){toast('Escribe el hándicap con números, por ejemplo 8,4');return}S.prof.hi=v;S.nr.hi='';S.bagAt=Date.now();queueSave('settings','main',60);toast('Hándicap guardado');return}
  const c=t.dataset.c;if(c){const[o,k]=c.split('.');S[o][k]=t.value;render();return}
  if(t.dataset.f)autofill(t)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='puttIn'){e.preventDefault();act('puttAdd',{})}if(e.key==='Enter'&&(e.target.id==='lgPw'||e.target.id==='lgEmail')){e.preventDefault();act('login',{})}if(e.key==='Enter'&&e.target.id==='fgEmail'){e.preventDefault();cuentasAct('pwReset',{})}if(e.key==='Enter'&&(e.target.id==='npPw2')){e.preventDefault();cuentasAct('pwNew',{})}});
document.addEventListener('focusout',()=>{setTimeout(()=>{const a=document.activeElement;if(S.pendingRender&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))){S.pendingRender=false;render()}},60)});
document.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('prevc'))S.prevClosed=!e.target.open},true);
window.addEventListener('error',e=>toast('Error en la página: '+(e.message||'desconocido')));
