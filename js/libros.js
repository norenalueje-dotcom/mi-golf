// Mi golf · Libros de campo: varios por campo, subidos en PDF o fotos, compartidos con todas las cuentas
'use strict';
/* ---------- Qué libros hay ----------
   Los de la base de datos (migolf_books) y el de la Barganiza que viene dentro de la app (GUIDES). */
async function loadBooks(){const st=window.GolfStore;if(!st||!st.books)return;try{const L=await st.books.list();S.booksOff=L===null;S.books=L||[]}catch(e){S.books=S.books||[]}softRender()}
function builtinBook(cid){const G=GUIDES[cid];if(!G)return null;const pages={};range(1,18).forEach(n=>pages[n]=[G.store+'h'+n+'.jpg']);
  return{id:'builtin-'+cid,course_id:cid,name:'Libro de Norena · agosto 2025',owner_name:'Norena',pages,builtin:true}}
function booksFor(cid){if(!cid)return[];const L=(S.books||[]).filter(b=>b.course_id===cid);const bi=builtinBook(cid);return bi?[bi,...L]:L}
function bookOf(cid){const L=booksFor(cid);if(!L.length)return null;const want=(S.prof.books||{})[cid];return L.find(b=>b.id===want)||L[0]}
const bookPages=(b,n)=>b&&b.pages&&Array.isArray(b.pages[n])?b.pages[n]:[];
const canDelBook=b=>!b.builtin&&(isAdmin()||b.owner===myId());

/* ---------- Enlaces temporales a las fotos (almacén privado) ---------- */
let GURL=LS.get('golf:gurl')||{};const gurlWant=new Set();let gurlT=0;
function photoUrl(path){const v=GURL[path];if(v&&v.exp>Date.now())return v.url;gurlWant.add(path);clearTimeout(gurlT);gurlT=setTimeout(fetchUrls,30);return ''}
async function fetchUrls(){const st=window.GolfStore;if(!st||!st.signedUrls||!gurlWant.size)return;const paths=[...gurlWant];gurlWant.clear();
  try{const m=await st.signedUrls('guias',paths);const exp=Date.now()+6*24*3600e3;Object.entries(m).forEach(([k,url])=>GURL[k]={url,exp});LS.set('golf:gurl',GURL);softRender()}catch(e){}}
const bookPre={};function prefetchBook(r){const b=bookOf(r&&r.courseId);if(!b||bookPre[b.id])return;bookPre[b.id]=1;
  const all=r.list.flatMap(n=>bookPages(b,n));all.forEach(p=>photoUrl(p));setTimeout(()=>all.forEach(p=>{const u=photoUrl(p);if(u){const im=new Image();im.src=u}}),2500)}

/* ---------- La guía en la vuelta ---------- */
function guideCard(r,n){const L=booksFor(r&&r.courseId);if(!L.length)return '';const b=bookOf(r.courseId);prefetchBook(r);
  const ps=bookPages(b,n),pi=Math.min(S.gpage||0,Math.max(0,ps.length-1)),src=ps.length?photoUrl(ps[pi]):'',o=!!S.guideOpen;
  const pick=L.length>1?`<div class="bkpick" role="group" aria-label="Libro">${L.map(x=>`<button class="chip${x.id===b.id?' on':''}" data-a="lbSel" data-c="${esc(r.courseId)}" data-id="${esc(x.id)}" aria-pressed="${x.id===b.id}">${esc(x.name)}</button>`).join('')}</div>`:'';
  const tabs=ps.length>1?`<div class="seg pgseg">${ps.map((_,k)=>`<button data-a="lbPage" data-v="${k}" aria-pressed="${k===pi}">Página ${k+1}</button>`).join('')}</div>`:'';
  const img=ps.length?(src?`<img src="${src}" alt="Hoyo ${n} en el libro ${esc(b.name)}">`:`<span class="hint">Cargando la foto…</span>`):'<span class="hint">Este libro no tiene página para este hoyo.</span>';
  return `<section class="card guide"><button class="gtog" data-a="guide" aria-expanded="${o}"><span><b>Guía del hoyo</b><small>${esc(b.name)}${L.length>1?` · ${L.length} libros`:''}</small></span><span class="lnk">${o?'Ocultar':'Ver'}</span></button>
   ${o?`${pick}${tabs}<button class="gimg" data-a="guideFull" aria-label="Ver la guía a pantalla completa">${img}</button>`:''}</section>
  ${S.guideFull&&src?`<div class="gfull" role="dialog" aria-modal="true" aria-label="Guía del hoyo ${n}"><div class="gfbar"><b>Hoyo ${n}${ps.length>1?` · pág. ${pi+1}/${ps.length}`:''}</b><span>Toca la foto para ${S.guideFull===2?'ajustarla':'ampliarla'}</span>${ps.length>1?`<button class="btn sm" data-a="lbPage" data-v="${(pi+1)%ps.length}">Otra página</button>`:''}<button class="btn sm" data-a="guideClose">Cerrar</button></div><div class="gfsc"><img class="${S.guideFull===2?'z2':''}" src="${src}" alt="Hoyo ${n}" data-a="guideZoom"></div></div>`:''}`}

/* ---------- Lista en Más ---------- */
function booksCard(){if(S.booksOff)return '';const all=courseList().flatMap(c=>booksFor(c.id).map(b=>({b,c})));
  return `<section class="card" id="booksCard"><div class="shot-h"><h2>Libros de campo</h2><button class="btn pri sm" data-a="lbNew">+ Libro</button></div>
   ${all.length?`<ul class="bkl">${all.map(({b,c})=>{const nh=Object.keys(b.pages||{}).filter(k=>bookPages(b,k).length).length;
     return `<li><span class="ri-c"><b>${esc(c.name)}</b><small>${esc(b.name)} · ${nh} hoyos${b.builtin?' · viene en la app':b.owner_name?' · de '+esc(b.owner===myId()?'ti':b.owner_name):''}</small></span>${canDelBook(b)?`<button class="btn sm ghost" data-a="lbDel" data-id="${esc(b.id)}">Borrar</button>`:''}</li>`}).join('')}</ul>`:'<p class="mut">Aún no hay libros.</p>'}
   <p class="hint">Sube el libro en PDF o una foto por hoyo. Todas las cuentas lo verán en la «Guía del hoyo» de ese campo; si hay varios, se elige cuál ver.</p></section>`}

/* ---------- Subir un libro ---------- */
const BK_W=900;
function bkState(){return S.bk||(S.bk={course:'',name:'',pages:[],start:1,per:1,order:'book',cut:true,busy:'',prog:'',msg:''})}
function holesOfCourse(cid){const c=S.courses[cid];return c&&(c.n||c.holes&&c.holes.length)===9?9:18}
let pdfLib=null;
function loadPdfJs(){if(pdfLib)return Promise.resolve(pdfLib);return new Promise((ok,ko)=>{const s=document.createElement('script');s.src='js/vendor/pdf.min.js';
  s.onload=()=>{const L=window.pdfjsLib;if(!L){ko(new Error('pdf.js'));return}L.GlobalWorkerOptions.workerSrc='js/vendor/pdf.worker.min.js';pdfLib=L;ok(L)};s.onerror=()=>ko(new Error('No se ha podido cargar el lector de PDF'));document.head.appendChild(s)})}
const canvasBlob=(cv,q=.82)=>new Promise(ok=>cv.toBlob(ok,'image/jpeg',q));
/* Página casi en blanco (hojas de anotar sin dibujo): más del 90 % de píxeles blancos */
function blankness(cv){const w=48,h=Math.round(48*cv.height/cv.width),t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.drawImage(cv,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data;let wh=0;for(let i=0;i<d.length;i+=4)if(d[i]>235&&d[i+1]>235&&d[i+2]>235)wh++;return wh/(w*h)}
/* Hoja de apuntar (tabla de líneas horizontales a distancias iguales): la recorta y deja el resto (green y caídas) sin márgenes en blanco */
function tableCrop(cv){const W=cv.width,H=cv.height,d=cv.getContext('2d').getImageData(0,0,W,H).data,f=new Float32Array(H),g=y=>{let s=0;for(let x=0,i=y*W*4;x<W;x++,i+=4)if(d[i]+d[i+1]+d[i+2]<450)s++;return s/W};
  for(let y=0;y<H;y++)f[y]=g(y);const thin=[];for(let y=4;y<H-4;y++)if(f[y]>.55&&(f[y-4]+f[y+4])/2<.2)thin.push(y);
  const G=[];thin.forEach(y=>{const l=G[G.length-1];if(l&&y-l[l.length-1]<=3)l.push(y);else G.push([y])});const c=G.map(l=>l.reduce((a,b)=>a+b,0)/l.length);
  let best=null;for(let i=0;i<c.length;i++){let j=i;const gs=[];while(j+1<c.length){const q=c[j+1]-c[j];if(q<.03*H||q>.12*H)break;const t=[...gs,q];if(Math.max(...t)/Math.min(...t)>1.6)break;gs.push(q);j++}if(j-i+1>=4&&(!best||j-i>best[1]-best[0]))best=[i,j]}
  if(!best)return null;let[i,k]=best;const top=c[i];while(k+1<c.length&&c[k+1]-c[k]<=.06*H)k++;const bot=c[k];
  let y0,y1;if((top+bot)/2>H/2){y0=0;y1=Math.round(top)-6}else{y0=Math.round(bot)+6;y1=H}
  const m=Math.round(.025*Math.max(H,W));let X0=W,X1=-1,Y0=H,Y1=-1;for(let y=Math.max(y0,m);y<Math.min(y1,H-m);y++)for(let x=m,i2=(y*W+m)*4;x<W-m;x++,i2+=4)if(d[i2]<235||d[i2+1]<235||d[i2+2]<235){if(x<X0)X0=x;if(x>X1)X1=x;if(y<Y0)Y0=y;if(y>Y1)Y1=y}
  if(X1<0||Y1-Y0<.15*H)return null;const p=10;return{x:Math.max(0,X0-p),y:Math.max(0,Y0-p),w:Math.min(W,X1+p)-Math.max(0,X0-p),h:Math.min(H,Y1+p)-Math.max(0,Y0-p)}}
async function cropBlob(cv,r){const t=document.createElement('canvas');t.width=r.w;t.height=r.h;t.getContext('2d').drawImage(cv,r.x,r.y,r.w,r.h,0,0,r.w,r.h);const b=await canvasBlob(t);t.width=t.height=0;return b}
const pgBlob=(B,p)=>B.cut&&p.cut?p.cut.blob:p.blob,pgUrl=(B,p)=>B.cut&&p.cut?p.cut.url:p.url;
async function bkReadPdf(file){const B=bkState();B.busy='read';B.msg='';bkFree(B);B.pages=[];render();
  try{const L=await loadPdfJs();const doc=await L.getDocument({data:await file.arrayBuffer()}).promise;const P=doc.numPages;
    for(let i=1;i<=P;i++){B.prog=`Leyendo página ${i} de ${P}…`;softRender();const pg=await doc.getPage(i),v0=pg.getViewport({scale:1}),sc=Math.min(3,BK_W/v0.width),v=pg.getViewport({scale:sc});
      const cv=document.createElement('canvas');cv.width=Math.round(v.width);cv.height=Math.round(v.height);const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
      await pg.render({canvasContext:cx,viewport:v}).promise;const blob=await canvasBlob(cv),blank=blankness(cv)>.9,tc=blank?null:tableCrop(cv);let cut=null;if(tc){const cb=await cropBlob(cv,tc);cut={blob:cb,url:URL.createObjectURL(cb)}}
      B.pages.push({blob,url:URL.createObjectURL(blob),cut,blank,rot:false,skip:false});cv.width=cv.height=0}
    bkGuess();if(!B.name)B.name=bkName(file.name)}
  catch(e){B.msg='No he podido leer ese PDF. Si es un PowerPoint, guárdalo antes como PDF.'}B.busy='';B.prog='';render()}
async function bkReadImages(files){const B=bkState();B.busy='read';B.msg='';bkFree(B);B.pages=[];render();
  files.sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true}));
  for(const f of files){try{const bm=await createImageBitmap(f);const sc=Math.min(1,BK_W*1.4/bm.width),cv=document.createElement('canvas');cv.width=Math.round(bm.width*sc);cv.height=Math.round(bm.height*sc);
    cv.getContext('2d').drawImage(bm,0,0,cv.width,cv.height);const blob=await canvasBlob(cv);B.pages.push({blob,url:URL.createObjectURL(blob),blank:false,rot:false,skip:false});cv.width=cv.height=0}catch(e){}}
  B.start=1;B.per=1;B.order='book';if(!B.name)B.name=bkName(files[0]&&files[0].name||'');B.busy='';render()}
const bkFree=B=>B.pages.forEach(p=>{URL.revokeObjectURL(p.url);if(p.cut)URL.revokeObjectURL(p.cut.url)});
const bkName=fn=>{const base=String(fn||'').replace(/\.[a-z0-9]+$/i,'').replace(/^[0-9a-f]{8}-/i,'').replace(/[_-]+/g,' ').trim();return (base?base+' · ':'')+(myName()||'Libro')};
/* Adivina dónde empieza el hoyo 1 y cuántas páginas hay por hoyo (portada + 1 o 2 páginas por hoyo) */
function bkGuess(){const B=bkState(),P=B.pages.length,N=holesOfCourse(B.course);
  if(P>=2*N+1){B.per=2;B.start=P-2*N+1}else if(P>=2*N){B.per=2;B.start=1}else if(P>=N+1){B.per=1;B.start=P-N+1}else{B.per=1;B.start=1}
  B.order=B.per===2?'last':'book'}
function bkPlan(){const B=bkState(),N=holesOfCourse(B.course),out=[];
  for(let n=1;n<=N;n++){const ix=[];for(let k=0;k<B.per;k++){const i=B.start-1+(n-1)*B.per+k;if(i<B.pages.length)ix.push(i)}
    const use=ix.filter(i=>!B.pages[i].blank&&!B.pages[i].skip);out.push({n,ix,use:B.order==='last'?use.slice().reverse():use})}return out}
function vBook(){const B=bkState(),cs=courseList(),plan=B.pages.length?bkPlan():[],N=holesOfCourse(B.course);
  const head=`<header class="hd"><button class="btn ghost sm" data-a="lbBack">‹ Más</button><h1>Añadir libro</h1></header>`;
  const step1=`<section class="card"><label class="fld"><span>Campo</span><select class="in left" id="bkCourse"><option value="">Elige el campo…</option>${cs.map(c=>`<option value="${esc(c.id)}"${c.id===B.course?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
   <p class="hint">¿No está el campo? Añádelo antes desde la RFEG en Más › Campos.</p>
   <label class="fld"><span>Nombre del libro</span><input class="in left" id="bkName" value="${esc(B.name)}" maxlength="80" placeholder="Por ejemplo: Berbes · marzo 2026"></label>
   <div class="row"><label class="btn ${B.course?'pri':''} file ${B.busy?'busy':''}">${B.busy==='read'?esc(B.prog||'Leyendo…'):B.pages.length?'Elegir otro archivo':'Elegir PDF o fotos'}<input type="file" id="bkFile" accept="application/pdf,image/jpeg,image/png,image/webp,.pptx" multiple ${B.busy||!B.course?'disabled':''}></label></div>
   <p class="hint">Un PDF con todo el libro, o una foto por hoyo (en orden). Si lo tienes en PowerPoint, guárdalo antes como PDF (Archivo › Exportar › PDF).</p>${B.msg?`<p class="note">${esc(B.msg)}</p>`:''}</section>`;
  if(!B.pages.length||B.busy==='read')return head+step1;
  const nUse=plan.reduce((a,h)=>a+h.use.length,0),miss=plan.filter(h=>!h.use.length).map(h=>h.n);
  return head+step1+`<section class="card"><h2>Páginas de cada hoyo</h2><p class="lbl">${B.pages.length} páginas. Revisa que cada hoyo tenga las suyas. Toca ↻ para girar una página y ✕ para no subirla. Las páginas casi en blanco no se suben.</p>
   <div class="two"><label class="fld"><span>El hoyo 1 empieza en la página</span><select class="in" id="bkStart">${range(1,Math.max(1,B.pages.length)).map(i=>`<option${i===B.start?' selected':''}>${i}</option>`).join('')}</select></label>
   <div class="fld"><span>Páginas por hoyo</span><div class="seg wide">${seg('lbPer',[['1','1'],['2','2']],String(B.per))}</div></div></div>
   ${B.per===2?`<div class="fld"><span>En la vuelta, enseñar primero</span><div class="seg wide">${seg('lbOrder',[['last','La 2.ª página'],['book','La 1.ª página']],B.order)}</div></div><div class="row"><button class="btn sm" data-a="lbRotFirst">↻ Girar la 1.ª página de todos los hoyos</button></div>`:''}
   ${B.pages.some(p=>p.cut)?`<label class="chk"><input type="checkbox" id="bkCut" ${B.cut?'checked':''}> Quitar la hoja de apuntar (tabla) de las páginas de green</label>`:''}
   <div class="bkplan">${plan.map(h=>`<div class="bkh"><b>Hoyo ${h.n}</b><div class="bkth">${h.ix.map(i=>{const p=B.pages[i],off=p.blank||p.skip;return `<figure class="${off?'off':''}"><img src="${pgUrl(B,p)}" alt="Página ${i+1}" style="${p.rot?'transform:rotate(180deg)':''}"><figcaption>pág. ${i+1}${p.blank?' · en blanco':p.skip?' · no se sube':h.use[0]===i&&h.use.length>1?' · primera':''}</figcaption>${p.blank?'':`<span class="bkbt"><button class="btn sm" data-a="lbRot" data-i="${i}" aria-label="Girar la página ${i+1}">↻</button><button class="btn sm" data-a="lbSkip" data-i="${i}" aria-label="${p.skip?'Subir':'No subir'} la página ${i+1}">${p.skip?'↩':'✕'}</button></span>`}</figure>`}).join('')||'<span class="mut">Sin página</span>'}</div></div>`).join('')}</div>
   ${miss.length?`<p class="note">Sin página: hoyo${miss.length>1?'s':''} ${miss.join(', ')}.</p>`:''}
   <button class="btn pri big" data-a="lbSave" ${B.busy||!nUse?'disabled':''}>${B.busy==='save'?esc(B.prog||'Subiendo…'):`Subir el libro (${nUse} páginas)`}</button></section>`}
async function rotBlob(blob){const bm=await createImageBitmap(blob),cv=document.createElement('canvas');cv.width=bm.width;cv.height=bm.height;const x=cv.getContext('2d');x.translate(cv.width,cv.height);x.rotate(Math.PI);x.drawImage(bm,0,0);const b=await canvasBlob(cv);cv.width=cv.height=0;return b}
async function bkSave(){const B=bkState(),st=window.GolfStore;if(!st||!st.books)return;const el=document.getElementById('bkName');if(el)B.name=el.value.trim();
  if(!B.course){toast('Elige el campo');return}if(!B.name){toast('Ponle nombre al libro');return}
  const plan=bkPlan(),total=plan.reduce((a,h)=>a+h.use.length,0),id='b-'+uid().toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,20).padEnd(8,'0'),pages={},done=[];
  B.busy='save';render();
  try{let k=0;for(const h of plan){pages[h.n]=[];for(let j=0;j<h.use.length;j++){const p=B.pages[h.use[j]];k++;B.prog=`Subiendo ${k} de ${total}…`;softRender();
      const path=`${id}/h${h.n}-${j+1}.jpg`;await st.books.upload(path,p.rot?await rotBlob(pgBlob(B,p)):pgBlob(B,p));done.push(path);pages[h.n].push(path)}}
    await st.books.add({id,course_id:B.course,name:B.name.slice(0,80),owner_name:myName(),pages});
    S.prof.books=Object.assign({},S.prof.books,{[B.course]:id});S.bagAt=Date.now();queueSave('settings','main',60);
    bkFree(B);S.bk=null;S.mas='main';toast('Libro subido: lo verás en la «Guía del hoyo»');await loadBooks()}
  catch(e){B.busy='';B.prog='';B.msg=S.booksOff?'Falta activar los libros en Supabase (el SQL de libros).':'No se ha podido subir: '+((e&&e.message)||'error')+'. Prueba otra vez.';st.books.removeFiles(done).catch(()=>{})}render()}
async function bkDelete(id){const st=window.GolfStore,b=(S.books||[]).find(x=>x.id===id);if(!b||!st)return;
  try{await st.books.remove(id);const files=Object.values(b.pages||{}).flat();st.books.removeFiles(files).catch(()=>{});S.books=S.books.filter(x=>x.id!==id);toast('Libro borrado')}catch(e){toast('No se ha podido borrar')}render()}

function librosAct(a,d){const B=S.bk;switch(a){
  case 'lbNew':{S.bk=null;const B2=bkState();B2.course=d.c||'';S.view='mas';S.mas='book';S.edit=null;render();window.scrollTo(0,0);return}
  case 'lbBack':if(B)bkFree(B);S.bk=null;S.mas='main';render();window.scrollTo(0,0);return;
  case 'lbPer':B.per=+d.v;B.order=B.per===2?'last':'book';if(B.per===2&&B.start+2*holesOfCourse(B.course)-1>B.pages.length)B.start=Math.max(1,B.pages.length-2*holesOfCourse(B.course)+1);break;
  case 'lbOrder':B.order=d.v;break;
  case 'lbRot':B.pages[+d.i].rot=!B.pages[+d.i].rot;break;
  case 'lbSkip':B.pages[+d.i].skip=!B.pages[+d.i].skip;break;
  case 'lbRotFirst':{const pl=bkPlan(),firsts=pl.map(h=>h.ix[0]).filter(i=>i!=null&&!B.pages[i].blank);const on=!firsts.every(i=>B.pages[i].rot);firsts.forEach(i=>B.pages[i].rot=on);break}
  case 'lbSave':bkSave();return;
  case 'lbDel':S.confirm={t:'¿Borrar este libro? Desaparece para todas las cuentas.',a:'lbDel2',id:d.id};break;
  case 'lbSel':S.prof.books=Object.assign({},S.prof.books,{[d.c]:d.id});S.gpage=0;S.bagAt=Date.now();queueSave('settings','main',60);break;
  case 'lbPage':S.gpage=+d.v;break;
  default:return}render()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(/^lb/.test(b.dataset.a))librosAct(b.dataset.a,b.dataset)});
document.addEventListener('change',e=>{const t=e.target,B=S.bk;if(!B)return;
  if(t.id==='bkCourse'){B.course=t.value;if(B.pages.length)bkGuess();render();return}
  if(t.id==='bkName'){B.name=t.value;return}
  if(t.id==='bkStart'){B.start=+t.value;render();return}
  if(t.id==='bkCut'){B.cut=t.checked;render();return}
  if(t.id==='bkFile'){const fs=[...t.files];t.value='';if(!fs.length)return;const nm=document.getElementById('bkName');if(nm)B.name=nm.value.trim();
    if(fs.some(f=>/\.pptx?$/i.test(f.name))){B.msg='Los PowerPoint no se pueden leer directamente: en PowerPoint, Archivo › Exportar › PDF, y sube ese PDF.';render();return}
    const pdf=fs.find(f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name));if(pdf)bkReadPdf(pdf);else bkReadImages(fs.filter(f=>/^image\//.test(f.type)))}});
