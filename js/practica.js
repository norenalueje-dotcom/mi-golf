/* ---------- Prácticas con launch monitor (FlightScope u otro CSV) ----------
   Cada sesión se guarda en la colección «lm» de tu cuenta: fecha, hora y los golpes (palo, etiqueta, carry, total y lateral en metros,
   y si vienen: velocidad de bola, spin, altura, salida vertical y tipo de golpe). Los palos del CSV («7 Iron», «Sand Wedge») se pasan
   a los de tu bolsa con S.prof.lmMap, que se puede cambiar en Más sin volver a importar. La etiqueta («30 Mts», «50») es la
   distancia objetivo de los golpes parciales de wedge. */
const LM_YD=0.9144,LM_FT=0.3048;
function normLm(x){if(!x||typeof x!=='object'||!Array.isArray(x.shots)||!x.date)return null;x.shots=x.shots.filter(s=>s&&typeof s==='object'&&s.c&&Number.isFinite(+s.ca));return x}
function lmCsvRows(t){t=String(t).replace(/^﻿/,'');const l0=t.split('\n')[0],d=l0.split(';').length>l0.split(',').length?';':',';
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch==='"')q=true;else if(ch===d){row.push(f);f=''}else if(ch==='\n'){row.push(f.replace(/\r$/,''));rows.push(row);row=[];f=''}else f+=ch}
  if(f||row.length){row.push(f.replace(/\r$/,''));rows.push(row)}return rows.filter(r=>r.some(c=>String(c).trim()))}
const LM_MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12,ene:1,abr:4,ago:8,dic:12};
function lmDateFromName(n){const m=/(\d{1,2})-([a-z]{3})-(\d{4})(?:_(\d{1,2})_(\d{2})_(am|pm))?/i.exec(n||'');if(!m)return null;const mo=LM_MON[m[2].toLowerCase()];if(!mo)return null;
  let h=m[4]!=null?+m[4]:null;if(h!=null&&m[6])h=h%12+(m[6].toLowerCase()==='pm'?12:0);
  return{date:`${m[3]}-${String(mo).padStart(2,'0')}-${String(+m[1]).padStart(2,'0')}`,time:h!=null?`${String(h).padStart(2,'0')}:${m[5]}`:''}}
const lmNum=v=>{const s=String(v==null?'':v).trim().replace(',','.');if(!s||s==='-')return null;const m=/^(-?\d+(?:\.\d+)?)\s*([LR])?/i.exec(s);if(!m)return null;const x=+m[1];return m[2]&&m[2].toUpperCase()==='L'?-x:x};
const lmUnit=h=>/\(yds?\)/i.test(h)?LM_YD:/\(ft\)/i.test(h)?LM_FT:1;
const LM_CLUB_RX=/^(driver|\d\s*(wood|iron|hybrid)|(pitching|gap|sand|lob|approach)\s*wedge)/i;
/* Etiqueta: distancia objetivo («30 Mts» → «30 m»), otro palo («4 Wood» dentro de «5 Wood») o una nota («C-C») */
function lmLabel(club,lab){lab=String(lab||'').trim();if(!lab)return{club,l:''};
  const m=/^(\d{2,3})\s*(m|mts|mt|metros|meters)?\.?$/i.exec(lab);if(m)return{club,l:m[1]+' m'};
  if(/^driver\s*\d*$/i.test(lab))return{club:'Driver',l:''};
  if(LM_CLUB_RX.test(lab)){if(lab.toLowerCase().startsWith(club.toLowerCase()))return{club,l:lab.slice(club.length).trim()};return{club:lab,l:''}}
  return{club,l:lab}}
function lmFromCsv(text,fname,mtime){const R=lmCsvRows(text);if(R.length<2)return null;const H=R[0].map(h=>String(h).trim()),col=re=>H.findIndex(h=>re.test(h));
  const iC=col(/^club$/i),iN=col(/^club\s*name$/i),iS=col(/^shot$/i),iCa=col(/^carry/i),iT=col(/^total/i),iL=col(/^lateral/i),iB=col(/^ball/i),iSp=col(/^spin\s*\(rpm/i),iH=col(/^height/i),iLv=col(/^launch\s*v/i),iTy=col(/^shot\s*type/i),iCs=col(/^club\s*\(/i);
  if(iC<0||iCa<0)return null;
  const kC=lmUnit(H[iCa]),kT=iT>=0?lmUnit(H[iT]):kC,kL=iL>=0?lmUnit(H[iL]):kC,kH=iH>=0?lmUnit(H[iH]):1,kB=iB>=0&&/mph/i.test(H[iB])?1.609344:1,kCs=iCs>=0&&/mph/i.test(H[iCs])?1.609344:1,r1=v=>Math.round(v*10)/10;
  const shots=[];
  for(const r of R.slice(1)){if(iS>=0&&!/^\d+$/.test(String(r[iS]||'').trim()))continue;const ca=lmNum(r[iCa]);if(ca==null||ca<=0)continue;
    const lb=lmLabel(String(r[iC]||'').trim(),iN>=0?r[iN]:'');if(!lb.club)continue;
    const o={c:lb.club.slice(0,24),ca:r1(ca*kC)};if(lb.l)o.l=lb.l.slice(0,16);
    const g=(i,k)=>{if(i<0)return null;const v=lmNum(r[i]);return v==null?null:v*k};
    const to=g(iT,kT),la=g(iL,kL),b=g(iB,kB),sp=g(iSp,1),hh=g(iH,kH),lv=g(iLv,1);
    if(to!=null)o.to=r1(to);if(la!=null)o.la=r1(la);if(b!=null)o.bs=r1(b);if(sp!=null)o.sp=Math.round(sp);if(hh!=null)o.h=r1(hh);if(lv!=null)o.lv=r1(lv);const cs=g(iCs,kCs);if(cs!=null&&cs>0)o.cs=r1(cs);
    if(iTy>=0&&r[iTy]&&r[iTy]!=='-')o.ty=String(r[iTy]).trim().slice(0,12);shots.push(o)}
  if(!shots.length)return null;
  const dt=lmDateFromName(fname)||(()=>{const d=new Date(mtime||Date.now());return{date:d.toISOString().slice(0,10),time:''}})();
  let h=0;const sig=JSON.stringify(shots.map(s=>[s.c,s.ca,s.la]));for(let i=0;i<sig.length;i++)h=(h*31+sig.charCodeAt(i))|0;
  return{id:'lm-'+dt.date.replace(/-/g,'')+'-'+(h>>>0).toString(36),src:/flightscope|full_session/i.test(fname||'')?'FlightScope':'CSV',date:dt.date,time:dt.time,file:String(fname||'').slice(0,80),shots}}
/* Palo del CSV → palo de tu bolsa */
function lmDefCode(raw){const b=S.bag,has=c=>b.includes(c),r=String(raw).toLowerCase(),pick=(...c)=>c.find(has)||c[c.length-1];let m;
  if(/^driver/.test(r))return 'Dr';
  if((m=/^(\d)\s*wood/.exec(r)))return pick(m[1]+'W','M'+m[1]);
  if((m=/^(\d)\s*hybrid/.exec(r)))return 'H'+m[1];
  if((m=/^(\d)\s*iron/.exec(r)))return m[1];
  if(/^pitching/.test(r))return 'PW';
  if(/^(gap|approach)/.test(r))return pick('50','52','48','GW');
  if(/^sand/.test(r))return pick('56','54','SW');
  if(/^lob/.test(r))return pick('60','58','LW');
  return String(raw).slice(0,8)}
const lmCode=raw=>(S.prof&&S.prof.lmMap&&S.prof.lmMap[raw])||lmDefCode(raw);
const lmOrd=c=>{const i=S.bag.indexOf(c);return i<0?99:i};
const lmList=()=>Object.values(S.lm||{}).sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
async function lmImport(files){let add=0,dup=0,bad=0;
  for(const f of files){let s=null;try{s=lmFromCsv(await f.text(),f.name,f.lastModified)}catch(e){s=null}
    if(!s){bad++;continue}if(S.lm[s.id]){dup++;continue}
    s.updatedAt=Date.now();s._dirty=true;S.lm[s.id]=s;queueSave('lm',s.id,200+add*180);add++}
  S.lmMsg=[add?`${add} ${add>1?'sesiones importadas':'sesión importada'}`:'',dup?`${dup} ya estaba${dup>1?'n':''}`:'',bad?`${bad} archivo${bad>1?'s':''} sin golpes que leer`:''].filter(Boolean).join(' · ');
  toast(S.lmMsg||'Nada que importar');render();if(add&&typeof wxBackfill==='function')setTimeout(wxBackfill,1500)}
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='lmCsv'){const f=[...t.files];t.value='';if(f.length)lmImport(f);return}
  if(t.matches&&t.matches('select[data-lmmap]')){const raw=t.getAttribute('data-lmmap');S.prof.lmMap=Object.assign({},S.prof.lmMap||{},{[raw]:t.value});S.bagAt=Date.now();queueSave('settings','main',200);render()}});
function lmAct(a,d){const st=S.st;
  if(a==='lmN')st.lmN=d.v;else if(a==='lmC'){st.lmC=d.v;st.lmL=''}else if(a==='lmL')st.lmL=d.v;else if(a==='lmM')st.lmM=d.v;else if(a==='lmEq')st.lmEq=d.v;
  else if(a==='lmGo'){S.view='mas';S.mas='main';render();setTimeout(()=>{const el=document.getElementById('lmCard');if(el)el.scrollIntoView({block:'start'})},60);return}
  else if(a==='lmSee'){S.view='stats';st.tab='lm';render();window.scrollTo(0,0);return}
  else if(a==='lmMore')S.lmAll=!S.lmAll;
  else if(a==='lmDel'){const s=S.lm[d.id];if(!s)return;S.confirm={t:`¿Borrar la sesión del ${fdate(s.date)} (${s.shots.length} golpes)? No se puede deshacer.`,a:'lmDel2',id:d.id,ok:'Borrar'}}
  else if(a==='lmDel2'){remove('lm',d.id);toast('Sesión borrada')}
  else if(a==='lmDelAll'){S.confirm={t:`¿Borrar las ${lmList().length} sesiones de prácticas? No se puede deshacer.`,a:'lmDelAll2',ok:'Borrar todas'}}
  else if(a==='lmDelAll2'){lmList().forEach((s,i)=>setTimeout(()=>remove('lm',s.id),i*120));toast('Sesiones borradas')}
  else return;
  saveUi();render()}

/* ---------- Más: importar y revisar ---------- */
function lmCard(){const L=lmList(),n=L.reduce((a,s)=>a+s.shots.length,0),raws=[...new Set(L.flatMap(s=>s.shots.map(x=>x.c)))];
  raws.sort((a,b)=>lmOrd(lmCode(a))-lmOrd(lmCode(b))||a.localeCompare(b));
  const opts=raw=>{const cur=lmCode(raw),list=[...new Set([...S.bag,cur])];return list.map(c=>`<option value="${esc(c)}" ${c===cur?'selected':''}>${esc(clubLab(c))}</option>`).join('')};
  const shown=S.lmAll?L:L.slice(0,5);
  return `<section class="card" id="lmCard"><div class="shot-h"><h2>Prácticas con launch monitor</h2>${L.length?'<button class="btn sm" data-a="lmSee">Ver dispersión ›</button>':''}</div>
   <p class="lbl">Importa los CSV de FlightScope (en myflightscope.com, cada sesión → «Export table to CSV»). Puedes elegir muchos a la vez; los que ya estén no se repiten.</p>
   <div class="row"><label class="btn pri file">Importar CSV<input type="file" accept=".csv,text/csv" multiple id="lmCsv"></label></div>
   ${S.lmMsg?`<p class="note">${esc(S.lmMsg)}</p>`:''}
   ${L.length?`<p class="hint">${L.length} sesiones · ${n} golpes · del ${fdate(L[L.length-1].date)} al ${fdate(L[0].date)}.</p>
   <details class="lmd"><summary>Palos del CSV y de tu bolsa</summary><p class="hint">Cada palo del launch monitor se cuenta como el palo de tu bolsa que elijas. Cambiarlo no borra nada.</p>
    <div class="lmmap">${raws.map(r=>`<label class="fld"><span class="notr">${esc(r)}</span><select data-lmmap="${esc(r)}" aria-label="${esc(r)}">${opts(r)}</select></label>`).join('')}</div></details>
   <details class="lmd"><summary>Sesiones</summary><ul class="cl">${shown.map(s=>`<li class="lms"><span><b>${esc(fdate(s.date))}${s.time?' · '+esc(s.time):''}</b><small>${s.shots.length} golpes · ${esc([...new Set(s.shots.map(x=>clubLab(lmCode(x.c))))].join(', '))}${s.wx?' · '+esc(wxTxt(s.wx,true)):''}</small></span><button class="lnk" data-a="lmDel" data-id="${esc(s.id)}">Borrar</button></li>`).join('')}</ul>
    ${L.length>5?`<button class="lnk" data-a="lmMore">${S.lmAll?'Ver solo las últimas 5':'Ver las '+L.length}</button>`:''} <button class="lnk" data-a="lmDelAll">Borrar todas</button></details>`:''}</section>`}

/* ---------- Estadísticas › Prácticas ---------- */
const lmQ=(a,p)=>{if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y),i=(b.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return b[lo]+(b[hi]-b[lo])*(i-lo)};
function lmNice(lo,hi,n=5){const r=hi-lo||1,raw=r/n,p=Math.pow(10,Math.floor(Math.log10(raw))),f=[1,2,2.5,5,10].find(k=>k*p>=raw)||10,s=f*p;const a=[];for(let v=Math.floor(lo/s+1e-9)*s;v<=Math.ceil(hi/s-1e-9)*s+1e-9;v+=s)a.push(Math.round(v*100)/100);return a}
function lmScatter(P,m){const K=uK(),W=320,H=300,L=40,Rr=12,T=14,B=30;const val=p=>(m==='to'&&p.to!=null?p.to:p.ca);
  const ys=P.map(val),xs=P.map(p=>p.la||0);
  let y0=lmQ(ys,.02),y1=lmQ(ys,.98);const padY=Math.max(5,(y1-y0)*.15);y0-=padY;y1+=padY;
  let xm=Math.max(8,lmQ(xs.map(Math.abs),.95)*1.25);
  const tx=lmNice(-xm*K,xm*K,4).filter(v=>Math.abs(v)<=xm*K+1e-9),ty=lmNice(y0*K,y1*K,5);xm=Math.max(xm,Math.abs(tx[0])/K,Math.abs(tx[tx.length-1])/K);y0=Math.min(y0,ty[0]/K);y1=Math.max(y1,ty[ty.length-1]/K);
  const X=x=>L+(W-L-Rr)*(x+xm)/(2*xm),Y=y=>T+(H-T-B)*(y1-y)/(y1-y0),cx=v=>Math.max(-xm,Math.min(xm,v)),cy=v=>Math.max(y0,Math.min(y1,v));
  const grid=ty.map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${Y(v/K).toFixed(1)}" y2="${Y(v/K).toFixed(1)}" class="tg"/><text x="${L-5}" y="${(Y(v/K)+3).toFixed(1)}" class="ty">${v}</text>`).join('')
   +tx.map(v=>`<text x="${X(v/K).toFixed(1)}" y="${H-B+14}" class="dk">${v>0?v:v<0?-v:0}</text>`).join('');
  const E=P.length>=4?ellipse(P.map(p=>({x:p.la||0,y:val(p)}))):null;
  let ell='';if(E&&E.a>0){const pts=[];for(let i=0;i<=48;i++){const t=i/48*2*Math.PI,ex=E.a*Math.cos(t),ey=E.b*Math.sin(t),c=Math.cos(E.ang),s=Math.sin(E.ang);pts.push(`${X(E.mx+ex*c-ey*s).toFixed(1)},${Y(E.my+ex*s+ey*c).toFixed(1)}`)}
    ell=`<polygon points="${pts.join(' ')}" class="de"/><path d="M${(X(E.mx)-5).toFixed(1)} ${Y(E.my).toFixed(1)}h10M${X(E.mx).toFixed(1)} ${(Y(E.my)-5).toFixed(1)}v10" class="dm"/>`}
  const med=lmQ(ys,.5);
  const dots=P.slice().sort((a,b)=>b.si-a.si).map(p=>{const v=val(p),t=`${fdate(p.s.date)}${p.l?' · '+p.l:''}: carry ${Math.round(p.ca*K)} ${uL()}${p.to!=null?', total '+Math.round(p.to*K)+' '+uL():''}, ${Math.abs(p.la||0)<.5?'recta':Math.round(Math.abs(p.la)*K)+' '+uL()+' a la '+(p.la>0?'dcha.':'izq.')}${p.ty?' · '+p.ty:''}`;
    return `<circle cx="${X(cx(p.la||0)).toFixed(1)}" cy="${Y(cy(v)).toFixed(1)}" r="3.6" class="lmdot${p.si===0?' last':''}"><title>${esc(t)}</title></circle>`}).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="disp lmsc" role="img" aria-label="Dispersión"><rect x="0" y="0" width="${W}" height="${H}" rx="10" class="dbg"/><clipPath id="lmclip"><rect x="${L}" y="${T}" width="${W-L-Rr}" height="${H-T-B}"/></clipPath>${grid}
   <line x1="${X(0).toFixed(1)}" x2="${X(0).toFixed(1)}" y1="${T}" y2="${H-B}" class="dax"/>
   ${med!=null?`<line x1="${L}" x2="${W-Rr}" y1="${Y(med).toFixed(1)}" y2="${Y(med).toFixed(1)}" class="tmed"/>`:''}
   <g clip-path="url(#lmclip)">${ell}</g>${dots}
   <text x="${L+4}" y="${H-4}" class="dt" text-anchor="start">← Izq.</text><text x="${W-Rr-4}" y="${H-4}" class="dt" text-anchor="end">Dcha. →</text>
   <text x="10" y="${(T+H-B)/2}" class="dt" transform="rotate(-90 10 ${(T+H-B)/2})">${m==='to'?'Total':'Carry'} · ${UNITS==='yd'?'yardas':'metros'}</text></svg>`}
function lmTrend(sess,f,m){const K=uK(),pts=sess.slice().reverse().map(s=>{const a=s.shots.filter(f).map(x=>m==='to'&&x.to!=null?x.to:x.ca);return a.length>=3?{s,v:lmQ(a,.5),lo:lmQ(a,.25),hi:lmQ(a,.75),n:a.length}:null}).filter(Boolean);
  if(pts.length<2)return '';
  const W=320,H=150,L=40,R=12,T=12,B=26,lo=Math.min(...pts.map(p=>p.lo))*K,hi=Math.max(...pts.map(p=>p.hi))*K,ty=lmNice(lo-2,hi+2,4),y0=ty[0],y1=ty[ty.length-1];
  const X=i=>L+(W-L-R)*(pts.length===1?.5:i/(pts.length-1)),Y=v=>T+(H-T-B)*(y1-v)/((y1-y0)||1);
  const band=pts.map((p,i)=>`${X(i).toFixed(1)},${Y(p.hi*K).toFixed(1)}`).join(' ')+' '+pts.slice().reverse().map((p,j)=>`${X(pts.length-1-j).toFixed(1)},${Y(p.lo*K).toFixed(1)}`).join(' ');
  const line=pts.map((p,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(p.v*K).toFixed(1)}`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="tchart lmtr" role="img" aria-label="Evolución">
   ${ty.map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="tg"/><text x="${L-5}" y="${(Y(v)+3).toFixed(1)}" class="ty">${v}</text>`).join('')}
   <polygon points="${band}" class="lmband"/><path d="${line}" class="lmln"/>
   ${pts.map((p,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(p.v*K).toFixed(1)}" r="3" class="lmpt"><title>${esc(fdate(p.s.date))}: ${Math.round(p.v*K)} ${uL()} (${p.n} golpes; la mitad entre ${Math.round(p.lo*K)} y ${Math.round(p.hi*K)})</title></circle>`).join('')}
   <text x="${L}" y="${H-6}" class="dk" text-anchor="start">${esc(fdate(pts[0].s.date))}</text><text x="${W-R}" y="${H-6}" class="dk" text-anchor="end">${esc(fdate(pts[pts.length-1].s.date))}</text></svg>`}
/* Sesión con las distancias equalizadas a las condiciones de referencia (carry y total con el mismo factor; parciales, solo el aire) */
const _lmEqC={};
function lmEqSess(s){const R=wxRef(),B=wxBody(),key=[s.id,s.updatedAt,s.wx?s.wx.T:'',R.T,R.el,JSON.stringify(S.prof.wxDef||{}),B.use?B.gu:0].join('|');const c=_lmEqC[s.id];if(c&&c.k===key)return c.s;
  const out=Object.assign({},s,{shots:s.shots.map(x=>{const f=wxF(s.wx,lmCode(x.c),x.ca,!!x.l),o=Object.assign({},x,{ca:x.ca*f});if(x.to!=null)o.to=x.to*f;return o})});_lmEqC[s.id]={k:key,s:out};return out}
const lmHasWx=()=>Object.values(S.lm||{}).some(s=>s.wx);
const lmEqOn=()=>wxOn()&&lmHasWx()&&S.st.lmEq!=='real';
function lmTab(){const raw=lmList(),eq=lmEqOn(),all=eq?raw.map(lmEqSess):raw,st=S.st;
  if(!all.length)return `<section class="card"><h2>Prácticas</h2><p class="mut">Aún no has importado sesiones de launch monitor.</p><p class="hint">Descarga los CSV de FlightScope (cada sesión → «Export table to CSV») e impórtalos en Más. Aquí verás la dispersión de cada palo, tus distancias reales y cómo evolucionan.</p><div class="row"><button class="btn pri" data-a="lmGo">Importar en Más</button></div></section>`;
  const N=st.lmN||'10',ss=N==='all'?all:all.slice(0,+N),m=st.lmM==='to'?'to':'ca',K=uK(),U=uL();
  const shots=[];ss.forEach((s,si)=>s.shots.forEach(x=>shots.push(Object.assign({},x,{code:lmCode(x.c),s,si}))));
  const codes=[...new Set(shots.map(x=>x.code))].sort((a,b)=>lmOrd(a)-lmOrd(b)||a.localeCompare(b));
  const cl=codes.includes(st.lmC)?st.lmC:codes[0];const C=shots.filter(x=>x.code===cl);
  const labs=[...new Set(C.map(x=>x.l||''))].sort((a,b)=>(parseFloat(a)||0)-(parseFloat(b)||0));
  const top=()=>{const c={};C.forEach(x=>{const k=x.l||'';c[k]=(c[k]||0)+1});return labs.includes('')&&c['']>=5?'':labs.slice().sort((a,b)=>c[b]-c[a])[0]};
  const lab=labs.length<2?'*':st.lmL==='*'?'*':labs.includes(st.lmL)?st.lmL:top();
  const P=lab==='*'?C:C.filter(x=>(x.l||'')===lab);
  const fil=`<section class="card filt"><div class="seg">${seg('lmN',[['5','Últimas 5'],['10','10'],['20','20'],['all','Todas']],N)}</div>
   <div class="seg trs lmcl">${seg('lmC',codes.map(c=>[c,clubLab(c)]),cl)}</div>
   ${labs.length>1?`<div class="seg trs">${seg('lmL',[['*','Todos'],...labs.map(l=>[l,l||'Completo'])],lab)}</div>`:''}
   <div class="seg">${seg('lmM',[['ca','Carry'],['to','Total']],m)}</div>
   ${wxOn()&&lmHasWx()?`<div class="seg">${seg('lmEq',[['eq','Equalizadas'],['real','Reales']],eq?'eq':'real')}</div><p class="hint">${eq?`Distancias de un día a ${dec(wxRef().T,0)} °C y ${wxRef().el} m de altitud, para comparar sesiones con frío y con calor. Ajustes en Más → Clima y distancias.`:'Distancias tal cual las midió el launch monitor.'}</p>`:''}
   <p class="lbl">${ss.length} sesiones · del ${fdate(ss[ss.length-1].date)} al ${fdate(ss[0].date)} · ${shots.length} golpes</p></section>`;
  const v=P.map(p=>m==='to'&&p.to!=null?p.to:p.ca),la=P.map(p=>p.la||0),q=(a,p)=>lmQ(a,p);
  const kp=(l,b,s)=>`<div><small>${l}</small><b>${b}</b>${s?`<span>${s}</span>`:''}</div>`,r=x=>x==null?'–':Math.round(x*K);
  const mla=q(la,.5),dir=mla==null?'–':Math.abs(mla)<1?'recta':`${r(Math.abs(mla))} ${U} ${mla>0?'dcha.':'izq.'}`;
  const kpis=P.length?`<div class="kg k4">${kp(m==='to'?'Total':'Carry',r(q(v,.5))+' '+U,`la mitad entre ${r(q(v,.25))} y ${r(q(v,.75))}`)}${kp('Dirección media',dir,'')}${kp('Ancho',r(q(la,.9)-q(la,.1))+' '+U,'8 de cada 10 golpes')}${kp('Largo',r(q(v,.9)-q(v,.1))+' '+U,'8 de cada 10 golpes')}</div>`:'';
  const E=P.length>=4?ellipse(P.map(p=>({x:p.la||0,y:m==='to'&&p.to!=null?p.to:p.ca}))):null;
  const main=`<section class="card"><h2>Dispersión · ${esc(clubLab(cl))}${lab!=='*'&&lab?' · '+esc(lab):''}</h2><p class="lbl">${P.length} golpes. Arriba, más lejos; a los lados, cuánto se abre la bola respecto a la línea de tiro.</p>
   ${P.length?lmScatter(P,m):'<p class="mut">Sin golpes con este filtro.</p>'}
   <div class="dlg"><span><b class="lk lmk last"></b>Última sesión</span><span><b class="lk lmk"></b>Anteriores</span><span><b class="lk ln"></b>Mediana</span></div>
   ${kpis}<p class="hint">${E&&E.a>=1?`2 de cada 3 golpes caen en un óvalo de unos ${r(E.b*2)} × ${r(E.a*2)} ${U}. `:''}La raya es tu distancia mediana; la cruz, el centro de tus golpes. Ancho y largo: lo que ocupan 8 de cada 10 golpes, sin contar los dos más raros de cada diez.</p></section>`;
  /* Escalera de wedge: objetivo frente a lo que hace la bola */
  const tg=labs.filter(l=>/^\d+ m$/.test(l));
  const ladder=tg.length>=2?`<section class="card"><h2>Control de distancias · ${esc(clubLab(cl))}</h2><p class="lbl">Cada objetivo de la sesión frente al carry real</p><div class="scroll"><table class="st"><thead><tr><th>Objetivo</th><th>Golpes</th><th>Carry</th><th>Diferencia</th><th>8 de 10 entre</th></tr></thead><tbody>
   ${tg.map(l=>{const a=C.filter(x=>x.l===l).map(x=>x.ca),t=parseFloat(l),md=q(a,.5),df=md-t;return `<tr><td><b>${esc(l)}</b></td><td>${a.length}</td><td>${r(md)} ${U}</td><td class="${Math.abs(df)<=2?'pos':Math.abs(df)>=5?'neg':''}">${r(Math.abs(df))===0?'0':(df>0?'+':'−')+r(Math.abs(df))} ${U}</td><td>${r(q(a,.1))}–${r(q(a,.9))} ${U}</td></tr>`}).join('')}
   </tbody></table></div><p class="hint">Diferencia: carry mediano menos el objetivo. En verde, a 2 ${U} o menos; en rojo, a 5 ${U} o más.</p></section>`:'';
  /* Todos los palos */
  const rows=codes.map(c=>{const A=shots.filter(x=>x.code===c),F=A.filter(x=>!x.l),use=F.length>=3?F:A,cv=use.map(x=>x.ca),tv=use.filter(x=>x.to!=null).map(x=>x.to),lv=use.map(x=>x.la||0);
    return `<tr class="${c===cl?'sel':''}" data-a="lmC" data-v="${esc(c)}"><td><b>${esc(clubLab(c))}</b>${use!==A?'':A.some(x=>x.l)?' <small>*</small>':''}</td><td>${use.length}</td><td>${r(q(cv,.5))}</td><td>${tv.length?r(q(tv,.5)):'–'}</td><td>${use.length>=5?r(q(lv,.9)-q(lv,.1)):'–'}</td><td>${use.length>=5?r(q(cv,.9)-q(cv,.1)):'–'}</td></tr>`}).join('');
  const tab=`<section class="card"><h2>Tus distancias</h2><p class="lbl">Medianas en ${U} · toca un palo para ver su dispersión</p><div class="scroll"><table class="st lmt"><thead><tr><th>Palo</th><th>Golpes</th><th>Carry</th><th>Total</th><th>Ancho</th><th>Largo</th></tr></thead><tbody>${rows}</tbody></table></div>
   <p class="hint">Si un palo tiene golpes completos y parciales (los de wedge con objetivo de metros), aquí solo cuentan los completos. * = solo hay parciales. Ancho y largo: lo que ocupan 8 de cada 10 golpes.</p></section>`;
  const f=x=>lmCode(x.c)===cl&&(lab==='*'||(x.l||'')===lab),tr=lmTrend(ss,f,m);
  const trend=tr?`<section class="card"><h2>Evolución · ${esc(clubLab(cl))}${lab!=='*'&&lab?' · '+esc(lab):''}</h2><p class="lbl">${m==='to'?'Total':'Carry'} mediano por sesión; la banda, la mitad central de los golpes</p>${tr}</section>`:'';
  return fil+main+ladder+trend+tab}
