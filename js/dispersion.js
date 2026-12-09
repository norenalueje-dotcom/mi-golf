/* ---------- Dispersión: dónde queda la bola respecto a donde apuntabas ----------
   Cada golpe se pasa a dos números en la línea de tiro: lateral (+ derecha) y largo (+ largo, − corto), en metros, respecto al objetivo.
   Objetivo por defecto: la bandera. Se puede cambiar en la ficha del golpe (s.aim): C = centro del green, L / R = unos 5 m a la izq. / dcha. de la bandera.
   Exacto: con la ubicación GPS de donde pegaste y de donde quedó (el golpe siguiente o «bola en green») y la bandera situada en el green.
   Aproximado: con la distancia que quedaba (primer putt o metros a bandera del golpe siguiente) y la dirección apuntada (rosa del fallo o «en el green, dónde quedó»). */
const AIM_L=[['P','⚑ Bandera'],['C','Centro green'],['L','Izq. bandera'],['R','Dcha. bandera']];
const AIM_SIDE=5;
const DIRV={N:[0,1],NE:[.7071,.7071],E:[1,0],SE:[.7071,-.7071],S:[0,-1],SW:[-.7071,-.7071],W:[-1,0],NW:[-.7071,.7071],C:[0,0]};
function gDimsR(r,n){const G=typeof guideOf==='function'?guideOf(r):null,v=G&&G.g&&G.g[n];if(v)return{d:v[0],w:v[1]};const g=greenPts(r,n);return g&&g.dm?{d:g.dm[0],w:g.dm[1]}:null}
/* Dónde está el objetivo respecto a la bandera, en la línea de tiro [lateral, largo]. ex = posiciones exactas si las hay. */
function aimOff(r,n,s,ex){const a=s.aim||'P';if(a==='L')return[-AIM_SIDE,0];if(a==='R')return[AIM_SIDE,0];if(a!=='C')return[0,0];
  const g=greenPts(r,n);if(ex&&g&&g.c)return ex.rel(g.c);
  const pin=(r.holes[n]||{}).pin,dm=gDimsR(r,n);if(!pin||pin.d==null||!dm)return[0,0];
  let lat=0;if(pin.s==='I'||pin.s==='D'){const off=Math.max(0,dm.w/2-(pin.l!=null?pin.l:dm.w/4));lat=pin.s==='I'?off:-off}
  return[lat,dm.d/2-Math.min(pin.d,dm.d)]}
function dispShots(rs){const out=[];
  for(const r of rs)for(const n of r.list){const h=r.holes[n];if(!h||!holePlayed(h))continue;const info=r.info[n-1]||{par:4},sh=h.shots;
    sh.forEach((s,i)=>{if(i===0&&info.par>=4)return;if(s.pen)return;
      const last=i===sh.length-1,nx=sh[i+1];if(!last&&!nx)return;
      const F=s.at?pinLL(r,n,s.at):null;
      let d0=s.b!=null?+s.b:(F?hav(s.at,F):null);if(d0==null)return;
      let end=null;if(s.holed)end='holed';else if(!last)end=nx.at||null;else if(h.gAt)end=h.gAt;
      let rel=null,exact=false,ex=null;
      if(F&&end&&(s.acc==null||s.acc<=20)){const E=end==='holed'?F:end,A=s.at,v=toXY(A,F),L=Math.hypot(v[0],v[1]);
        if(L>=5){const u=[v[0]/L,v[1]/L],rt=[u[1],-u[0]];ex={rel:P=>{const w=toXY(F,P);return[w[0]*rt[0]+w[1]*rt[1],w[0]*u[0]+w[1]*u[1]]}};rel=ex.rel(E);exact=true}}
      if(!rel){let dist=null,dir=null;
        if(s.holed){dist=0;dir='C'}
        else if(last){const p=h.putts[0];if(typeof p==='number'){dist=p;dir=s.miss==='O'?s.gdir||null:s.miss&&s.miss!=='F'?s.miss:null}}
        else if(nx.b!=null){dist=+nx.b;dir=s.miss==='O'?s.gdir||null:s.miss&&s.miss!=='F'?s.miss:null}
        if(dist==null||!dir||!DIRV[dir])return;rel=[DIRV[dir][0]*dist,DIRV[dir][1]*dist]}
      const ao=aimOff(r,n,s,exact?ex:null),x=rel[0]-ao[0],y=rel[1]-ao[1];
      const lie=s.holed?'holed':last?(h.putts.length?'green':'green'):lieAt(sh,i+1);
      out.push({r,n,i,s,d0,x,y,exact,lie,aim:s.aim||'P',club:s.club||''})})}
  return out}
const DISP_B=[['all','Todos'],['0','< 100 m'],['1','100–150 m'],['2','150–200 m'],['3','200+ m']];
const LIE_COL={green:'#2e7d4f',holed:'#2e7d4f',fringe:'#7fb069',fairway:'#7fb069',rough:'#a3893d',sand:'#d9b65d',recovery:'#8a6d5a',pen:'#b0413e'};
function ellipse(P){const n=P.length;if(n<3)return null;const mx=P.reduce((a,p)=>a+p.x,0)/n,my=P.reduce((a,p)=>a+p.y,0)/n;
  let sxx=0,syy=0,sxy=0;P.forEach(p=>{sxx+=(p.x-mx)**2;syy+=(p.y-my)**2;sxy+=(p.x-mx)*(p.y-my)});sxx/=n-1;syy/=n-1;sxy/=n-1;
  const tr=sxx+syy,det=sxx*syy-sxy*sxy,disc=Math.sqrt(Math.max(0,tr*tr/4-det)),l1=tr/2+disc,l2=Math.max(0,tr/2-disc),k=1.48;
  return{mx,my,a:k*Math.sqrt(l1),b:k*Math.sqrt(l2),ang:.5*Math.atan2(2*sxy,sxx-syy)}}
function dispCard(rs,mode){const st=S.st,all=dispShots(rs),isA=mode==='app';
  let P=all.filter(p=>isA?p.d0>30:p.d0<=30);const clubs=[...new Set(P.map(p=>p.club).filter(Boolean))].sort((a,b)=>{const o=k=>{const i=S.bag.indexOf(k);return i<0?99:i};return o(a)-o(b)});
  const bk=isA?(st.dpB||'all'):'all',cl=st.dpC&&clubs.includes(st.dpC)?st.dpC:'';
  if(isA&&bk!=='all')P=P.filter(p=>bucket(BUCK_S,p.d0)===+bk);if(cl)P=P.filter(p=>p.club===cl);
  const nEx=P.filter(p=>p.exact).length;
  const ctl=`${isA?`<div class="seg trs">${seg('dpB',DISP_B,bk)}</div>`:''}${clubs.length>1?`<select data-c="st.dpC" aria-label="Palo"><option value="">Todos los palos</option>${clubs.map(c=>`<option value="${esc(c)}" ${c===cl?'selected':''}>${esc(clubLab(c))}</option>`).join('')}</select>`:''}`;
  const title=isA?'Dónde quedan tus approach':'Dónde quedan tus golpes cortos';
  if(P.length<2)return `<section class="card"><h2>${title}</h2>${ctl}<p class="hint">Aún hay pocos golpes con este filtro (${P.length}). Salen de la ubicación GPS de cada golpe o, si no la hay, de los metros que quedaban y de la dirección del fallo que apuntas.</p></section>`;
  /* escala: radio redondo que cubra 9 de cada 10 golpes */
  const K=uK(),ds=P.map(p=>Math.hypot(p.x,p.y)).sort((a,b)=>a-b),q=ds[Math.min(ds.length-1,Math.floor(ds.length*.9))]*K;
  const R=[5,10,15,20,25,30,40,50,60,80,100].find(v=>v>=q*1.1)||Math.ceil(q*1.1/20)*20;
  const W=300,C=W/2,pad=24,sc=(C-pad)/R,X=x=>C+x*K*sc,Y=y=>C-y*K*sc,RM=R/K,cl_=v=>Math.max(-RM,Math.min(RM,v));
  const rings=[R/2,R].map((v,i)=>`<circle cx="${C}" cy="${C}" r="${(v*sc).toFixed(1)}" class="dr${i?' o':''}"/>`).join('');
  const heat=P.map(p=>`<circle cx="${X(cl_(p.x)).toFixed(1)}" cy="${Y(cl_(p.y)).toFixed(1)}" r="${(R*sc*.14).toFixed(1)}" fill="url(#dheat)"/>`).join('');
  const dots=P.map(p=>{const out=Math.abs(p.x)>RM||Math.abs(p.y)>RM,col=LIE_COL[p.lie]||'#777';
    const t=`${fdate(p.r.date)} · hoyo ${p.n}${p.club?' · '+clubLab(p.club):''} desde ${Math.round(p.d0)} m: ${Math.abs(p.y)<.5?'a la altura':Math.round(Math.abs(p.y))+' m '+(p.y>0?'largo':'corto')}, ${Math.abs(p.x)<.5?'en línea':Math.round(Math.abs(p.x))+' m a la '+(p.x>0?'dcha.':'izq.')}${p.aim!=='P'?' (objetivo: '+AIM_L.find(a=>a[0]===p.aim)[1]+')':''}${p.exact?'':' · aproximado'}`;
    return `<circle cx="${X(cl_(p.x)).toFixed(1)}" cy="${Y(cl_(p.y)).toFixed(1)}" r="${p.exact?4.2:3.8}" class="dd${p.exact?'':' ap'}${out?' out':''}" style="${p.exact?'fill':'stroke'}:${col}" data-a="stRound" data-v="${esc(p.r.id)}"><title>${esc(t)}</title></circle>`}).join('');
  const E=ellipse(P);
  const ell=E?`<ellipse cx="${X(E.mx).toFixed(1)}" cy="${Y(E.my).toFixed(1)}" rx="${(E.a*K*sc).toFixed(1)}" ry="${(E.b*K*sc).toFixed(1)}" transform="rotate(${(-E.ang*180/Math.PI).toFixed(1)} ${X(E.mx).toFixed(1)} ${Y(E.my).toFixed(1)})" class="de"/><path d="M${(X(E.mx)-5).toFixed(1)} ${Y(E.my).toFixed(1)}h10M${X(E.mx).toFixed(1)} ${(Y(E.my)-5).toFixed(1)}v10" class="dm"/>`:'';
  const svg=`<svg viewBox="0 0 ${W} ${W}" class="disp" role="img" aria-label="${title}"><defs><radialGradient id="dheat"><stop offset="0" stop-color="#e4572e" stop-opacity=".26"/><stop offset="1" stop-color="#e4572e" stop-opacity="0"/></radialGradient></defs>
    <rect x="0" y="0" width="${W}" height="${W}" rx="10" class="dbg"/>${rings}<line x1="${C}" x2="${C}" y1="${pad/2}" y2="${W-pad/2}" class="dax"/><line y1="${C}" y2="${C}" x1="${pad/2}" x2="${W-pad/2}" class="dax"/>
    <text x="${C}" y="14" class="dt">${UNITS==='yd'?'Largo · yardas':'Largo · metros'}</text><text x="${C}" y="${W-6}" class="dt">Corto</text><text x="12" y="${C}" class="dt" transform="rotate(-90 12 ${C})">Izq.</text><text x="${W-12}" y="${C}" class="dt" transform="rotate(90 ${W-12} ${C})">Dcha.</text>
    ${(()=>{const st=R<=20?5:R<=50?10:R<=80?20:25;let t='';for(let v=st;v<=R+.01;v+=st){[1,-1].forEach(sg=>{const px=C+sg*v*sc,py=C-sg*v*sc;
      t+=`<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${C-3}" y2="${C+3}" class="dax"/><text x="${px.toFixed(1)}" y="${C+12}" class="dk">${v}</text>`
       +`<line y1="${py.toFixed(1)}" y2="${py.toFixed(1)}" x1="${C-3}" x2="${C+3}" class="dax"/><text x="${C+5}" y="${(py+3).toFixed(1)}" class="dk s">${v}</text>`})}return t})()}
    ${heat}${ell}<g class="flag"><line x1="${C}" x2="${C}" y1="${C}" y2="${C-14}"/><path d="M${C} ${C-14}l9 3.5-9 3.5z"/></g>${dots}</svg>`;
  /* resumen */
  const n=P.length,right=P.filter(p=>p.x>1).length,left=P.filter(p=>p.x<-1).length,lng=P.filter(p=>p.y>1).length,sht=P.filter(p=>p.y<-1).length;
  const mx=P.reduce((a,p)=>a+p.x,0)/n,my=P.reduce((a,p)=>a+p.y,0)/n,md=ds[Math.floor(ds.length/2)];
  const side=Math.abs(mx)<1?'en línea':`${dec(Math.abs(mx),0)} m a la ${mx>0?'derecha':'izquierda'}`,depth=Math.abs(my)<1?'a la altura del objetivo':`${dec(Math.abs(my),0)} m ${my>0?'larga':'corta'}`;
  const onG=P.filter(p=>p.lie==='green'||p.lie==='holed').length;
  const kp=(lab,v,sub)=>`<div><small>${lab}</small><b>${v}</b>${sub?`<span>${sub}</span>`:''}</div>`;
  const kpis=`<div class="kg k4">${kp('A bandera',dec(md,0)+' m','mitad de los golpes más cerca')}${kp('Fallo medio',`${depth}`,side)}${kp('Izq. / dcha.',`${Math.round(left/n*100)} / ${Math.round(right/n*100)} %`,'')}${kp('Corto / largo',`${Math.round(sht/n*100)} / ${Math.round(lng/n*100)} %`,'')}</div>`;
  const ellTxt=E&&E.a>=1?`2 de cada 3 golpes caen en un óvalo de unos ${dec(E.a*2,0)} × ${dec(E.b*2,0)} m.`:'';
  return `<section class="card"><h2>${title}</h2>${ctl}${svg}
   <div class="dlg"><span><b class="lk lkg"></b>GPS (exacto)</span><span><b class="lk apx"></b>Aproximado</span>${[['green','Green'],['fairway','Calle/antegreen'],['rough','Rough'],['sand','Bunker']].map(([k,l])=>`<span><b class="lk" style="background:${LIE_COL[k]}"></b>${l}</span>`).join('')}</div>
   ${kpis}
   <p class="hint">${n} golpes (${nEx} con GPS). ${isA?'Green en '+Math.round(onG/n*100)+' %. ':''}${ellTxt} El centro es tu objetivo (la bandera, salvo que en la ficha del golpe elijas otro); la cruz, el centro de tus golpes; la mancha roja, donde más se juntan. Los aproximados salen de los metros que quedaban y la dirección que apuntaste. Toca un punto para abrir la vuelta.</p></section>`}

/* ---------- Salidas de par 4 y 5: a qué lado y a qué distancia ----------
   No hay dibujo de las calles, así que el lado sale de lo que apuntas (calle / izq. / dcha.) y la distancia del GPS
   (exacta) o, si no, de la longitud del hoyo menos lo que quedaba a bandera en el golpe siguiente (aproximada). */
const TSIDE={O:0,F:0,N:0,S:0,W:-1,NW:-1,SW:-1,E:1,NE:1,SE:1};
function teeShots(rs){const out=[];
  for(const r of rs)for(const n of r.list){const h=r.holes[n];if(!h||!holePlayed(h))continue;const info=r.info[n-1]||{par:4};if(info.par<4)continue;
    const s=h.shots[0];if(!s||!s.miss||TSIDE[s.miss]==null)continue;const nx=h.shots[1];
    let L=shotLen(h,0),exact=L!=null;if(L==null&&nx&&nx.b!=null&&info.m&&!s.pen)L=info.m-nx.b;if(L!=null&&(L<40||L>330))L=null;
    out.push({r,n,s,side:TSIDE[s.miss],L,exact,club:s.club||'',pen:!!s.pen,sand:!!s.bunker})}
  return out}
function teeDispCard(rs){const st=S.st,all=teeShots(rs);const clubs=[...new Set(all.map(p=>p.club).filter(Boolean))].sort((a,b)=>{const o=k=>{const i=S.bag.indexOf(k);return i<0?99:i};return o(a)-o(b)});
  const cl=st.dpT&&clubs.includes(st.dpT)?st.dpT:'',P=cl?all.filter(p=>p.club===cl):all;
  const ctl=clubs.length>1?`<select data-c="st.dpT" aria-label="Palo"><option value="">Todos los palos</option>${clubs.map(c=>`<option value="${esc(c)}" ${c===cl?'selected':''}>${esc(clubLab(c))}</option>`).join('')}</select>`:'';
  if(P.length<2)return `<section class="card"><h2>Dónde quedan tus salidas</h2>${ctl}<p class="hint">Aún hay pocas salidas de par 4 y 5 con el lado apuntado (${P.length}).</p></section>`;
  const K=uK(),withL=P.filter(p=>p.L!=null),Ls=withL.map(p=>p.L*K);
  let lo=Ls.length?Math.min(...Ls):150,hi=Ls.length?Math.max(...Ls):220;const st_=20;lo=Math.floor((lo-10)/st_)*st_;hi=Math.ceil((hi+10)/st_)*st_;if(hi-lo<60){hi=lo+60}
  const W=300,H=260,T=26,B=H-22,L0=34,lane=(W-L0-8)/3,cx=k=>L0+lane*(k+1)+lane/2,Y=v=>T+(B-T)*(hi-v)/(hi-lo);
  let seed=1;const jit=()=>{seed=(seed*9301+49297)%233280;return (seed/233280-.5)*lane*.62};
  const ticks=[];for(let v=lo;v<=hi;v+=st_)ticks.push(v);
  const grid=ticks.map(v=>`<line x1="${L0}" x2="${W-8}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="tg"/><text x="${L0-4}" y="${(Y(v)+3).toFixed(1)}" class="ty">${v}</text>`).join('');
  const lanes=`<rect x="${L0+lane}" y="${T-6}" width="${lane}" height="${B-T+12}" class="lnf"/>`+[['Izq.',0],['Calle',1],['Dcha.',2]].map(([l,k])=>`<text x="${(L0+lane*k+lane/2).toFixed(1)}" y="${T-12}" class="dt">${l}</text>`).join('');
  const noL=P.filter(p=>p.L==null);
  const dots=withL.map(p=>{const x=cx(p.side)+jit(),col=p.pen?'#b0413e':p.sand?LIE_COL.sand:p.side===0?LIE_COL.fairway:LIE_COL.rough;
    const t=`${fdate(p.r.date)} · hoyo ${p.n}${p.club?' · '+clubLab(p.club):''}: ${Math.round(p.L)} m${p.exact?'':' (aprox.)'}, ${p.side===0?'calle':p.side<0?'izquierda':'derecha'}${p.pen?' · penalidad':''}`;
    return `<circle cx="${x.toFixed(1)}" cy="${Y(p.L*K).toFixed(1)}" r="${p.exact?4.2:3.8}" class="dd${p.exact?'':' ap'}" style="${p.exact?'fill':'stroke'}:${col}" data-a="stRound" data-v="${esc(p.r.id)}"><title>${esc(t)}</title></circle>`}).join('');
  const med=(a)=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null};
  const meds=[-1,0,1].map(k=>{const a=withL.filter(p=>p.side===k).map(p=>p.L*K),m=med(a);return m==null?'':`<line x1="${(cx(k)-lane*.36).toFixed(1)}" x2="${(cx(k)+lane*.36).toFixed(1)}" y1="${Y(m).toFixed(1)}" y2="${Y(m).toFixed(1)}" class="tmed"/>`}).join('');
  const svg=`<svg viewBox="0 0 ${W} ${H}" class="disp tdisp" role="img" aria-label="Dónde quedan tus salidas"><rect x="0" y="0" width="${W}" height="${H}" rx="10" class="dbg"/>${lanes}${grid}<text x="6" y="${(T+B)/2}" class="dt" transform="rotate(-90 10 ${(T+B)/2})">${UNITS==='yd'?'yardas':'metros'}</text>${meds}${dots}</svg>`;
  const n=P.length,cnt=k=>P.filter(p=>p.side===k).length,pc=k=>Math.round(cnt(k)/n*100);
  const kp=(lab,v,sub)=>`<div><small>${lab}</small><b>${v}</b>${sub?`<span>${sub}</span>`:''}</div>`;
  const mAll=med(Ls),mEx=med(withL.filter(p=>p.exact).map(p=>p.L));
  return `<section class="card"><h2>Dónde quedan tus salidas</h2>${ctl}${svg}
   <div class="dlg"><span><b class="lk lkg"></b>GPS (exacto)</span><span><b class="lk apx"></b>Aproximado</span><span><b class="lk" style="background:${LIE_COL.fairway}"></b>Calle</span><span><b class="lk" style="background:${LIE_COL.rough}"></b>Fuera</span><span><b class="lk" style="background:${LIE_COL.sand}"></b>Bunker</span><span><b class="lk" style="background:#b0413e"></b>Penalidad</span><span><b class="lk ln"></b>Mediana</span></div>
   <div class="kg k4">${kp('Calle',pc(0)+' %',cnt(0)+' de '+n)}${kp('Izq. / dcha.',pc(-1)+' / '+pc(1)+' %',cnt(-1)+' / '+cnt(1))}${kp('Distancia',mAll!=null?Math.round(mAll)+' '+uL():'–',mEx!=null?'con GPS: '+Math.round(mEx*K)+' '+uL():'mitad más largas')}${kp('Penalidades',P.filter(p=>p.pen).length,'en '+n+' salidas')}</div>
   <p class="hint">Salidas de par 4 y 5. El lado sale de lo que apuntas en la rosa (calle, izquierda, derecha); como la app no tiene dibujadas las calles, no mide los metros de lado. La distancia es la del GPS o, si no, la longitud del hoyo menos lo que quedaba a bandera (aproximada; en hoyos con dogleg sale algo corta). ${noL.length?noL.length+' salidas sin distancia no salen en el dibujo. ':''}La raya de cada carril es la mediana. Toca un punto para abrir la vuelta.</p></section>`}
