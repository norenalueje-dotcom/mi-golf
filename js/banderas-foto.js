// Mi golf · Leer la hoja de banderas de una foto, en el propio móvil (OCR de código abierto, sin IA ni coste)
'use strict';
const TESS='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/';
const TESS_OPT={workerPath:TESS+'worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',langPath:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int'};
function loadTess(){if(window.Tesseract)return Promise.resolve();if(loadTess.p)return loadTess.p;
  return loadTess.p=new Promise((ok,ko)=>{const s=document.createElement('script');s.src=TESS+'tesseract.min.js';s.integrity='sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';s.crossOrigin='anonymous';
    s.onload=()=>ok();s.onerror=()=>{loadTess.p=null;s.remove();ko(new Error('tess'))};document.head.appendChild(s)})}

/* Prepara la imagen: tamaño cómodo para leer, gris y más contraste */
function prepImage(file){return new Promise((ok,ko)=>{const url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const W=im.naturalWidth,H=im.naturalHeight,k=Math.min(3,Math.max(1,2200/Math.max(W,H)));const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
    const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height),p=d.data;let lo=255,hi=0;const g=new Uint8ClampedArray(p.length/4);
    for(let i=0,j=0;i<p.length;i+=4,j++){const v=.299*p[i]+.587*p[i+1]+.114*p[i+2];g[j]=v;if(v<lo)lo=v;if(v>hi)hi=v}
    const sp=Math.max(1,hi-lo);for(let i=0,j=0;i<p.length;i+=4,j++){const v=(g[j]-lo)*255/sp;p[i]=p[i+1]=p[i+2]=v}x.putImageData(d,0,0);URL.revokeObjectURL(url);ok(c)};
  im.onerror=()=>{URL.revokeObjectURL(url);ko(new Error('img'))};im.src=url})}

/* ---------- interpretar el texto ----------
   Busca «fondo · lateral · lado»: «16 6D», «16/6 D», «16-6I», «12 C», «16 6 izq»… y, si va delante, el número de hoyo.
   Arreglos típicos del OCR: «6I» leído como «61» o «6l», y «6D» leído como «60» o «6O». */
const SIDE=t=>{t=t.toUpperCase();if(/^(I|IZ|IZQ|IZDA|IZQUIERDA|L|LEFT)$/.test(t))return 'I';if(/^(D|DR|DER|DCHA|DCHO|DERECHA|R|RIGHT)$/.test(t))return 'D';if(/^(C|CEN|CENTRO|CENTRADA|CENTER|M)$/.test(t))return 'C';return null};
function ocrPins(text){const lines=String(text).split(/\n+/);const found=[];
  lines.forEach((ln,li)=>{let t=ln.replace(/(\d)[\]\[!|]/g,'$1I').replace(/[|]/g,'I').replace(/(\d)[lL](?![a-z])/g,'$1I').replace(/(\d)[oO](?![a-z])/g,'$1D').replace(/,(?=\d)/g,'.');
    const tk=t.match(/\d+(?:\.\d)?|[A-Za-zÁÉÍÓÚáéíóú]+/g)||[];
    for(let i=0;i<tk.length;i++){const a=tk[i];if(!/^\d/.test(a))continue;const A=+a;
      // hoyo delante: «1 16 6D», «Hoyo 1: 16 6D»
      let hole=null,j=i;if(A>=1&&A<=18&&!a.includes('.')&&/^\d/.test(tk[i+1]||'')){const r=tryPin(tk,i+1,true);if(r){hole=A;j=i+1}}
      const r=tryPin(tk,j,hole!=null);if(!r)continue;if(r.d<1||r.d>60)continue;found.push(Object.assign(r,{n:hole,li}));i=r.end-1}});
  return found}
function tryPin(tk,i,part){let d=tk[i],nx=tk[i+1],nx2=tk[i+2];if(!d||!/^\d/.test(d))return null;
  /* Números pegados por el OCR: «1110D» → 11 · 10D, «166D» → 16 · 6D */
  if(/^\d{3,4}$/.test(d)&&nx&&SIDE(nx)&&SIDE(nx)!=='C'){const k=d.length===3?2:2;const a=+d.slice(0,k),b=+d.slice(k);if(a>=1&&a<=60&&b<=30)return{d:a,l:b,s:SIDE(nx),end:i+2}}
  const D=+d;
  if(nx&&SIDE(nx)==='C')return{d:D,l:null,s:'C',end:i+2};
  if(nx&&/^\d/.test(nx)){const L=+nx;const s=nx2&&SIDE(nx2);
    if(s&&s!=='C'&&L<=30)return{d:D,l:L,s,end:i+3};
    /* «6I» leído como «61», «12I» como «121»; «6D» como «60» */
    if(!s&&/^\d{2,3}$/.test(nx)){const head=+nx.slice(0,-1),last=nx.slice(-1);if((L>25||nx.length===3)&&head<=30){if(last==='1')return{d:D,l:head,s:'I',end:i+2};if(last==='0')return{d:D,l:head,s:'D',end:i+2}}}}
  /* Lado ilegible («28 3» al final de la línea o antes del siguiente hoyo): se guarda sin lado para que lo elijas */
  if(part&&nx&&/^\d{1,2}$/.test(nx)&&+nx<=30&&D>=3&&(nx2==null||(/^\d/.test(nx2)&&tryPin(tk,i+3))))return{d:D,l:+nx,s:'',end:i+2};
  return null}
/* Asigna hoyos: si casi todos traen número de hoyo, se usan; si no, en el orden en que aparecen */
function assignPins(found,list){const withN=found.filter(x=>x.n&&list.includes(x.n));const uniq=new Set(withN.map(x=>x.n));
  if(uniq.size>=Math.min(list.length,Math.max(3,Math.ceil(found.length*.6)))){const m=new Map();withN.forEach(x=>{if(!m.has(x.n))m.set(x.n,x)});return[...m.values()].sort((a,b)=>a.n-b.n)}
  return found.slice(0,list.length).map((x,k)=>Object.assign({},x,{n:list[k]}))}

async function readPinsOcr(files){const r=S.rounds[S.playId];if(!r||!files.length)return;S.pinOcr={busy:true,pct:0,msg:'Preparando el lector…',items:null,raw:''};render();
  let worker=null;try{await loadTess();
    worker=await Tesseract.createWorker('eng',1,Object.assign({logger:m=>{if(m.status==='recognizing text'){const p=Math.round(m.progress*100);if(p!==S.pinOcr.pct){S.pinOcr.pct=p;S.pinOcr.msg='Leyendo la hoja… '+p+' %';ocrPaint()}}else if(/loading|initializ/.test(m.status||'')){S.pinOcr.msg='Preparando el lector (la primera vez tarda un poco)…';ocrPaint()}}},TESS_OPT));
    let raw='',found=[];
    for(const f of files.slice(0,2)){const img=await prepImage(f);
      await worker.setParameters({tessedit_pageseg_mode:'3',preserve_interword_spaces:'1'});let res=await worker.recognize(img);let fd=ocrPins(res.data.text);
      if(fd.length<Math.min(9,r.list.length)){await worker.setParameters({tessedit_pageseg_mode:'11'});const res2=await worker.recognize(img);const fd2=ocrPins(res2.data.text);if(fd2.length>fd.length){fd=fd2;res=res2}}
      raw+=(raw?'\n----\n':'')+res.data.text;found=found.concat(fd)}
    const items=assignPins(found,r.list);
    S.pinOcr={busy:false,items,raw,msg:items.length?`He leído ${items.length} de ${r.list.length} hoyos${items.some(x=>!x.s)?'; en los que pone «lado ?» elige I o D abajo después de guardar':''}. Revisa que cuadran con la hoja antes de guardar.`:'No he encontrado banderas en la foto. Mira abajo lo que he leído; si me lo mandas, ajusto el lector a tu hoja.'}}
  catch(e){S.pinOcr={busy:false,items:null,raw:S.pinOcr&&S.pinOcr.raw||'',msg:e&&e.message==='img'?'No he podido abrir esa imagen. Prueba con una captura en JPG o PNG.':'No se ha podido cargar el lector. Revisa la conexión y prueba otra vez.'}}
  finally{if(worker)worker.terminate().catch(()=>{})}
  render()}
function ocrPaint(){const el=document.getElementById('ocrMsg');if(el)el.textContent=S.pinOcr.msg;const b=document.getElementById('ocrBar');if(b)b.style.width=(S.pinOcr.pct||0)+'%'}
function ocrCard(r){const O=S.pinOcr||{};const pin=x=>x.s==='C'?`${x.d} · centro`:`${x.d} · ${x.l} ${x.s==='I'?'izq.':x.s==='D'?'dcha.':'(lado ?)'}`;
  return `<section class="card"><h2>Leer la hoja de banderas</h2><p class="lbl">Elige la captura o foto de la hoja. Se lee en tu móvil, sin enviarla a nadie y gratis. Después revisas y guardas.</p>
   <div class="row"><label class="btn pri file ${O.busy?'busy':''}">${O.busy?'Leyendo…':'Elegir foto'}<input type="file" accept="image/*" multiple id="pinOcr" ${O.busy?'disabled':''}></label></div>
   ${O.busy?`<div class="pbar" aria-hidden="true"><i id="ocrBar" style="width:${O.pct||0}%"></i></div>`:''}${O.msg?`<p class="note" id="ocrMsg" role="status">${esc(O.msg)}</p>`:''}
   ${O.items&&O.items.length?`<ul class="ocrl">${O.items.map(x=>`<li><b>Hoyo ${x.n}</b><span>${esc(pin(x))}</span></li>`).join('')}</ul><div class="row"><button class="btn pri" data-a="ocrSave">Guardar estas banderas</button><button class="btn" data-a="ocrDrop">Descartar</button></div>`:''}
   ${O.raw?`<details class="ocrraw"><summary>Ver lo que ha leído</summary><pre>${esc(O.raw.slice(0,3000))}</pre></details>`:''}</section>`}
function ocrSave(){const r=S.rounds[S.playId],O=S.pinOcr;if(!r||!O||!O.items)return;let k=0;for(const x of O.items){if(!r.list.includes(x.n))continue;ensureHole(r,x.n).pin={d:x.d,l:x.s==='C'?null:x.l,s:x.s};k++}
  if(k)touch(r);S.pinOcr={busy:false,items:null,raw:O.raw,msg:`Guardadas ${k} banderas. Puedes corregir cualquiera abajo.`};render()}
document.addEventListener('change',e=>{if(e.target.id==='pinOcr'){const f=[...e.target.files];e.target.value='';readPinsOcr(f)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;if(b.dataset.a==='ocrSave')ocrSave();else if(b.dataset.a==='ocrDrop'){S.pinOcr={};render()}});
