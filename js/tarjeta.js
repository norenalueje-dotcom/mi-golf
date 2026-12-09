/* ---------- Leer la tarjeta del campo sin IA: foto (lector en el móvil) o texto copiado de la web del campo ----------
   Se buscan filas con 9 o 18 números: «Hole/Hoyo», «Par», «Handicap/HCP/S.I./Index» y una fila por barra (su nombre y los metros o yardas de cada hoyo).
   Si la tarjeta viene partida en ida y vuelta (dos filas con el mismo nombre de 9 números), se juntan. Las columnas Out/In/Total se quitan.
   Valoración y slope: «72.1/131», «Rating 72.1 Slope 131», «CR 72,1 SR 131» o «Vc 72,1 Vs 131» en la fila de la barra o en otra fila con su nombre. */
const TJ_LAB={hole:/^(holes?|hoyos?|trou|hole no\.?|no\.)$/i,par:/^(par|pars)$/i,hcp:/^(hcp|hdcp|hdcp\.|handicap|hándicap|h'?cap|s\.?i\.?|stroke( index)?|index|idx|men'?s? hcp|ladies'? hcp|women'?s? hcp)$/i};
const TJ_SKIP=/^(out|in|tot|total|ida|vuelta|vta|net|neto|score|player|jugador|marker|date|fecha)$/i;
function tjNums(line){/* números de la fila, sin la etiqueta */const toks=line.replace(/[|;]/g,' ').replace(/\t/g,' ').trim().split(/\s+/);const lab=[],nums=[];let started=false;
  for(const t of toks){const m=/^(\d{1,3}(?:[.,]\d)?)$/.exec(t);if(m){started=true;nums.push(parseFloat(m[1].replace(',','.')))}else if(/^\d{4,5}$/.test(t)){/* total de yardas: fuera */}else if(!started)lab.push(t);else if(TJ_SKIP.test(t)||/^[\d,.]+$/.test(t)){/*skip*/}else lab.push(t)}
  return{lab:lab.join(' ').replace(/[:.]+$/,'').trim(),nums}}
function tjHoleVals(nums){/* quitar sumas Out/In/Total: 9 → 9; 10 → 9 (+tot); 18 → 18; 19 → 18; 20/21 → ida, vuelta */
  if(nums.length===9||nums.length===18)return nums;if(nums.length===10)return nums.slice(0,9);if(nums.length===19)return nums.slice(0,18);
  if(nums.length===20)return nums.slice(0,9).concat(nums.slice(10,19));if(nums.length===21)return nums.slice(0,9).concat(nums.slice(10,19));if(nums.length===11)return nums.slice(0,9);return null}
function tjRating(line){let m=/(\d{2}[.,]\d)\s*\/\s*(\d{2,3})\b/.exec(line)||/(?:rating|cr|vc|course rating)\D{0,6}(\d{2}[.,]\d)\D{1,20}(?:slope|sr|vs)\D{0,6}(\d{2,3})/i.exec(line);
  return m?{vc:parseFloat(m[1].replace(',','.')),vs:parseInt(m[2],10)}:null}
function tjParse(text,unitsYd){const lines=String(text||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  const rows=[];const ratings={};
  for(const l of lines){const r=tjRating(l);const {lab,nums}=tjNums(l.replace(/(\d{2}[.,]\d)\s*\/\s*(\d{2,3})\b/,' '));
    if(r){const k=(lab||'').toLowerCase().replace(/\b(rating|slope|course|cr|sr|vc|vs)\b/gi,'').trim()||'_';ratings[k]=r}
    const v=tjHoleVals(nums);if(v)rows.push({lab,v,raw:l})}
  /* juntar ida + vuelta con la misma etiqueta */
  const merged=[];rows.forEach(r=>{const key=r.lab.toLowerCase();const prev=merged.find(x=>x.key===key&&x.v.length===9&&r.v.length===9&&!x.done);if(prev){prev.v=prev.v.concat(r.v);prev.done=true}else merged.push({key,lab:r.lab,v:r.v.slice()})});
  const out={holes:null,par:null,hcp:null,tees:[]};
  for(const r of merged){const L=r.lab||'';
    if(TJ_LAB.hole.test(L)||(!out.holes&&r.v.every((x,i)=>x===i+1||x===i+10)))out.holes=r.v;
    else if(TJ_LAB.par.test(L)||(!L&&r.v.every(x=>x>=3&&x<=6)))out.par=out.par||r.v;
    else if(TJ_LAB.hcp.test(L)||(r.v.every(x=>Number.isInteger(x)&&x>=1&&x<=18)&&new Set(r.v).size===r.v.length&&!r.v.every((x,i)=>x===i+1)))out.hcp=out.hcp||r.v;
    else if(r.v.every(x=>x>=40&&x<=700)){const k=L.toLowerCase();const rt=ratings[k]||Object.entries(ratings).find(([kk])=>kk!=='_'&&(k.includes(kk)||kk.includes(k)))?.[1]||null;
      out.tees.push({name:(L||'Tee').replace(/\b(tees?|barras?|yards?|yds|metros|meters)\b/gi,'').trim()||'Tee',len:r.v.map(x=>unitsYd?Math.round(x/YD):x),rating:rt})}}
  const N=Math.max(out.par?out.par.length:0,out.hcp?out.hcp.length:0,...out.tees.map(t=>t.len.length),0);
  return Object.assign(out,{n:N>9?18:N?9:0})}
function tjApply(E,P){if(!P.n){E.msg='No he encontrado filas con los 9 o 18 hoyos. Prueba con una foto más recta o copia la tabla de la web del campo.';return false}
  const N=P.n;E.n=N;E.holes=range(1,N).map(n=>{const h=E.holes&&E.holes[n-1]||{};return{par:P.par?P.par[n-1]:h.par,hcp:P.hcp?P.hcp[n-1]:h.hcp}});
  if(P.tees.length){const sx=S.prof&&S.prof.sex==='M'?'M':'F';E.tees=P.tees.slice(0,8).map(t=>({name:t.name.slice(0,30),m:t.len.slice(0,N),rating:t.rating?{[/wom|lad|dam/i.test(t.name)?'F':sx]:{vc:t.rating.vc,vs:t.rating.vs}}:{}}))}
  const bits=[P.par?'par':'',P.hcp?'hándicap de cada hoyo':'',P.tees.length?P.tees.length+(P.tees.length===1?' barra':' barras'):''].filter(Boolean);
  E.msg=`${N} hoyos leídos: ${bits.join(' · ')||'algo'}. ${P.tees.some(t=>t.rating)?'':'Falta la valoración y el slope: escríbelos en cada barra. '}Revisa los números antes de guardar.`;return true}
async function tjPhoto(files){const E=S.edit;if(!E||!files.length)return;E.busy=true;E.msg='Preparando el lector…';render();
  try{await loadTess();const w=await Tesseract.createWorker('eng',1,TESS_OPT);await w.setParameters({preserve_interword_spaces:'1'});let txt='';
    for(const f of files.slice(0,4)){E.msg='Leyendo la tarjeta…';render();const {data}=await w.recognize(f);txt+=data.text+'\n'}await w.terminate();
    E.cardText=txt;const P=tjParse(txt,UNITS==='yd'||/yard|yds/i.test(txt));tjApply(E,P)}
  catch(e){E.msg='No se ha podido leer la foto. Prueba otra vez o copia el texto de la tarjeta.'}
  E.busy=false;if(S.edit===E)render()}
function tjText(){const E=S.edit;if(!E)return;const el=document.getElementById('cardTxt');const t=el?el.value:'';E.cardText=t;const P=tjParse(t,UNITS==='yd'||/yard|yds/i.test(t));tjApply(E,P);render()}
function tjCard(E){return `<section class="card"><h2>Leer la tarjeta</h2><p class="lbl">Foto de la tarjeta (se lee en tu móvil, gratis) o el texto de la tarjeta copiado de la web del campo. Rellena par, hándicap de cada hoyo, la distancia de cada barra y, si aparecen, valoración y slope.</p>
  <div class="row"><label class="btn pri file ${E.busy?'busy':''}">${E.busy?'Leyendo…':'Foto de la tarjeta'}<input type="file" accept="image/*" multiple id="cardOcr" ${E.busy?'disabled':''}></label></div>
  <details${E.cardText?' open':''}><summary>Pegar el texto de la tarjeta</summary><textarea class="in ta" id="cardTxt" placeholder="Hole 1 2 3 4 5 6 7 8 9…&#10;Par 4 4 3 5…&#10;Handicap 7 15 11…&#10;Blue 72.1/131 412 385 176…">${esc(E.cardText||'')}</textarea><button class="btn" data-a="tjText">Leer texto</button></details>
  ${E.msg?`<p class="note">${esc(E.msg)}</p>`:''}<p class="hint">Las distancias se leen en ${UNITS==='yd'?'yardas':'metros'} (cámbialo en Más › Unidades). Puedes corregir cualquier número abajo.</p></section>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a="tjText"]');if(b)tjText()});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='cardOcr'){const f=[...t.files];t.value='';tjPhoto(f)}});
