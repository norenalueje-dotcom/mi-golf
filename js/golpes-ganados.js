// Mi golf · Cálculo de golpes ganados y estadísticas
'use strict';
/* ---------- golpes ganados (strokes gained) ----------
   Línea base: PGA TOUR 2003-2010, Broadie (2012) "Assessing Golfer Performance on the PGA TOUR", tabla B.1 (yardas).
   Putts: medias del PGA TOUR por distancia en pies (Broadie, Every Shot Counts). */
const SG_Y=[0,10,20,30,40,50,60,70,80,90,100,120,140,160,180,200,220,240,260,280,300,320,340,360,380,400,420,440,460,480,500,520,540,560,580,600];
const SG_T={
 fairway:[2.0,2.18,2.40,2.52,2.60,2.66,2.70,2.72,2.75,2.77,2.80,2.85,2.91,2.98,3.08,3.19,3.32,3.45,3.58,3.69,3.78,3.84,3.88,3.95,4.03,4.11,4.19,4.27,4.34,4.42,4.50,4.58,4.66,4.74,4.82,4.89],
 rough:[2.1,2.34,2.59,2.70,2.78,2.87,2.91,2.93,2.96,2.99,3.02,3.08,3.15,3.23,3.31,3.42,3.53,3.64,3.74,3.83,3.90,3.95,4.02,4.11,4.21,4.30,4.40,4.49,4.58,4.68,4.77,4.87,4.96,5.06,5.15,5.25],
 sand:[2.3,2.43,2.53,2.66,2.82,2.92,3.15,3.21,3.24,3.24,3.23,3.21,3.22,3.28,3.40,3.55,3.70,3.84,3.93,4.00,4.04,4.12,4.26,4.41,4.55,4.69,4.83,4.97,5.11,5.25,5.40,5.54,5.68,5.82,5.96,6.10],
 recovery:[3.3,3.45,3.51,3.57,3.71,3.79,3.83,3.84,3.84,3.82,3.80,3.78,3.80,3.81,3.82,3.87,3.92,3.97,4.03,4.10,4.20,4.31,4.44,4.56,4.66,4.75,4.84,4.94,5.03,5.13,5.22,5.32,5.41,5.51,5.60,5.70],
 tee:[null,null,null,null,null,null,null,null,null,null,2.92,2.99,2.97,2.99,3.05,3.12,3.17,3.25,3.45,3.65,3.71,3.79,3.86,3.92,3.96,3.99,4.02,4.08,4.17,4.28,4.41,4.54,4.65,4.74,4.79,4.82]};
const SG_GF=[0,1,2,3,4,5,6,7,8,9,10,15,20,25,30,40,50,60,90];
const SG_GE=[1.0,1.001,1.009,1.04,1.13,1.23,1.34,1.42,1.50,1.56,1.61,1.78,1.87,1.93,1.98,2.06,2.14,2.21,2.40];
function interp(xs,ys,x){if(x<=xs[0])return ys[0];for(let i=1;i<xs.length;i++)if(x<=xs[i]){const t=(x-xs[i-1])/(xs[i]-xs[i-1]);return ys[i-1]+t*(ys[i]-ys[i-1])}const n=xs.length;return ys[n-1]+(x-xs[n-1])*(ys[n-1]-ys[n-2])/(xs[n-1]-xs[n-2])}
function expStrokes(lie,m,k=1){if(m==null||!Number.isFinite(m)||m<0)return null;
  if(lie==='green')return interp(SG_GF,SG_GE,m*3.28084);
  const y=m/0.9144/k;if(lie==='tee'&&y>=100)return interp(SG_Y.slice(10),SG_T.tee.slice(10),y);
  const t=SG_T[lie==='tee'?'fairway':lie]||SG_T.fairway;return interp(SG_Y,t,y)}
const LIES=[['tee','Salida'],['fairway','Calle'],['fringe','Antegreen'],['rough','Rough'],['sand','Bunker'],['recovery','Recup.'],['green','Green']];
const LIE_L={tee:'Salida',fairway:'Calle',fringe:'Antegreen',rough:'Rough',sand:'Bunker',recovery:'Recuperación',green:'Green'};
const ATG_M=30;
/* Un putt desde fuera del green se juega desde el antegreen salvo que digas otra cosa */
function lieAt(sh,i){if(i===0)return 'tee';const s=sh[i];if(s.lie)return s.lie;if(s.kind==='putt')return 'fringe';const p=sh[i-1];if(p.pen&&p.penT==='ob')return lieAt(sh,i-1);return autoLie(p)}
function autoLie(prev){if(!prev)return 'fairway';if(prev.bunker)return 'sand';if(prev.miss==='O'||prev.miss==='F')return 'fairway';if(prev.miss||prev.pen)return 'rough';return 'fairway'}
const shotDist=(s,pin)=>s.b!=null?s.b:s.bs!=null?s.bs:(s.e!=null&&pin&&pin.d!=null?s.e+pin.d:(s.es!=null&&pin&&pin.d!=null?s.es+pin.d:null));
/* Devuelve la secuencia de golpes del hoyo con su golpes ganados y categoría. */
function holeSG(h,info,ctx){ctx=ctx||{k:1};const kk=ctx.k||1;const par=info.par||4,sh=h.shots.filter(hasData),seq=[];
  sh.forEach((s,i)=>{const lie=lieAt(sh,i);let d=i===0?(s.b!=null?s.b:info.m):shotDist(s,h.pin);if(d==null&&i>0&&sh[i-1].pen&&sh[i-1].penT==='ob')d=seq[i-1].d;seq.push({s,i,lie,d,pen:s.pen?1:0,putt:false})});
  h.putts.forEach((p,j)=>seq.push({lie:'green',d:p==='TI'?0.3:p,ti:p==='TI',putt:true,j,pen:0}));
  seq.forEach((x,k)=>{const nx=seq[k+1];x.next=nx||null;
    x.cat=x.putt?'putt':(x.lie==='tee'&&par>=4)?'drive':(x.d!=null&&x.d<=ATG_M)?'atg':'app';
    const st=expStrokes(x.lie,x.d,kk),en=nx?expStrokes(nx.lie,nx.d,kk):0;
    x.sg=st==null||en==null?null:st-en-1-x.pen;x.endD=nx?nx.d:0;x.endLie=nx?nx.lie:'holed'});
  /* Golpes sin distancia apuntada: se cuentan juntos con los de alrededor (desde el último sitio conocido hasta el siguiente)
     y el resultado se reparte a partes iguales, para que no se pierda ningún golpe en las áreas. */
  for(let a=0;a<seq.length;a++){if(seq[a].sg!=null)continue;let b=a;while(b+1<seq.length&&seq[b+1].sg==null)b++;
    const st=expStrokes(seq[a].lie,seq[a].d,kk),nb=seq[b+1],en=nb?expStrokes(nb.lie,nb.d,kk):0;
    if(st!=null&&en!=null){let pen=0;for(let i=a;i<=b;i++)pen+=seq[i].pen;const v=(st-en-(b-a+1)-pen)/(b-a+1);for(let i=a;i<=b;i++){seq[i].sg=v;seq[i].est=true}}a=b}
  const s=score(h),e0=expStrokes('tee',sh[0]&&sh[0].b!=null&&par===3?sh[0].b:info.m,kk);let total=e0==null||s==null?null:e0-s;
  if(seq.length&&seq.every(x=>x.sg!=null)){const sum=seq.reduce((a,x)=>a+x.sg,0);
    /* Si el resultado del hoyo tiene más golpes que los apuntados (una penalidad o un golpe sin apuntar), esos golpes no se pierden:
       se cargan a la salida si se fue fuera de calle o, si no, al último golpe antes del green. Así las áreas suman lo mismo que el resultado. */
    if(total!=null&&Math.abs(total-sum)>=.5){const t0=seq[0],off=!t0.putt&&par>=4&&t0.s&&t0.s.miss&&!/^(O|F)$/.test(t0.s.miss);
      let k=off?0:-1;if(k<0)for(let i=seq.length-1;i>=0;i--)if(!seq[i].putt){k=i;break}if(k<0)k=0;seq[k].sg+=total-sum;seq[k].est=true;seq[k].fix=Math.round(sum-total)}
    else total=sum}
  /* Golpes que no cuentan para estadísticas: suman al resultado, pero se quitan de golpes ganados (del total y de su área) */
  seq.forEach(x=>{if(x.s&&x.s.ns){if(x.sg!=null&&total!=null)total-=x.sg;x.sg=null;x.ns=true}});
  if(ctx.ref){let adj=0;seq.forEach(x=>{if(x.sg!=null){const v=ctx.ref(x);x.sg-=v;adj+=v}});if(total!=null)total-=adj}
  return{seq,total}}
/* Referencias: Tour PGA (tabla publicada), pro femenina (misma tabla con distancias × 0,86, relación de distancia de drive LPGA/PGA 2025)
   y tu media (lo que ganas de media contra la pro femenina en cada tipo de golpe y tramo de distancia, con todas tus vueltas). */
const K_FEM=0.86;
const BASES=[['me','Tu tabla'],['fem','LPGA aprox.'],['tour','PGA']];
const BASE_L={me:'contra tu tabla (hándicap + tus vueltas)',fem:'contra una pro LPGA (aprox.)',tour:'contra el Tour PGA'};
const refKey=x=>x.cat+'|'+(x.d==null?'n':x.cat==='app'?bucket(BUCK_S,x.d):x.cat==='atg'?bucket(BUCK_G,x.d):x.cat==='putt'?bucket(BUCK_P,x.d):0);
/* «Tu tabla»: lo que deberías ganar o perder contra la pro femenina en cada golpe, mezclando tu hándicap y tus vueltas.
   1) Jugar a tu hándicap en un campo = Valor de campo + hándicap × Slope / 113 golpes (la definición del sistema de hándicap).
      La diferencia con lo que haría la pro en esos mismos hoyos es lo que una jugadora de tu hándicap pierde por vuelta.
   2) Esa pérdida se reparte por áreas de forma aproximada (no hay tablas públicas por hándicap; Broadie mide que unos dos
      tercios de la diferencia entre amateurs y profesionales está en golpes largos y que el putt es la parte menor):
      salida 28 %, approach 40 %, juego corto 17 %, putt 15 %. Dividido entre los golpes de cada área por vuelta → pérdida por golpe.
   3) Tu nivel en cada área = mezcla de lo que haces (tus vueltas) y lo que dice tu hándicap, con el hándicap pesando como 10 vueltas.
   4) Dentro de cada área, las diferencias por distancia (p. ej. approach de 150–200 frente a < 100) salen de tus golpes,
      encogidas hacia 0 cuando hay pocos (peso de 20 golpes). */
/* La vara profesional de la que parte tu tabla depende de cómo te valoras: damas → LPGA (aprox.), caballeros → PGA. */
const kMe=()=>S.prof&&S.prof.sex==='M'?1:K_FEM,proMe=()=>S.prof&&S.prof.sex==='M'?'PGA':'LPGA';
const DEV_K=20,HCP_SHARE={drive:.28,app:.40,atg:.17,putt:.15},HCP_W=10,SPR_DEF={drive:14,app:20,atg:8,putt:32};
function curHi(rs){const h=Number(S.prof&&S.prof.hi);if(Number.isFinite(h))return h;const r=(rs||[]).find(x=>Number.isFinite(Number(x.hi)));return r?Number(r.hi):null}
/* Lo que pierde contra la pro una jugadora de tu hándicap en esa vuelta concreta (por 18 hoyos): valor de campo + hándicap × slope/113 − lo que haría la pro. */
function roundExtra(r,hi){if(hi==null)return null;const vc=Number(r.vc),vs=Number(r.vs);if(!(vc>0&&vs>0))return null;let h=0,ef=0;
  for(const n of r.list){const H=r.holes[n];if(!holePlayed(H))continue;const e=expStrokes('tee',(r.info[n-1]||{}).m,kMe());if(e==null)return null;h++;ef+=e}
  return h?{x:(vc+hi*vs/113)*h/18-ef,h,per18:((vc+hi*vs/113)*h/18-ef)/h*18}:null}
/* opt.hi: calcular con otro hándicap (un objetivo); opt.pure: solo lo que toca por ese hándicap, sin mezclar con tus vueltas */
function buildRef(rs0,opt){opt=opt||{};const rs=rs0||refRounds(),sum={},cnt={},cs={},cc={};let rounds=0,H=0,ext=0,extH=0;const hi=opt.hi!==undefined?opt.hi:curHi(rs);
  for(const r of rs){let any=false,rh=0,ef=0,efOk=true;for(const n of r.list){const h=r.holes[n];if(!holePlayed(h))continue;any=true;rh++;const info=r.info[n-1]||{par:4};
    const e=expStrokes('tee',info.m,kMe());if(e==null)efOk=false;else ef+=e;
    holeSG(h,info,{k:kMe()}).seq.forEach(x=>{if(x.sg==null)return;const key=refKey(x);sum[key]=(sum[key]||0)+x.sg;cnt[key]=(cnt[key]||0)+1;cs[x.cat]=(cs[x.cat]||0)+x.sg;cc[x.cat]=(cc[x.cat]||0)+1})}
    if(any){rounds++;H+=rh;const e=roundExtra(r,hi);if(e){ext+=e.x*e.h/18;extH+=e.h}}}
  const extra=hi==null?null:extH?ext/extH*18:hi+3;
  const spr={},L={},prior={},cm={},lvl={};
  CATS.forEach(([c])=>{spr[c]=H&&cc[c]?cc[c]/H*18:SPR_DEF[c];L[c]=extra==null?null:extra*HCP_SHARE[c]/spr[c];prior[c]=L[c]==null?null:-L[c];
    cm[c]=cc[c]?cs[c]/cc[c]:null;
    lvl[c]=opt.pure?(prior[c]||0):prior[c]==null?(cm[c]||0):cm[c]==null?prior[c]:(rounds*cm[c]+HCP_W*prior[c])/(rounds+HCP_W)});
  const dev=key=>{const c=key.split('|')[0],n=cnt[key]||0;if(opt.pure||!n||cm[c]==null)return 0;return n/(n+DEV_K)*(sum[key]/n-cm[c])};
  /* En cada vuelta, la parte del hándicap se ajusta a lo difícil que es ese campo desde esas barras (setRound). */
  let ratio=1;const wD=opt.pure?0:prior.drive==null?1:rounds/(rounds+HCP_W);
  const lvlR=c=>opt.pure?(prior[c]||0)*ratio:prior[c]==null?lvl[c]:(cm[c]==null?prior[c]*ratio:wD*cm[c]+(1-wD)*prior[c]*ratio);
  const val=key=>lvlR(key.split('|')[0])+dev(key);
  const f=x=>val(refKey(x));
  f.setRound=r=>{ratio=1;if(!r||extra==null||extra<=0)return;const e=roundExtra(r,hi);if(e)ratio=Math.max(.3,Math.min(3,e.per18/extra))};Object.assign(f,{rounds,val,dev,sum,cnt,cs,cc,hi,extra,fromVc:!!extH,L,prior,cm,lvl,spr,H});return f}
function sgCtx(base,rs){if(base==='tour')return{k:1};if(base==='fem')return{k:K_FEM};return{k:kMe(),ref:buildRef(rs||refRounds())}}
/* Vueltas del filtro (últimas N, tipo, campo) sin fijarse en la vuelta elegida: con ellas se calcula «tu media». */
const refLab=()=>{const N=S.st.refN||'20';return N==='all'?'todas tus vueltas':'tus últimas '+N+' vueltas'};
function refRounds(){const st=S.st,N=st.refN||'20';let rs=roundList().filter(r=>!(r.type==='competicion'&&!r.done));
  if(st.type&&st.type!=='all')rs=rs.filter(r=>r.type===st.type);if(st.course&&st.course!=='all')rs=rs.filter(r=>r.courseId===st.course);
  return N==='all'?rs:rs.slice(0,+N)}
const CATS=[['drive','Salida'],['app','Approach'],['atg','Juego corto'],['putt','Putt']];

function statRounds(){const st=S.st,R=roundsSrc();if(st.round&&st.round!=='all'&&R[st.round])return[R[st.round]];let rs=roundList().filter(r=>!(r.type==='competicion'&&!r.done));
  if(st.type!=='all')rs=rs.filter(r=>r.type===st.type);if(st.course!=='all')rs=rs.filter(r=>r.courseId===st.course);
  return st.n==='all'?rs:rs.slice(0,+st.n)}
const BUCK_S=[[0,100,'< 100 m'],[100,150,'100–150 m'],[150,200,'150–200 m'],[200,1e9,'200+ m']];
const BUCK_G=[[0,5,'0–5 m'],[5,10,'5–10 m'],[10,15,'10–15 m'],[15,20,'15–20 m'],[20,ATG_M+.01,'20–30 m']];
function analyze(rs,ctx){
  const z=()=>({drive:0,app:0,atg:0,putt:0});
  const A={rounds:rs.length,holes:0,vs:0,sg:z(),sgN:z(),sgH:0,sgTot:0,sgTotH:0,shotsN:0,shotsOk:0,full:[],per:[],res:{bi:0,pa:0,bo:0,db:0},par:{3:[0,0],4:[0,0],5:[0,0]},
    kill:{db:0,p5:0,three:0,chips:0,b150:0},shots:[],real:{},
    drv:{n:0,fw:0,inplay:0,big:0,l:0,r:0,pen:0,clubs:{}},
    scr:{n:0,y:0},app:{gN:0,gY:0,gP:0,n:0,in3:0,in10:0,buck:BUCK_S.map(()=>({n:0,g:0,sg:0,sgN:0,prox:[]})),m:{},clubs:{},clubD:{}},
    atg:{ud:0,udN:0,ss:0,ssN:0,sand:{sg:0,n:0},lie:{},buck:BUCK_G.map(()=>({n:0,sg:0,sgN:0,prox:[]}))},
    pt:{n:0,three:0,made:0,madeN:0,madeMax:0,first:0,firstN:0,lag:{n:0,three:0,left:[]},buck:BUCK_P.map(()=>({n:0,y:0,sg:0,first:0,three:0,leave:[]}))}};
  for(const r of rs){let rh=0,rs_=z(),rTot=0,rTotH=0,rsc=0,rpar=0,rP=0,rG=0,rGN=0,rF=0,rFN=0;if(ctx&&ctx.ref&&ctx.ref.setRound)ctx.ref.setRound(r);
    for(const n of r.list){const h=r.holes[n];if(!holePlayed(h))continue;const info=r.info[n-1]||{par:4},par=info.par||4,s=score(h),d=s-par;
      A.holes++;rh++;A.vs+=d;rsc+=s;rpar+=par;const pp=A.par[par];if(pp){pp[0]++;pp[1]+=s}
      if(d<=-1)A.res.bi++;else if(d===0)A.res.pa++;else if(d===1)A.res.bo++;else A.res.db++;
      if(d>=2)A.kill.db++;if(par===5&&d>=1)A.kill.p5++;
      const np=h.putts.length;if(np>=3){A.kill.three++;A.pt.three++}A.pt.n+=np;
      const sh=h.shots.filter(hasData),last=sh[sh.length-1],gir=np>0&&sh.length+pens(h)<=par-2&&!(last&&last.miss&&last.miss!=='O');A.app.gN++;if(gir){A.app.gY++;A.app.gP+=np}else{A.scr.n++;if(d<=0)A.scr.y++}rP+=np;rGN++;if(gir)rG++;if(par>=4&&sh[0]&&sh[0].miss){rFN++;if(sh[0].miss==='O')rF++}
      if(typeof shotLenX==='function')h.shots.forEach((x,i)=>{if(!x.club||x.nd||x.ns||lieAt(h.shots,i)==='recovery')return;const L=shotLenX(h,i);if(!L||L.m<5||(L.est&&L.err>6))return;(A.real[x.club]||(A.real[x.club]={dist:[]})).dist.push(L.m)});
      const H=holeSG(h,info,ctx);if(H.total!=null){A.sgTot+=H.total;A.sgTotH++;rTot+=H.total;rTotH++}
      let atgN=0,firstATG=-1,stroke=0;
      H.seq.forEach((x,k)=>{stroke+=1+x.pen;A.shotsN++;if(x.sg!=null){A.shotsOk++;A.sg[x.cat]+=x.sg;A.sgN[x.cat]++;rs_[x.cat]+=x.sg}
        if(!x.putt&&x.sg!=null&&!x.est)A.shots.push({x,r,n,par});
        if(x.cat==='drive'&&x.i===0){const t=x.s;if(t.miss){A.drv.n++;const big=x.pen||(x.next&&x.next.lie==='recovery');if(t.miss==='O')A.drv.fw++;else if(t.miss.includes('W'))A.drv.l++;else if(t.miss.includes('E'))A.drv.r++;if(!big)A.drv.inplay++;else A.drv.big++}
          if(t.club){const C=A.drv.clubs[t.club]||(A.drv.clubs[t.club]={n:0,fw:0,sg:0,sgN:0,m:{},dist:[]});C.n++;if(t.miss==='O')C.fw++;if(t.miss)C.m[t.miss]=(C.m[t.miss]||0)+1;if(x.sg!=null&&!x.est){C.sg+=x.sg;C.sgN++}
            {const g=typeof shotLen==='function'?shotLen(h,0):null;if(g!=null&&g>40)C.dist.push(g);else if(x.d!=null&&x.next&&x.next.d!=null&&!x.pen){const dd=x.d-x.next.d;if(dd>40)C.dist.push(dd)}}}}
        if(x.cat==='app'){A.app.n++;const onG=x.endLie==='green'||x.endLie==='holed';if(onG&&x.endD<=3)A.app.in3++;if(onG&&x.endD<=10)A.app.in10++;
          if(x.d!=null){const b=A.app.buck[bucket(BUCK_S,x.d)];b.n++;if(onG)b.g++;if(x.sg!=null){b.sg+=x.sg;b.sgN++}if(x.endD!=null)b.prox.push(x.endD)}
          if(x.s.miss&&x.s.miss!=='O'&&x.s.miss!=='F')A.app.m[x.s.miss]=(A.app.m[x.s.miss]||0)+1;if(x.s.miss==='O')A.app.m.O=(A.app.m.O||0)+1;
          if(x.s.club){const C=A.app.clubs[x.s.club]||(A.app.clubs[x.s.club]={n:0,g:0,sg:0,sgN:0,m:{},dist:[]});C.n++;if(onG)C.g++;if(x.s.miss)C.m[x.s.miss]=(C.m[x.s.miss]||0)+1;if(x.sg!=null&&!x.est){C.sg+=x.sg;C.sgN++}if(onG&&x.d!=null)C.dist.push(x.d)}}
        if(x.cat==='atg'){atgN++;if(x.lie==='sand'&&x.sg!=null){A.atg.sand.sg+=x.sg;A.atg.sand.n++}if(firstATG<0){firstATG=k;const rest=H.seq.length-k;A.atg.udN++;if(rest<=2)A.atg.ud++;if(x.lie==='sand'){A.atg.ssN++;if(rest<=2)A.atg.ss++}}
          const L=A.atg.lie[x.lie]||(A.atg.lie[x.lie]={n:0,sg:0,sgN:0,prox:[],miss:0});L.n++;if(x.sg!=null){L.sg+=x.sg;L.sgN++}const onG=x.endLie==='green'||x.endLie==='holed';if(onG)L.prox.push(x.endD);else L.miss++;
          const b=A.atg.buck[bucket(BUCK_G,x.d)];b.n++;if(x.sg!=null){b.sg+=x.sg;b.sgN++}if(onG)b.prox.push(x.endD)}
        if(x.putt){const b=A.pt.buck[bucket(BUCK_P,x.d)];b.n++;if(!x.next){b.y++;if(Number.isFinite(x.d)){A.pt.made+=x.d;A.pt.madeN++;A.pt.madeMax=Math.max(A.pt.madeMax,x.d)}}if(x.j===0&&Number.isFinite(x.d)){A.pt.first+=x.d;A.pt.firstN++}if(x.sg!=null)b.sg+=x.sg;if(x.next&&!x.next.ti)b.leave.push(x.next.d);if(x.j===0){b.first++;if(np>=3)b.three++;if(x.d>8){A.pt.lag.n++;if(np>=3)A.pt.lag.three++;A.pt.lag.left.push(x.next?x.next.d:0)}}}});
      if(atgN>=2)A.kill.chips++;
      const ap=H.seq.find((x,k)=>x.cat==='app'&&x.d!=null&&x.d<=150&&k<=par-3);if(ap&&d>=1)A.kill.b150++;}
    if(rh){A.per.push({r,h:rh,sg:rs_,tot:CATS.reduce((a,[c])=>a+rs_[c],0)/rh*18,s:rsc,par:rpar,putts:rP,gir:rG,girN:rGN,fw:rF,fwN:rFN});if(rh===18)A.full.push({s:rsc,vs:rsc-rpar})}}
  if(ctx&&ctx.ref&&ctx.ref.setRound)ctx.ref.setRound(null);return A}

/* ---------- Cascada de golpes ganados: de 0 al total, área por área ---------- */
function perRound18(per,c){return per.filter(p=>p.h>=9).map(p=>p.sg[c]/p.h*18)}
function waterfallSvg(A,tot){const H18=x=>x/A.holes*18;
  const SH={drive:'Salida',app:'Approach',atg:'Corto',putt:'Putt'};const items=CATS.map(([c])=>({c,l:SH[c],v:H18(A.sg[c]),n:A.sgN[c],rr:perRound18(A.per,c)}));
  const sum=items.reduce((a,x)=>a+x.v,0);
  let run=0;items.forEach(x=>{x.a=run;run+=x.v;x.b=run});
  const T=tot!=null?tot:sum;
  const vals=[0,T,...items.flatMap(x=>[x.a,x.b])];let lo=Math.min(...vals),hi=Math.max(...vals);const pad=Math.max(.4,(hi-lo)*.18);lo-=pad;hi+=pad;
  const W=340,H=210,top=14,bot=H-46,cols=items.length+1,cw=(W-8)/cols,bw=Math.min(44,cw*.58);
  const Y=v=>top+(bot-top)*(hi-v)/(hi-lo),X=i=>4+cw*i+cw/2;
  const bar=(i,a,b,cls,lab,val,n,rr)=>{const y1=Math.min(Y(a),Y(b)),h=Math.max(2,Math.abs(Y(a)-Y(b))),up=b>=a;
    const ty=up?y1-5:y1+h+12;
    return `<rect x="${(X(i)-bw/2).toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" class="${cls}"/>
     <text x="${X(i).toFixed(1)}" y="${ty.toFixed(1)}" class="wv ${val>0.049?'pos':val<-0.049?'neg':''}">${sgn(val)}</text>
     <text x="${X(i).toFixed(1)}" y="${bot+16}" class="wl">${esc(lab)}</text>
     <text x="${X(i).toFixed(1)}" y="${bot+29}" class="wn">${n==null?'':n+' golpes'}</text>
     ${rr&&rr.length>1?`<text x="${X(i).toFixed(1)}" y="${bot+41}" class="wn">${sgn(Math.min(...rr))} a ${sgn(Math.max(...rr))}</text>`:''}`};
  let out='';items.forEach((x,i)=>{out+=bar(i,x.a,x.b,x.c==='na'?'wna':x.v>=0?'wup':'wdn',x.l,x.v,x.n,x.rr);
    const nb=i+1<items.length?items[i+1].a:0;out+=`<line x1="${(X(i)+bw/2).toFixed(1)}" x2="${(X(i+1)-bw/2).toFixed(1)}" y1="${Y(x.b).toFixed(1)}" y2="${Y(x.b).toFixed(1)}" class="wc"/>`});
  out+=bar(items.length,0,T,T>=0?'wtu':'wtd','Total',T,null,A.per.filter(p=>p.h>=9&&p.tot!=null).map(p=>p.tot));
  return `<svg viewBox="0 0 ${W} ${H}" class="wfall" role="img" aria-label="Golpes ganados por área"><line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="wz"/><text x="${W-2}" y="${(Y(0)-3).toFixed(1)}" class="wzl">0</text>${out}</svg>`}
/* ---------- Tendencia por vuelta: barras divergentes (por áreas) o una sola área con su media móvil ---------- */
const AREA_C={drive:'#2f6f9f',app:'#2a9d8f',atg:'#d39b2a',putt:'#8a63b8'};
function niceTicks(lo,hi,n=4){const r=hi-lo||1,raw=r/n,p=Math.pow(10,Math.floor(Math.log10(raw))),f=[1,2,2.5,5,10].find(k=>k*p>=raw)||10,st=f*p;
  const a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st,t=[];for(let v=a;v<=b+st/2;v+=st)t.push(Math.round(v*1e6)/1e6);return t}
function trendBlock(rs,A,base){const pts=A.per.slice().reverse();
  if(pts.length<2)return '<p class="hint">Hace falta más de una vuelta para ver la tendencia.</p>';
  const k=S.st.tr||'all',n=pts.length,val=(p,c)=>c==='tot'?p.tot:p.sg[c]/p.h*18;
  const lab=p=>{const d=(p.r.date||'').split('-');return d.length>2?(+d[2])+'/'+(+d[1]):''};
  const tip=(p,txt)=>`<title>${esc(fdate(p.r.date)+' · '+rName(p.r))}${p.h<18?' ('+p.h+' hoyos)':''}\n${txt}</title>`;
  const W=360,H=210,L=36,R=6,T=16,B=H-24,cw=(W-L-R)/n,bw=Math.min(30,cw*.62),X=i=>L+cw*i+cw/2,showV=n<=12;
  let lo=0,hi=0,body='',extra='';
  if(k==='all'){const st=pts.map(p=>{let up=0,dn=0;const seg=CATS.map(([c])=>{const v=val(p,c)||0;const s0=v>=0?up:dn;if(v>=0)up+=v;else dn+=v;return{c,v,a:s0,b:s0+v}});return{seg,up,dn,t:p.tot}});
    st.forEach(o=>{lo=Math.min(lo,o.dn,o.t);hi=Math.max(hi,o.up,o.t)});
    var ticks=niceTicks(lo,hi);lo=ticks[0];hi=ticks[ticks.length-1];var Y=v=>T+(B-T)*(hi-v)/(hi-lo);
    body=st.map((o,i)=>{const p=pts[i];return o.seg.map(g=>Math.abs(g.v)<.01?'':`<rect x="${(X(i)-bw/2).toFixed(1)}" y="${Math.min(Y(g.a),Y(g.b)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(.8,Math.abs(Y(g.a)-Y(g.b))).toFixed(1)}" fill="${AREA_C[g.c]}" class="sb${p.h<18?' bs':''}" data-a="stRound" data-v="${esc(p.r.id)}">${tip(p,CATS.map(([c,l])=>l+' '+sgn(val(p,c))).join(' · ')+' · Total '+sgn(p.tot))}</rect>`).join('')
      +`<circle cx="${X(i).toFixed(1)}" cy="${Y(o.t).toFixed(1)}" r="4.2" class="tm" data-a="stRound" data-v="${esc(p.r.id)}"/>`
      +(showV?`<text x="${X(i).toFixed(1)}" y="${(o.t>=0?Y(o.up)-5:Y(o.dn)+12).toFixed(1)}" class="tvl ${sgCls(o.t)}">${sgn(o.t)}</text>`:'')}).join('');
    extra=`<div class="tlg">${CATS.map(([c,l])=>`<span><i style="background:${AREA_C[c]}"></i>${l} <b class="${sgCls(avgOf(pts,c))}">${sgn(avgOf(pts,c))}</b></span>`).join('')}<span><i class="tmk"></i>Total <b class="${sgCls(avgOf(pts,'tot'))}">${sgn(avgOf(pts,'tot'))}</b></span></div>`;
  }else{const v=pts.map(p=>val(p,k)),mv=pts.map((p,i)=>{if(i<2)return null;let s_=0,h=0;for(const q of pts.slice(i-2,i+1)){const x=val(q,k);if(x!=null){s_+=x*q.h;h+=q.h}}return h?s_/h:null});
    [...v,...mv].forEach(x=>{if(x!=null){lo=Math.min(lo,x);hi=Math.max(hi,x)}});
    var ticks=niceTicks(lo,hi);lo=ticks[0];hi=ticks[ticks.length-1];var Y=v=>T+(B-T)*(hi-v)/(hi-lo);
    const col=k==='tot'?null:AREA_C[k];
    body=pts.map((p,i)=>{const x=v[i];if(x==null)return '';return `<rect x="${(X(i)-bw/2).toFixed(1)}" y="${Math.min(Y(x),Y(0)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1,Math.abs(Y(x)-Y(0))).toFixed(1)}" rx="2" class="${x>=0?'bu':'bd'}${p.h<18?' bs':''}" data-a="stRound" data-v="${esc(p.r.id)}">${tip(p,sgn(x))}</rect>`
      +(showV?`<text x="${X(i).toFixed(1)}" y="${(x>=0?Y(x)-4:Y(x)+11).toFixed(1)}" class="tvl ${sgCls(x)}">${sgn(x)}</text>`:'')}).join('');
    let d='';mv.forEach((x,i)=>{if(x==null)return;d+=(d?'L':'M')+X(i).toFixed(1)+' '+Y(x).toFixed(1)});
    if(d)body+=`<path d="${d}" class="mv"/>${mv.map((x,i)=>x==null?'':`<circle cx="${X(i).toFixed(1)}" cy="${Y(x).toFixed(1)}" r="2.4" class="mvd"/>`).join('')}`;
    const lm=mv.filter(x=>x!=null).pop();
    extra=`<div class="tlg"><span><i class="bar"></i>Cada vuelta</span>${d?`<span><i class="ln"></i>Media de las últimas 3${lm!=null?': <b class="'+sgCls(lm)+'">'+sgn(lm)+'</b>':''}</span>`:''}<span>Media del periodo: <b class="${sgCls(avgOf(pts,k))}">${sgn(avgOf(pts,k))}</b></span></div>`;
  }
  const grid=ticks.map(g=>`<line x1="${L}" x2="${W-R}" y1="${Y(g).toFixed(1)}" y2="${Y(g).toFixed(1)}" class="${g===0?'tz':'tg'}"/><text x="${L-5}" y="${(Y(g)+3).toFixed(1)}" class="ty">${g===0?'0':sgn(g)}</text>`).join('');
  const every=Math.ceil(n/7);const xl=pts.map((p,i)=>(i%every===0||i===n-1)&&!(i!==n-1&&n-1-i<every)?`<text x="${X(i).toFixed(1)}" y="${H-6}" class="tx">${lab(p)}</text>`:'').join('');
  const tabs=`<div class="seg trs">${seg('stTr',[['all','Por áreas'],['tot','Total'],['drive','Salida'],['app','Approach'],['atg','Corto'],['putt','Putt']],k)}</div>`;
  return `${tabs}<svg viewBox="0 0 ${W} ${H}" class="tchart" role="img" aria-label="Golpes ganados por vuelta">${grid}${body}${xl}</svg>${extra}
   <p class="hint">${k==='all'?'Cada barra es una vuelta, partida en las cuatro áreas: lo que está por encima de 0 son golpes ganados, lo de abajo, perdidos. El punto negro es el total de la vuelta.':'Barras: cada vuelta. Línea: media de las 3 últimas vueltas.'} Por 18 hoyos; las vueltas de menos de 18 hoyos salen más claras. ${base==='me'?'0 es lo que te toca según tu tabla.':''} Toca una barra para abrir la vuelta.</p>`}
function robustMax(arr){const a=arr.filter(v=>v!=null&&Number.isFinite(v)).map(Math.abs).sort((x,y)=>x-y);if(!a.length)return 1;const q=a[Math.min(a.length-1,Math.floor(a.length*.9))];return Math.max(1,q)}
function avgOf(pts,c){let s=0,h=0;pts.forEach(p=>{const v=c==='tot'?p.tot:p.sg[c]/p.h*18;if(v!=null){s+=v*p.h;h+=p.h}});return h?s/h:null}
const sgCls=(v,d=1)=>{if(v==null||!Number.isFinite(v))return '';const r=+v.toFixed(d);return r>0?'pos':r<0?'neg':''};
const sg2=v=>v==null||!Number.isFinite(v)?'–':(v>0?'+':'')+v.toFixed(2).replace('.',',');
/* Una vuelta: golpes ganados hoyo a hoyo y por tipo de golpe */
function holeTable(r,ctx){if(ctx&&ctx.ref&&ctx.ref.setRound)ctx.ref.setRound(r);const out=holeTable0(r,ctx);if(ctx&&ctx.ref&&ctx.ref.setRound)ctx.ref.setRound(null);return out}
function holeTable0(r,ctx){const rows=[];const t={drive:0,app:0,atg:0,putt:0,tot:0};
  for(const n of r.list){const h=r.holes[n];if(!h||!holePlayed(h))continue;const info=r.info[n-1]||{par:4},H=holeSG(h,info,ctx),c={drive:0,app:0,atg:0,putt:0};let miss=0;
    H.seq.forEach(x=>{if(x.ns)return;if(x.sg==null){miss++;return}c[x.cat]+=x.sg});CATS.forEach(([k])=>t[k]+=c[k]);if(H.total!=null)t.tot+=H.total;
    rows.push(`<tr><th>${n}</th><td>${info.par}</td><td><i class="sc ${scCls(score(h)-info.par)}">${score(h)}</i></td>${CATS.map(([k])=>`<td class="${sgCls(c[k],2)}">${Math.abs(c[k])<.005?'·':sg2(c[k])}</td>`).join('')}<td class="${sgCls(H.total,2)}"><b>${H.total==null?'–':sg2(H.total)}</b>${miss?'<small>*</small>':''}</td></tr>`)}
  if(!rows.length)return '';
  return `<section class="card"><h2>Hoyo a hoyo</h2><p class="lbl">Golpes ganados (+) o perdidos (−) en cada hoyo, por tipo de golpe.</p>
   <div class="tblw"><table class="sgtab"><thead><tr><th>H</th><th>Par</th><th>Res.</th><th>Salida</th><th>Appr.</th><th>Corto</th><th>Putt</th><th>Total</th></tr></thead><tbody>${rows.join('')}</tbody>
   <tfoot><tr><th colspan="3">Vuelta</th>${CATS.map(([k])=>`<td class="${sgCls(t[k],2)}"><b>${sg2(t[k])}</b></td>`).join('')}<td class="${sgCls(t.tot,2)}"><b>${sg2(t.tot)}</b></td></tr></tfoot></table></div>
   <p class="hint">* Algún golpe sin distancia apuntada: ese hoyo no se reparte del todo entre los tipos de golpe.</p></section>`}
function shotCard(o,good){const x=o.x,s=x.s||{},end=x.endLie==='holed'?'Embocada':x.pen?((PEN_T[s.penT]||'Penalidad')+' (+1)'):LIE_L[x.endLie]||'';
  return `<div class="sh ${good?'g':'b'}"><p><b class="${sgCls(x.sg,2)}">${sg2(x.sg)}</b> ${esc(s.club?clubLab(s.club):'–')} · ${r0(x.d)} m</p><p>${esc(LIE_L[x.lie])} → ${esc(end)}${x.endLie!=='holed'&&x.endD!=null?` <small>${r0(x.endD)} m</small>`:''}</p><small>Hoyo ${o.n} · ${esc(o.r.course)} · ${esc(fdate(o.r.date))}</small></div>`}
const row=(l,v)=>`<div class="kv"><span>${l}</span><b>${v}</b></div>`;
const frac=(a,b)=>b?`${a}/${b} (${Math.round(a/b*100)} %)`:'–';
function distBars(map,order){const ks=Object.keys(map).filter(k=>map[k].dist.length).sort(order);if(!ks.length)return '<p class="hint">Aún no hay distancias suficientes.</p>';
  const all=ks.flatMap(k=>map[k].dist),mx=Math.max(...all),mn=Math.min(...all)*0.85;const P=v=>((v-mn)/(mx-mn||1)*100).toFixed(1);
  return `<div class="dbars">${ks.map(k=>{const d=map[k].dist,a=quant(d,.25),b=quant(d,.75),m=median(d);return `<div class="dbar"><span>${esc(clubLab(k))}</span><span class="dt"><i style="left:${P(a)}%;width:${Math.max(2,P(b)-P(a))}%"></i><em style="left:${P(m)}%"></em></span><b>${r0(m)}</b></div>`}).join('')}</div>`}

/* ---------- Qué entrenar ----------
   Siempre contra la pro femenina (la misma vara para todas las vueltas): dónde se van más golpes por vuelta, por tipo de golpe y distancia. */
function trainItems(rs,ctx,minK=1){const A=analyze(rs,ctx||{k:K_FEM});if(!A.holes)return null;const R=A.holes/18,it=[];
  const add=(area,lab,sg,n,extra,min=4,k=null)=>{if(n>=Math.max(1,Math.round(min*minK)))it.push({area,lab,v:sg/R,n,extra,k})};
  add('Salida','Salidas de par 4 y 5',A.sg.drive,A.drv.n,A.drv.n?`calles ${Math.round(A.drv.fw/A.drv.n*100)} %`:'',4,'drive');
  BUCK_S.forEach((b,i)=>{const B=A.app.buck[i];add('Approach','Approach '+b[2],B.sg,B.sgN,B.n?`green ${Math.round(B.g/B.n*100)} %${B.prox.length?' · deja a '+dec(median(B.prox))+' '+MG:''}`:'',4,'app|fairway|'+i)});
  BUCK_G.forEach((b,i)=>{const B=A.atg.buck[i];add('Juego corto','Juego corto '+b[2],B.sg,B.sgN,B.prox.length?'deja a '+dec(median(B.prox))+' '+MG:'',3,'atg|fairway|'+(b[1]<=10?0:1))});
  add('Juego corto','Desde búnker',A.atg.sand.sg,A.atg.sand.n,A.atg.ssN?`sale y emboca en 2: ${Math.round(A.atg.ss/A.atg.ssN*100)} %`:'',3,'atg|sand|0');
  BUCK_P.forEach((b,i)=>{const B=A.pt.buck[i];add('Putt','Putts de '+b[2],B.sg,B.n,B.n?`embocas ${Math.round(B.y/B.n*100)} %`:'',3,'putt|'+i)});
  it.sort((a,b)=>a.v-b.v);return{items:it,R,A}}
function trainCard(rs){const T=trainItems(rs);if(!T||!T.items.length)return '';const worst=T.items.slice(0,3),best=T.items.slice().reverse().filter(x=>!worst.includes(x)).slice(0,2);
  const li=(x,k)=>`<li><span class="tn">${k+1}</span><span class="tt"><b>${esc(x.lab)}</b><small>${x.n} golpes${x.extra?' · '+esc(x.extra):''}</small></span><b class="tv ${sgCls(x.v)}">${sgn(x.v)}</b></li>`;
  return `<section class="card train"><h2>Qué entrenar</h2><p class="lbl">Dónde se te van más golpes por vuelta comparada con una pro, en estas ${T.A.per.length} vueltas.</p><ol class="tl">${worst.map(li).join('')}</ol>
   ${best.length?`<p class="lbl">Lo que mejor te sale</p><ol class="tl ok">${best.map((x,k)=>li(x,k)).join('')}</ol>`:''}
   <p class="hint">Número: golpes ganados (+) o perdidos (−) por vuelta frente a una pro femenina (aprox.). Más negativo = más golpes que se van ahí.</p></section>`}
/* Una vuelta: qué salió mal y bien ese día comparado con tu media (no con una pro), para no generalizar */
function dayCard(r){const T=trainItems([r],sgCtx('me'),.5);if(!T||!T.items.length)return '';
  /* Golpes de ese día (no pasados a 18 hoyos: una vuelta de 9 no se duplica) */
  const day=T.items.map(x=>Object.assign({},x,{v:x.v*T.R})),bad=day.filter(x=>x.v<-0.05).slice(0,3),good=day.slice().reverse().filter(x=>x.v>0.05).slice(0,3);
  const li=(x,k)=>`<li><span class="tn">${k+1}</span><span class="tt"><b>${esc(x.lab)}</b><small>${x.n} golpe${x.n>1?'s':''}${x.extra?' · '+esc(x.extra):''}</small></span><b class="tv ${sgCls(x.v)}">${sgn(x.v)}</b></li>`;
  const dr=bad.filter(x=>x.k&&typeof entDrill==='function').map(x=>{const d=entDrill({k:x.k,n:x.n,big:0});return d&&d.t?`<li><b>${esc(x.lab)}</b><p>${esc(d.t)}${d.f?' '+esc(d.f):''}</p><p class="ent-o"><b>Objetivo:</b> ${esc(d.o)}</p></li>`:''}).join('');
  return `<section class="card train"><h2>Qué salió mal ese día</h2><p class="lbl">Golpes perdidos y ganados frente a lo que te toca.</p>${bad.length?`<ol class="tl">${bad.map(li).join('')}</ol>`:'<p class="mut">Nada por debajo de tu media. ¡Buen día!</p>'}
   ${dr?`<details class="more"><summary>Ejercicios para mejorarlo</summary><ol class="drl">${dr}</ol></details>`:''}
   ${good.length?`<p class="cap">Lo que salió bien</p><ol class="tl ok">${good.map(li).join('')}</ol>`:''}</section>`}
/* ---------- Cifras clave ---------- */
function kpiCard(A,one,M){const p18=x=>x/A.holes*18,R=A.per.length;const m=(f)=>M&&M.holes?`<em>media ${f(M)}</em>`:'';const P=(a,b)=>b?Math.round(a/b*100)+' %':'–';
  /* Media por 18: golpes de todas las vueltas (también las de 9 o a medias) entre sus hoyos, × 18 */
  const avg=X=>{const h=X.per.reduce((a,p)=>a+p.h,0);return h?X.per.reduce((a,p)=>a+p.s,0)/h*18:null};
  const n9=A.per.filter(p=>p.h<18).length;
  const long=X=>X.par[4][0]+X.par[5][0];
  const fw18=X=>X.drv.n?X.drv.fw/X.drv.n*14:null;
  const gir18=X=>X.app.gN?X.app.gY/X.app.gN*18:null;
  const fw=P(A.drv.fw,A.drv.n),gir=P(A.app.gY,A.app.gN),ud=P(A.atg.ud,A.atg.udN);
  const sc=one&&R===1?String(A.per[0].s):dec(avg(A));
  const mm=v=>v==null||!Number.isFinite(v)?'–':dec(v,v<10?1:0)+' '+MG;
  /* Cada cifra: rótulo corto, el número y como mucho un dato debajo; la media de tus otras vueltas, aparte y en pequeño */
  const t=(lab,val,sub,med)=>`<div><small>${lab}</small><b>${val}</b>${sub?`<span>${sub}</span>`:''}${med||''}</div>`;
  return `<section class="card"><h2>${one?'La vuelta':'Cifras clave'}</h2><div class="kg">
   ${t(one?'Golpes':'Media por 18',sc,one?(!A.holes?'':A.holes<18?A.holes+' hoyos · '+sgn(A.vs):sgn(A.vs)+' al par'):(R===1?'1 vuelta':R+' vueltas'),m(M=>dec(avg(M))))}
   ${t('Calles',fw,A.drv.n?`${A.drv.fw}/${A.drv.n}`:'',m(M=>P(M.drv.fw,M.drv.n)))}
   ${t('Greens',gir,A.app.gN?`${A.app.gY}/${A.app.gN}`:'',m(M=>P(M.app.gY,M.app.gN)))}
   ${t('Putts / 18',dec(p18(A.pt.n)),A.pt.three?`${A.pt.three} de 3 putts`:'',m(M=>dec(M.pt.n/M.holes*18)))}
   ${t('Embocado',A.pt.madeN?dec(p18(A.pt.made),0)+' '+MG:'–',A.pt.madeMax?'máx. '+mm(A.pt.madeMax):'',m(M=>M.pt.madeN?dec(M.pt.made/M.holes*18,0)+' '+MG:'–'))}
   ${t('Putts / green',A.app.gY?dec(A.app.gP/A.app.gY,2):'–','',m(M=>M.app.gY?dec(M.app.gP/M.app.gY,2):'–'))}
   ${t('Up &amp; down',ud,A.atg.udN?`${A.atg.ud}/${A.atg.udN}`:'',m(M=>P(M.atg.ud,M.atg.udN)))}
   ${t('Dobles+',dec(p18(A.res.db)),'',m(M=>dec(M.res.db/M.holes*18)))}
   ${t('Scrambling',P(A.scr.y,A.scr.n),A.scr.n?`${A.scr.y}/${A.scr.n}`:'',m(M=>P(M.scr.y,M.scr.n)))}</div>
   <details class="more"><summary>Cómo se calcula</summary><p class="hint">Todo va pasado a 18 hoyos (las vueltas de 9 cuentan por sus hoyos). Calles: % en pares 4 y 5. Greens: en regulación. Embocado: metros del putt que entra en cada hoyo, sumados. Dobles+: hoyos de doble bogey o peor. Scrambling: hoyos sin green en regulación en los que salvas el par.${M&&M.holes?` «media»: tus otras ${M.per.length} vueltas.`:''}</p></details></section>`}
/* ---------- Evolución ---------- */
const EVO=[['tot','Total'],['drive','Salida'],['app','Approach'],['atg','Corto'],['putt','Putt'],['score','Golpes']];
function evoTab(rs,base='me'){const A=analyze(rs,sgCtx(base)),refN={me:'lo que te toca por tu hándicap',fem:'una pro (LPGA aprox.)',tour:'el Tour PGA'}[base],per=A.per.slice().reverse();if(!per.length)return '<section class="card"><p class="mut">Sin vueltas.</p></section>';
  const k=S.st.ev||'tot',val=p=>k==='score'?(p.h===18?p.s:p.s/p.h*18):k==='tot'?p.tot:p.sg[k]/p.h*18;
  const v=per.map(val),roll=v.map((_,i)=>{const w=v.slice(Math.max(0,i-2),i+1).filter(x=>x!=null);return w.length?w.reduce((a,b)=>a+b,0)/w.length:null});
  const ok=v.filter(x=>x!=null),W=340,H=190,pl=30,pr=10,pt=10,pb=24;let lo=Math.min(...ok),hi=Math.max(...ok);if(k!=='score'){lo=Math.min(lo,-1);hi=Math.max(hi,1)}if(hi-lo<2){hi+=1;lo-=1}
  const X=i=>per.length===1?(pl+W-pr)/2:pl+(W-pl-pr)*i/(per.length-1),Y=y=>pt+(H-pt-pb)*(hi-y)/(hi-lo);
  const good=y=>k==='score'?null:y>=0;
  const pts=v.map((y,i)=>y==null?'':`<circle cx="${X(i).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="5" class="${k==='score'?'pt':good(y)?'up':'dn'}"><title>${esc(fdate(per[i].r.date))}: ${k==='score'?Math.round(y):sgn(y)}</title></circle>`).join('');
  const line=roll.map((y,i)=>y==null?'':`${i&&roll[i-1]!=null?'L':'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join('');
  const lbls=per.map((p,i)=>per.length<=8||i%Math.ceil(per.length/6)===0||i===per.length-1?`<text x="${X(i).toFixed(1)}" y="${H-6}" text-anchor="middle">${esc(fdate(p.r.date).slice(0,-3))}</text>`:'').join('');
  const chart=`<svg viewBox="0 0 ${W} ${H}" class="evo" role="img" aria-label="Evolución de ${EVO.find(e=>e[0]===k)[1]} por vuelta">${k!=='score'?`<line x1="${pl}" x2="${W-pr}" y1="${Y(0)}" y2="${Y(0)}" class="zero"/>`:''}<text x="2" y="${Y(hi)+8}">${k==='score'?Math.round(hi):dec(hi)}</text><text x="2" y="${Y(lo)}">${k==='score'?Math.round(lo):dec(lo)}</text>${k!=='score'&&Math.abs(Y(0)-Y(hi))>14&&Math.abs(Y(0)-Y(lo))>14?`<text x="2" y="${Y(0)+4}">0</text>`:''}<path d="${line}" class="ln"/>${pts}${lbls}</svg>`;
  /* Primera mitad contra segunda mitad: en qué mejoras y en qué no */
  let trend='';if(per.length>=4){const h=Math.floor(per.length/2),a=per.slice(0,h),b=per.slice(-h);const m=(arr,c)=>{let s=0,n=0;arr.forEach(p=>{const y=c==='tot'?p.tot:p.sg[c]/p.h*18;if(y!=null){s+=y;n++}});return n?s/n:null};
    const d=CATS.map(([c,l])=>({l,v:m(b,c)!=null&&m(a,c)!=null?m(b,c)-m(a,c):null})).filter(x=>x.v!=null).sort((x,y)=>y.v-x.v);
    trend=`<section class="card"><h2>Cómo vas</h2><p class="lbl">Tus últimas ${h} vueltas frente a las ${h} anteriores, golpes por vuelta</p>${d.map(x=>row(x.v>=0.3?'Mejorando · '+x.l:x.v<=-0.3?'A vigilar · '+x.l:'Estable · '+x.l,`<span class="${sgCls(x.v)}">${sgn(x.v)}</span>`)).join('')}</section>`}
  const cell=(p,c)=>{const y=c==='tot'?p.tot:p.sg[c]/p.h*18;return `<td class="${sgCls(y)} hm" style="--a:${y==null?0:Math.min(1,Math.abs(y)/3).toFixed(2)}">${y==null?'–':sgn(y)}</td>`};
  const tbl=`<section class="card"><h2>Vuelta a vuelta</h2><p class="lbl">Golpes ganados (+) o perdidos (−) por vuelta ${BASE_L[base]}. Nivel: tu nivel jugado (diferencial de hándicap) ese día. Toca una vuelta para verla entera.</p>
   <div class="tblw"><table class="sgtab evt"><thead><tr><th>Fecha</th><th>Golpes</th><th>Salida</th><th>Appr.</th><th>Corto</th><th>Putt</th><th>Total</th></tr></thead><tbody>${per.slice().reverse().map(p=>`<tr data-a="stRound" data-v="${esc(p.r.id)}" tabindex="0"><th>${esc(fdate(p.r.date).slice(0,-3))}<small>${esc((p.r.name||'').slice(0,14))}</small></th><td><b>${p.s}</b><small>${esc(fmtPar(p.s-p.par))}${p.h<18?' · '+p.h+'h':''}</small>${(()=>{const vc=+p.r.vc,vs=+p.r.vs;if(!(vc>0&&vs>0))return '';const d=(p.s/p.h*18-vc)*113/vs;return `<small>nivel ${dec(d)}</small>`})()}</td>${CATS.map(([c])=>cell(p,c)).join('')}${cell(p,'tot')}</tr>`).join('')}</tbody></table></div></section>`;
  return `<section class="card"><h2>Evolución</h2><div class="seg evs">${seg('stEv',EVO,k)}</div>${chart}<p class="hint">${k==='score'?'Golpes por vuelta (pasados a 18 hoyos si jugaste 9).':`Puntos: cada vuelta (verde, mejor que ${refN}; rojo, peor). Línea: media de las últimas 3.`}</p></section>${trend}${tbl}`}
/* ---------- Tablas: las tres líneas base lado a lado ----------
   Tour PGA: tabla publicada. Pro femenina: la misma con distancias × 0,86. Tú: lo que de verdad tardas en embocar desde cada sitio,
   con tus golpes del filtro; cada golpe se lleva a la distancia de la fila con la pendiente de la tabla de la pro (para no mezclar 105 y 145 m). */
const TB_ROWS={
  tee:[[100,130,115],[130,160,145],[160,200,180],[200,300,250],[300,350,325],[350,400,375],[400,450,425],[450,600,500]],
  fairway:[[0,10,6],[10,20,15],[20,30,25],[30,60,45],[60,90,75],[90,120,105],[120,150,135],[150,180,165],[180,220,200],[220,330,260]],
  rough:[[0,10,6],[10,20,15],[20,30,25],[30,60,45],[60,90,75],[90,120,105],[120,150,135],[150,180,165],[180,220,200],[220,330,260]],
  sand:[[0,10,6],[10,20,15],[20,30,25],[30,60,45],[60,100,80],[100,140,120],[140,220,170]],
  recovery:[[0,50,30],[50,100,75],[100,150,125],[150,300,190]],
  green:[[0,1,.6],[1,2,1.5],[2,3,2.5],[3,5,4],[5,8,6.5],[8,12,10],[12,18,15],[18,60,25]]};
const TB_LIES=[['tee','Salida'],['fairway','Calle'],['rough','Rough'],['sand','Bunker'],['recovery','Recup.'],['green','Green']];
const sgn2=x=>sgn(x,2);
const tbLie=l=>l==='fringe'?'fairway':l;
/* Golpes reales hasta embocar desde cada golpe (con penalidades), solo en hoyos completos. */
function tbSamples(rs){const out=[];
  for(const r of rs)for(const n of r.list){const h=r.holes[n];if(!holePlayed(h))continue;const info=r.info[n-1]||{par:4};
    const {seq}=holeSG(h,info,{k:K_FEM});if(!seq.length)continue;
    const tot=seq.reduce((a,x)=>a+1+x.pen,0);if(tot!==score(h))continue;if(!seq[seq.length-1].putt&&h.putts.length)continue;
    let left=tot;seq.forEach(x=>{if(x.d!=null&&!x.ns)out.push({lie:tbLie(x.lie),d:x.d,left,x,r,n});left-=1+x.pen})}
  return out}
const TB_K=10;
/* «Tu tabla» en golpes para embocar desde cada sitio: lo de la pro + lo que pierdes tú en el primer golpe (según su tipo y distancia)
   + lo que pierdes en los golpes que suelen venir después (putts y algún chip). Así la tabla y el gráfico usan la misma vara. */
function myExp(lie,d,ref,par){const v=myExp0(lie,d,ref,par);return v==null?null:Math.max(1,v)}
function myExp0(lie,d,ref,par){const f=expStrokes(lie,d,kMe());if(f==null)return null;const lv=ref.lvl,mix=.2*lv.atg+.8*lv.putt;
  if(lie==='green')return f-ref.val('putt|'+bucket(BUCK_P,d))-(f-1)*lv.putt;
  if(lie==='tee'&&(par?par>=4:d>=200))return f-ref.val('drive|0')-lv.app-Math.max(0,f-2)*mix;
  if(d<=ATG_M)return f-ref.val('atg|'+bucket(BUCK_G,d))-(f-1)*lv.putt;
  return f-ref.val('app|'+bucket(BUCK_S,d))-(f-1)*mix}
function tbTable(lie,smp,ref){const rows=TB_ROWS[lie],mine=smp.filter(o=>o.lie===lie),gm=lie==='green';
  const fmtD=v=>gm?dec(v,v<2?1:0)+' '+MG:Math.round(v)+' m';
  const fr=v=>gm?dec(v,v%1?1:0):String(v);
  const km=kMe();const tr=rows.map(([a,b,m],ri)=>{const last=ri===rows.length-1;const t=expStrokes(lie,m,1),f=expStrokes(lie,m,K_FEM),pb=expStrokes(lie,m,km),me=myExp(lie,m,ref);
    const S_=mine.filter(o=>o.d>=a&&o.d<b),n=S_.length,raw=n?S_.reduce((acc,o)=>acc+(o.left-expStrokes(lie,o.d,km)),0)/n+pb:null,gain=pb-me;
    return `<tr><th>${fmtD(m)}<small>${last?'más de '+fr(a)+(gm?' '+MG:' m'):fr(a)+'–'+fr(b)+(gm?' '+MG:' m')}</small></th><td>${dec(t,2)}</td><td>${dec(f,2)}</td><td><b>${dec(me,2)}</b><small>${n?'real '+dec(raw,2)+'<br>'+n+(n===1?' golpe':' golpes'):'sin golpes'}</small></td><td class="${sgCls(gain,2)}">${sgn2(gain)}</td></tr>`}).join('');
  return `<div class="tblw"><table class="sgtab tbt"><thead><tr><th>Desde</th><th>PGA</th><th>LPGA<small>aprox.</small></th><th>Tu tabla</th><th>Tú vs ${proMe()}</th></tr></thead><tbody>${tr}</tbody></table></div>`}
function tbExample(smp){const ok=smp.filter(o=>!o.x.putt&&o.x.sg!=null&&o.x.next&&o.d>=40);const o=ok[0]||smp.find(o=>o.x.sg!=null&&o.x.next);if(!o)return '';
  const x=o.x,nx=x.next,ref=buildRef(),adj=ref(x),cl=x.s&&x.s.club?clubLab(x.s.club)+' ':'';
  const e=(l,d,k)=>expStrokes(l,d,k),pen=x.pen?' − 1 (penalidad)':'';
  const line=(lab,k)=>{const a=e(x.lie,x.d,k),b=e(nx.lie,nx.d,k),g=a-b-1-x.pen;return `<tr><th>${lab}</th><td>${dec(a,2)}</td><td>${dec(b,2)}</td><td class="${sgCls(g,2)}"><b>${sgn2(g)}</b></td></tr>`};
  const km=kMe(),gf=e(x.lie,x.d,km)-e(nx.lie,nx.d,km)-1-x.pen,gm=gf-adj;
  const dl=(l,d)=>(LIE_L[l]||l).toLowerCase()+' a '+(l==='green'?dec(d,1):Math.round(d))+' m';
  return `<section class="card"><h2>Un golpe tuyo, con las tres varas</h2>
   <p class="lbl">${esc(fdate(o.r.date))} · hoyo ${o.n} · ${esc(cl)}desde ${esc(dl(x.lie,x.d))} → ${x.next?esc(dl(nx.lie,nx.d)):'dentro'}</p>
   <div class="tblw"><table class="sgtab tbt"><thead><tr><th></th><th>Esperados<small>desde donde sales</small></th><th>Esperados<small>donde queda</small></th><th>Golpes ganados</th></tr></thead><tbody>
   ${line('PGA',1)}${line('LPGA (aprox.)',K_FEM)}
   <tr><th>Tu tabla</th><td colspan="2" class="lft">${sgn2(gf)} contra ${proMe()==='PGA'?'el':'la'} ${proMe()} − (${sgn2(adj)}, lo que deberías ganar en ${esc(refLabel(refKey(x)).toLowerCase())} según tu tabla)</td><td class="${sgCls(gm,2)}"><b>${sgn2(gm)}</b></td></tr></tbody></table></div>
   <p class="hint">Golpes ganados = esperados desde donde sales − esperados donde queda − 1${pen}. Lo único que cambia entre varas es la tabla de «esperados». Con «Tu tabla», 0 es el golpe que te toca por tu hándicap y tu juego: positivo, mejor; negativo, peor.</p></section>`}
function refLabel(key){const [c,i]=key.split('|'),B={app:BUCK_S,atg:BUCK_G,putt:BUCK_P}[c];
  const base={drive:'Salida',app:'Approach',atg:'Juego corto',putt:'Putt'}[c]||c;
  if(!B)return base;if(i==='n')return base+' (sin distancia)';return base+' '+B[+i][2]+''}
function tbRefCard(){const ref=buildRef();const CL={drive:'Salida',app:'Approach',atg:'Juego corto',putt:'Putt'};
  const w=Math.round(ref.rounds/(ref.rounds+HCP_W)*100);
  const rows=CATS.map(([c])=>{const n=ref.cc[c]||0;return `<tr><th class="lft">${CL[c]}</th><td>${n}</td><td class="${sgCls(ref.cm[c],2)}">${ref.cm[c]==null?'–':sgn2(ref.cm[c])}</td><td class="${sgCls(ref.prior[c],2)}">${ref.prior[c]==null?'–':sgn2(ref.prior[c])}<small>${ref.prior[c]==null?'':Math.round(HCP_SHARE[c]*100)+' % · '+dec(ref.spr[c],0)+' golpes'}</small></td><td class="${sgCls(ref.lvl[c],2)}"><b>${sgn2(ref.lvl[c])}</b></td></tr>`}).join('');
  const keys=[...BUCK_S.map((b,i)=>'app|'+i),...BUCK_G.map((b,i)=>'atg|'+i),...BUCK_P.map((b,i)=>'putt|'+i)];
  const drows=keys.map(k=>{const n=ref.cnt[k]||0;if(!n)return '';const d=ref.dev(k);return `<tr><th class="lft">${esc(refLabel(k))}</th><td>${n}</td><td class="${sgCls(d,2)}">${sgn2(d)}</td><td class="${sgCls(ref.val(k),2)}"><b>${sgn2(ref.val(k))}</b></td></tr>`}).join('');
  const hiTxt=ref.hi==null?'<b>Falta tu hándicap</b>: ponlo en Más (o actualízalo desde la RFEG) y la tabla tendrá punto de partida. Mientras, sale solo de tus vueltas.':`Jugar a tu hándicap (${dec(ref.hi)}) es perder unos <b>${dec(ref.extra)} golpes por vuelta</b> <span>contra ${proMe()==='PGA'?'el PGA':'la LPGA'}</span> <span>${ref.fromVc?'(calculado con el valor de campo y el slope de las barras de tus vueltas)':'(aprox.: hándicap + 3, hasta que haya vueltas con valor de campo y slope)'}.</span>`;
  return `<section class="card"><h2>De dónde sale «Tu tabla»</h2>
   <p class="lbl">${hiTxt} <span>Esa pérdida se reparte por áreas y se mezcla con lo que haces de verdad en ${esc(refLab())} (${ref.rounds} vueltas): ahora cuenta un ${w} % lo tuyo y un ${100-w} % tu hándicap.</span>${ref.rounds?'':' <span>Aún no tienes vueltas: la tabla sale entera de tu hándicap y se irá ajustando sola con cada vuelta que juegues.</span>'} <span>Por golpe, contra ${proMe()==='PGA'?'el PGA':'la LPGA'}:</span></p>
   <div class="tblw"><table class="sgtab tbt"><thead><tr><th class="lft">Área</th><th>Golpes</th><th>Tú real</th><th>Por hándicap<small>reparto · golpes/vuelta</small></th><th>Tu tabla</th></tr></thead><tbody>${rows}</tbody></table></div>
   ${drows?`<p class="lbl" style="margin-top:12px">Dentro de cada área, lo que cambia según la distancia sale de tus golpes (con pocos golpes, se acerca a 0):</p>
   <div class="tblw"><table class="sgtab tbt"><thead><tr><th class="lft">Golpe</th><th>Golpes</th><th>Ajuste</th><th>Tu tabla</th></tr></thead><tbody>${drows}</tbody></table></div>`:''}
   <p class="hint">Reparto por hándicap: salida 28 %, approach 40 %, juego corto 17 %, putt 15 %. No hay tablas públicas por hándicap; se basa en que, según los datos de Mark Broadie, unos dos tercios de lo que separa a un amateur de un profesional son golpes largos y el putt es la parte menor. Tus vueltas lo van corrigiendo: con 10 vueltas cuenta mitad y mitad; con 30, un 75 % lo tuyo.</p></section>`}
function tablasTab(rs){const lie=S.st.tbLie||'fairway',smp=tbSamples(rs),ref=buildRef();
  const lieTxt={tee:'Desde la salida (par 3: la distancia al green; par 4 y 5: la longitud del hoyo).',fairway:'Desde la calle (incluye el antegreen).',rough:'Desde el rough.',sand:'Desde el bunker (de green y de calle).',recovery:'Desde recuperación: árboles, sin golpe limpio a green.',green:'En el green, putts por distancia.'}[lie];
  return `<section class="card"><h2>Golpes esperados para embocar</h2>
   <p class="lbl">Cada vara es una tabla: desde aquí, ¿cuántos golpes se tarda de media en meterla? ${lieTxt}</p>
   <div class="seg tbl6">${seg('stTbLie',TB_LIES,lie)}</div>
   <div class="fld"><span>Tu tabla con</span><div class="seg trs">${seg('stRefN',[['10','Últimas 10'],['20','20'],['50','50'],['all','Todas']],S.st.refN||'20')}</div></div>
   ${tbTable(lie,smp,ref)}
   <p class="hint"><b>Tu tabla</b>: los golpes que te tocan desde ahí por tu hándicap y tu juego (ver abajo). Debajo, lo que de verdad hiciste en las vueltas del filtro. <b>Tú vs ${proMe()}</b>: golpes que ganas (+) o pierdes (−) desde ese sitio hasta embocar frente a ${proMe()==='PGA'?'un profesional del PGA':'una pro'}. Verde si ganas, rojo si pierdes.</p></section>
   ${tbExample(smp)}${tbRefCard()}
   <section class="card"><h2>De dónde sale cada tabla</h2>
   <p class="lbl"><b>PGA</b>: medias reales de millones de golpes del PGA Tour 2003–2010 (Mark Broadie, el que inventó los golpes ganados).</p>
   <p class="lbl"><b>LPGA (aprox.)</b>: no hay una tabla LPGA pública, así que es la del PGA con las distancias al 86 % (lo que pega el drive medio del LPGA frente al del PGA). Desde 150 m una pro juega como un PGA desde 129 m. En el green y muy cerca de él casi no cambia.</p>
   <p class="lbl"><b>Tu tabla</b>: ${proMe()==='PGA'?'el PGA (te valoras como caballero)':'la LPGA (te valoras como dama)'} más lo que te toca perder por tu hándicap, corregido con tus vueltas. Se crea sola con tu hándicap y tu sexo, y mejora con cada vuelta.</p></section>`}
function baseSel(base){return `<div class="fld"><span>Comparar con</span><div class="seg wide trs">${seg('stBase',BASES,base)}</div></div>`}
const STABS=[['res','Resumen'],['ent','Entrenar'],['juego','Tu juego'],['evo','Evolución'],['lm','Prácticas'],['dist','Distancias'],['tab','Tablas']];
/* «Tu juego» agrupa las cuatro áreas; dentro se elige cuál */
const JTABS=[['drv','Salida'],['app','Approach'],['atg','Corto'],['putt','Putt']];
const isJ=t=>JTABS.some(x=>x[0]===t);
const tabBar=t=>`<div class="stabs" role="tablist"><div class="seg">${seg('stTab',STABS,isJ(t)?'juego':t)}</div></div>${isJ(t)?`<div class="jtabs"><div class="seg wide">${seg('stTab',JTABS,t)}</div></div>`:''}`;
function vStats(){const t0=S.st.tab||'res';if(t0==='lm'&&typeof lmTab==='function'||t0==='dist'&&typeof diTab==='function')return `<header class="hd"><h1>Estadísticas</h1>${syncLine()}</header>${peekBar()}${tabBar(t0)}`+(t0==='lm'?lmTab():diTab());const st=S.st,base=st.base||'me',oneSel=!!(st.round&&st.round!=='all'&&roundsSrc()[st.round]),ctx=sgCtx(base),all=roundList(),rs=statRounds(),one=!!(st.round&&st.round!=='all'&&roundsSrc()[st.round]),A=analyze(rs,ctx),live=all.some(r=>r.type==='competicion'&&!r.done);
  const cids=[...new Set(all.map(r=>r.courseId))];const cname=id=>(S.courses[id]&&S.courses[id].name)||(all.find(r=>r.courseId===id)||{}).course||'Campo';
  const tab=st.tab||'res';
  const head=`<header class="hd"><h1>Estadísticas</h1>${syncLine()}</header>${peekBar()}
  ${tabBar(tab)}
  ${(()=>{const nL={'5':'Últimas 5','10':'Últimas 10','20':'Últimas 20',all:'Todas las vueltas'}[st.n]||'Últimas 10',tL={all:'',entreno:'Entreno',competicion:'Competición'}[st.type||'all'],cL=st.course&&st.course!=='all'?cname(st.course):'',bL=tab==='tab'||tab==='res'||tab==='ent'?'':(BASES.find(b=>b[0]===base)||[])[1];
   const sum=one?'Una vuelta: '+esc(fdate((roundsSrc()[st.round]||{}).date||'')):[nL,tL,cL].filter(Boolean).map(esc).join(' · ');
   return `<details class="flt"${S.st.fOpen?' open':''} data-flt><summary><span class="fsum">${sum}<small>${one?'':rs.length+(rs.length===1?' vuelta':' vueltas')+' · '}${A.holes} hoyos${bL?' · comparado con '+esc(String(bL).toLowerCase()):''}</small></span></summary>`})()}
  ${tab==='tab'||tab==='res'||tab==='ent'?'':baseSel(base)}<div class="seg">${seg('stN',[['5','Últimas 5'],['10','10'],['20','20'],['all','Todas']],st.n)}</div><div class="seg">${seg('stType',[['all','Todas'],['entreno','Entreno'],['competicion','Competición']],st.type)}</div>
  <select data-c="st.course" aria-label="Campo"><option value="all">Todos los campos</option>${cids.map(id=>`<option value="${esc(id)}" ${id===st.course?'selected':''}>${esc(cname(id))}</option>`).join('')}</select>
  <select data-c="st.round" aria-label="Vuelta"><option value="all">Todas las vueltas del filtro</option>${all.map(r=>`<option value="${esc(r.id)}" ${r.id===st.round?'selected':''}>${esc(fdate(r.date)+' · '+(r.name||r.course))}${r.done?'':' (en curso)'}</option>`).join('')}</select>
  <p class="hint">Golpes ganados calculados en ${A.shotsOk} de ${A.shotsN} golpes.</p></details>
  ${live?'<p class="note">Hay una vuelta de competición en curso: no entra en estos números hasta que la termines.</p>':''}`;
  if(!A.holes&&tab!=='tab')return head+`<section class="card"><p class="mut">No hay hoyos con este filtro todavía.</p>${all.length?'':'<p class="hint">Tu tabla de golpes esperados ya está hecha con tu hándicap: mírala en la pestaña <b>Tablas</b>. Se irá ajustando con cada vuelta.</p>'}</section>`;
  const p18=x=>x/A.holes*18,f18=v=>sgn(p18(v));
  const order=k=>{const i=S.bag.indexOf(k);return i<0?99:i},ord=(a,b)=>order(a)-order(b)||a.localeCompare(b);
  let body='';
  if(tab==='res'){
    const tot=A.holes?CATS.reduce((a,[c])=>a+A.sg[c],0)/A.holes*18:null;
    const pos=k=>{const ok=A.per.filter(p=>k==='tot'?p.tot!=null:true);const y=ok.filter(p=>(k==='tot'?p.tot:p.sg[k])>0).length;return[y,ok.length]};
    const best=A.shots.slice().sort((a,b)=>b.x.sg-a.x.sg).slice(0,3),worst=A.shots.slice().sort((a,b)=>a.x.sg-b.x.sg).slice(0,3);
    const fu=A.full;const ob=rs.map(roundTot).filter(t=>t.on);const obOn=ob.reduce((a,t)=>a+t.on,0),obOk=ob.reduce((a,t)=>a+t.ok,0),obD=ob.reduce((a,t)=>a+t.od,0);const k=A.kill,ktot=k.db+k.p5+k.three+k.chips+k.b150;
    const M=one?analyze(roundList().filter(x=>x.id!==rs[0].id&&!(x.type==='competicion'&&!x.done)),{k:K_FEM}):null;
    body=`${kpiCard(A,one,M)}${one?dayCard(rs[0]):entCard(rs)}<section class="card sgc"><div class="sgh"><div><p class="eyb">Golpes ganados</p><p class="lbl">${A.rounds===1?'1 vuelta':A.rounds+' vueltas'} · por 18 hoyos · ${BASE_L[base]}</p></div><div class="sgt"><b class="${sgCls(tot)}">${sgn(tot)}</b><small>total</small></div></div>
      <div class="bsel">${baseSel(base)}</div>${waterfallSvg(A,tot)}
      <p class="hint">Cada barra suma o resta desde la anterior hasta el total. Debajo: golpes medidos y, en vueltas de 9 o más hoyos, tu peor y tu mejor vuelta en esa área (cuanto más separadas, más irregular). ${base==='me'?(()=>{const R=ctx.ref;return `0 es lo que te toca por tu hándicap${R.hi!=null?' ('+dec(R.hi)+')':''} y tu juego en ${refLab()} («Tu tabla», en la pestaña Tablas): positivo, mejor de lo que te toca; negativo, peor.`})():''} Si un golpe no tiene distancia apuntada, se calcula junto con el anterior y se reparte entre los dos.</p></section>
     ${one?holeTable(rs[0],ctx):''}
     ${one?'':`<section class="card"><h2>Tendencia</h2><p class="lbl">Golpes ganados por vuelta ${BASE_L[base]}</p>${trendBlock(rs,A,base)}</section>
     <section class="card"><h2>Vueltas con golpes ganados positivos</h2><div class="kg">${[['tot','Total'],...CATS].map(([c,l])=>{const[y,n]=pos(c);const p=n?y/n:0;return `<div><small>${l}</small><b class="${!n?'':p>=.5?'pos':p>=.3?'mid':'neg'}">${n?Math.round(p*100)+' %':'–'}</b><span>${y}/${n}</span></div>`}).join('')}</div></section>`}
     <section class="card"><h2>Resultados</h2><div class="kg">
      <div><small>Media</small><b>${(()=>{const h=A.per.reduce((a,p)=>a+p.h,0);return h?dec(A.per.reduce((a,p)=>a+p.s,0)/h*18):'–'})()}</b><span>por 18</span></div>
      <div><small>Sobre par</small><b>${sgn(p18(A.vs))}</b><span>por 18</span></div>
      <div><small>Mejor – peor</small><b>${fu.length?Math.min(...fu.map(x=>x.s))+'–'+Math.max(...fu.map(x=>x.s)):'–'}</b><span>vueltas de 18</span></div>
      ${[3,4,5].map(p=>{const[n,s]=A.par[p];return `<div><small>Par ${p}</small><b>${n?dec(s/n,2):'–'}</b><span>${n} hoyos</span></div>`}).join('')}</div>
      <div class="kg k4">${[['bi','Birdies o mejor'],['pa','Pares'],['bo','Bogeys'],['db','Dobles o peor']].map(([kk,l])=>`<div><small>${l}</small><b class="r-${kk}">${dec(p18(A.res[kk]))}</b><span>por 18</span></div>`).join('')}</div></section>
     ${obOn?`<section class="card"><h2>Tus objetivos</h2>${row('Hoyos en objetivo o mejor',frac(obOk,obOn))}${row('Golpes respecto al objetivo, por 18 hoyos',`<span class="${obD<=0?'pos':'neg'}">${sgn(obD/obOn*18)}</span>`)}${row('Vueltas con objetivos',String(ob.length))}</section>`:''}
     <section class="card"><h2>Lo que más te cuesta</h2><p class="lbl">Por 18 hoyos</p>${row('Dobles bogeys o peor',dec(p18(k.db)))}${row('Bogeys en par 5',dec(p18(k.p5)))}${row('Tres putts',dec(p18(k.three)))}${row('Dos golpes de juego corto en un hoyo',dec(p18(k.chips)))}${row('Bogeys con approach desde menos de 150 m en regulación',dec(p18(k.b150)))}<div class="kv tot"><span>Total</span><b>${dec(p18(ktot))}</b></div></section>
     <section class="card"><h2>Mejores y peores golpes</h2>${A.shots.length?`<div class="bw"><div><p class="lbl">Mejores</p>${best.map(o=>shotCard(o,true)).join('')}</div><div><p class="lbl">Peores</p>${worst.map(o=>shotCard(o,false)).join('')}</div></div>`:'<p class="hint">Apunta las distancias a bandera para ver qué golpes ganan y cuáles pierden.</p>'}</section>`}
  else if(tab==='ent'){body=entTab(rs)}
  else if(tab==='evo'){body=evoTab(rs,base)}
  else if(tab==='tab'){body=tablasTab(rs)}
  else if(tab==='drv'){const D=A.drv,cl=Object.keys(D.clubs).sort(ord);
    body=`<section class="card"><div class="shot-h"><h2>Salida</h2><b class="big ${sgCls(A.sg.drive)}">${f18(A.sg.drive)}</b></div><p class="lbl">Golpes ganados por 18 hoyos en las salidas de par 4 y par 5</p>
      ${row('Calles',frac(D.fw,D.n))}${row('En juego',frac(D.inplay,D.n))}${row('Fallos graves (penalidad o recuperación)',frac(D.big,D.n))}${row('Fallos a la izquierda',frac(D.l,D.n))}${row('Fallos a la derecha',frac(D.r,D.n))}</section>${teeDispCard(rs)}
     <section class="card"><h2>Por palo</h2>${cl.length?`<div class="scroll"><table class="st"><thead><tr><th>Palo</th><th>Salidas</th><th>Calle</th><th>GG / golpe</th><th>Fallos</th></tr></thead><tbody>${cl.map(c=>{const C=D.clubs[c];return `<tr><td><b>${esc(clubLab(c))}</b></td><td>${C.n}</td><td>${pct(C.fw,C.n)}</td><td class="${sgCls(C.sgN?C.sg/C.sgN:null,2)}">${C.sgN?sg2(C.sg/C.sgN):'–'}</td><td>${miniRose(C.m)}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="hint">Apunta el palo de salida.</p>'}${cl.length?MR_NOTE:''}</section>
     <section class="card"><h2>Distancia de salida</h2><p class="lbl">Metros del hoyo menos la distancia del segundo golpe. Barra: del 25 % al 75 % de tus salidas; raya: la mediana.</p>${distBars(D.clubs,ord)}</section>`}
  else if(tab==='app'){const P=A.app,cl=Object.keys(P.clubs).sort(ord);
    body=`<section class="card"><div class="shot-h"><h2>Approach</h2><b class="big ${sgCls(A.sg.app)}">${f18(A.sg.app)}</b></div><p class="lbl">Golpes ganados por 18 hoyos en golpes a green desde más de ${ATG_M} m (incluye salidas de par 3)</p>
      ${row('Greens en regulación',frac(P.gY,P.gN))}${row('Dentro de 3 m',frac(P.in3,P.n))}${row('Dentro de 10 m',frac(P.in10,P.n))}</section>${dispCard(rs,'app')}
     <section class="card"><h2>Según la distancia de salida</h2><div class="scroll"><table class="st"><thead><tr><th>${UNITS==='yd'?'Yardas':'Metros'}</th><th>Golpes</th><th>Green</th><th>GG / golpe</th><th>Cercanía</th></tr></thead><tbody>${BUCK_S.map((b,i)=>{const B=P.buck[i];return B.n?`<tr><td>${b[2]}</td><td>${B.n}</td><td>${pct(B.g,B.n)}</td><td class="${sgCls(B.sgN?B.sg/B.sgN:null,2)}">${B.sgN?sg2(B.sg/B.sgN):'–'}</td><td>${B.prox.length?dec(median(B.prox))+' '+MG:'–'}</td></tr>`:''}).join('')}</tbody></table></div><p class="hint">Cercanía: mediana de la distancia a bandera donde queda la bola.</p></section>
     <section class="card"><h2>Dónde fallas</h2><div class="bigrose">${miniRose(P.m)}</div><p class="hint">Centro: green. Arriba: largo. Cada casilla, % de tus approach.</p></section>
     <section class="card"><h2>Por palo</h2>${cl.length?`<div class="scroll"><table class="st"><thead><tr><th>Palo</th><th>Golpes</th><th>Green</th><th>GG / golpe</th><th>Fallos</th></tr></thead><tbody>${cl.map(c=>{const C=P.clubs[c];return `<tr><td><b>${esc(clubLab(c))}</b></td><td>${C.n}</td><td>${pct(C.g,C.n)}</td><td class="${sgCls(C.sgN?C.sg/C.sgN:null,2)}">${C.sgN?sg2(C.sg/C.sgN):'–'}</td><td>${miniRose(C.m)}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="hint">Apunta palo y distancia.</p>'}${cl.length?MR_NOTE:''}</section>
     <section class="card"><h2>Distancias por palo</h2><p class="lbl">Distancia a bandera de los golpes que acabaron en green (sin slope).</p>${distBars(P.clubs,ord)}</section>
     <section class="card"><h2>Distancia real por palo (GPS)</h2><p class="lbl">Metros entre donde pegaste y donde quedó la bola, en los golpes marcados con «aquí». Al green, si no tocaste «Bola en green», se calcula con el primer putt: cuenta si marcaste dónde quedó en el green o si ese putt es de 6 m o menos. Sin golpes con penalidad.</p>${Object.keys(A.real).length?distBars(A.real,ord):'<p class="hint">Marca cada golpe con el botón «aquí» en la barra del hoyo y aquí verás cuánto haces con cada palo.</p>'}</section>`}
  else if(tab==='atg'){const G=A.atg;
    body=`<section class="card"><div class="shot-h"><h2>Juego corto</h2><b class="big ${sgCls(A.sg.atg)}">${f18(A.sg.atg)}</b></div><p class="lbl">Golpes ganados por 18 hoyos desde ${ATG_M} m o menos fuera del green</p>
      ${row('Up & down',frac(G.ud,G.udN))}${row('Desde bunker',frac(G.ss,G.ssN))}</section>${dispCard(rs,'atg')}
     <section class="card"><h2>Según desde dónde</h2><div class="scroll"><table class="st"><thead><tr><th>Desde</th><th>Golpes</th><th>Cercanía</th><th>GG / golpe</th><th>Sin green</th></tr></thead><tbody>${['fairway','rough','sand','recovery'].map(l=>{const L=G.lie[l];return L?`<tr><td>${LIE_L[l]}</td><td>${L.n}</td><td>${L.prox.length?dec(L.prox.reduce((a,b)=>a+b,0)/L.prox.length)+' m':'–'}</td><td class="${sgCls(L.sgN?L.sg/L.sgN:null,2)}">${L.sgN?sg2(L.sg/L.sgN):'–'}</td><td>${pct(L.miss,L.n)}</td></tr>`:''}).join('')||'<tr><td colspan="5" class="mut">Sin golpes de juego corto.</td></tr>'}</tbody></table></div><p class="hint">Cercanía: media de lo que dejas a bandera cuando coges green.</p></section>
     <section class="card"><h2>Según la distancia</h2><div class="scroll"><table class="st"><thead><tr><th>${UNITS==='yd'?'Yardas':'Metros'}</th><th>Golpes</th><th>Cercanía</th><th>GG / golpe</th></tr></thead><tbody>${BUCK_G.map((b,i)=>{const B=G.buck[i];return B.n?`<tr><td>${b[2]}</td><td>${B.n}</td><td>${B.prox.length?dec(median(B.prox))+' '+MG:'–'}</td><td class="${sgCls(B.sgN?B.sg/B.sgN:null,2)}">${B.sgN?sg2(B.sg/B.sgN):'–'}</td></tr>`:''}).join('')}</tbody></table></div></section>`}
  else body=puttTab(A,ctx,p18);
  if(tab==='tab'||tab==='ent')return head+foldHints(body);
  return head+foldHints(body)+`<details class="more foot"><summary>Cómo se calcula</summary><p class="hint">${{tour:'Referencia: PGA Tour 2003–2010 (Mark Broadie).',fem:'Referencia aproximada: tabla del PGA Tour (Broadie) con las distancias reducidas al 86 %, la relación entre el drive medio del LPGA y del PGA Tour en 2025. Putts: misma tabla.',me:`Referencia: tu tabla. Es ${proMe()==='PGA'?'el PGA':'la LPGA (aprox.)'} más lo que te toca perder por tu hándicap en cada campo y barras (valor de campo y slope), corregido con tus vueltas. Si juegas a tu hándicap, sale 0; si mejoras tu hándicap ese día, positivo.`}[base]} Juego corto: desde ${ATG_M} m o menos a bandera.</p></details>`;
}
/* Las explicaciones largas de cada tarjeta se pliegan bajo «Cómo se lee» para que se vean primero los números */
function foldHints(html){return html.replace(/<p class="hint">([\s\S]*?)<\/p>/g,(m,t)=>t.replace(/<[^>]+>/g,'').length>150?`<details class="more"><summary>Cómo se lee</summary><p class="hint">${t}</p></details>`:m)}

function vMas(){const cs=courseList();
  return `<header class="hd"><h1>Más</h1>${syncLine()}</header>
  <section class="card"><h2>Apariencia</h2><div class="seg">${seg('theme',[['club','Club (verde)'],['sol','Sol (claro)']],themeNow())}</div><p class="hint">El modo sol se lee mejor a pleno sol. También lo cambias con el botón del sol en cada hoyo.</p></section>
  <section class="card"><h2>Unidades e idioma</h2><div class="two"><div class="fld"><span>Distancias</span><div class="seg wide">${seg('profUnits',[['m','Metros'],['yd','Yardas']],UNITS)}</div></div>
   <div class="fld"><span>Idioma</span><div class="seg wide notr">${seg('profLang',[['es','🇪🇸 Español'],['en','🇬🇧 English']],LANG)}</div></div></div>
   <p class="hint">${UNITS==='yd'?'Yardas; en el green, pies.':'Metros, también en el green.'} Cada persona elige las suyas: los datos se guardan igual y se pueden cambiar cuando quieras.</p></section>
  ${usersCard()}
  <section class="card" id="liveCard">${liveCardHtml()}</section>
  <section class="card"><h2>Tu hándicap</h2><p class="lbl">Se usa para calcular el hándicap de juego de cada barra con la fórmula de la RFEG. Si eres hándicap plus, escribe + delante.</p>
   <div class="two"><label class="fld"><span>Hándicap exacto</span><input class="in" inputmode="decimal" id="profHi" value="${esc(fmtHi(S.prof.hi))}" placeholder="p. ej. 8,4"></label>
   <div class="fld"><span>Valoración</span><div class="seg wide">${seg('profSex',[['F','Damas'],['M','Caballeros']],S.prof.sex)}</div></div>
</div>
   ${S.pctEdit||S.prof.pct!==100?`<div class="fld"><span>Porcentaje del hándicap de juego</span><div class="seg">${seg('profPct',[['100','100 %'],['95','95 %'],['90','90 %'],['85','85 %'],['75','75 %']],String(S.prof.pct))}</div><small class="hint">Solo para competiciones que juegan con un porcentaje (por ejemplo, 95 % en individual). Para jugar normal, 100 %.</small></div>`
     :'<p class="hint">Hándicap de juego al 100 %. <button class="lnk" data-a="pctEdit">Cambiar para una competición</button></p>'}
   ${typeof hiRfegHtml==='function'?hiRfegHtml():''}</section>
  ${typeof reqCard==='function'?reqCard():''}
  <section class="card" id="crsCard"><div class="shot-h"><h2>Campos</h2><span class="row"><button class="btn pri sm" data-a="osmOpen">+ Del mapa</button><button class="btn sm" data-a="cpRfOpen">+ RFEG</button><button class="btn sm" data-a="newCourse">+ A mano</button>${typeof isAdmin==='function'&&isAdmin()?'<button class="btn sm" data-a="gkOpen">+ GolfKit</button>':''}</span></div>
  ${cs.length?`<ul class="cl">${cs.map(c=>`<li><button class="ri" data-a="editCourse" data-id="${esc(c.id)}"><span class="ri-c"><b>${esc(c.name)}</b><small>${c.club?esc(c.club)+' · ':''}par ${(c.holes||[]).reduce((a,h)=>a+(+(h&&h.par)||0),0)||'–'} · ${esc((c.tees||[]).map(t=>t.name).join(', '))}${c.source==='rfeg'?' · RFEG':''}${typeof catHas==='function'&&catHas(c.id)&&!canEditCat(c.id)?' · de '+esc(ownerName(c.id)):''}</small>${typeof hasPrivate==='function'&&hasPrivate(c)?'<span class="tag st-play">Tus cambios sin proponer</span>':''}</span>${gpsTag(c)}<span class="tees">${(c.tees||[]).map(t=>`<i style="background:${teeCol(t)}"></i>`).join('')}</span></button></li>`).join('')}</ul>`:'<p class="mut">Aún no hay campos.</p>'}</section>
  ${typeof booksCard==='function'?booksCard():''}
  <section class="card"><h2>Tu bolsa</h2><p class="lbl">Palos separados por comas, en el orden en que quieres verlos al apuntar.</p><input class="in left" id="bagIn" value="${esc(S.bag.map(clubLab).join(', '))}" aria-label="Palos"><p class="hint">Dr = driver · M3 = madera 3 · Hí4 = híbrido 4 · H7 = hierro 7 · PW = pitching · 52° = wedge de 52 grados.</p><div class="row"><button class="btn" data-a="saveBag">Guardar bolsa</button></div></section>
  ${typeof lmCard==='function'?lmCard():''}
  ${typeof wxCard==='function'?wxCard():''}
  <section class="card"><h2>Exportar</h2><p class="lbl">CSV con punto y coma y coma decimal, listo para Excel o Power BI. La copia completa sirve para restaurar.</p>
   <div class="row"><button class="btn" data-a="exp" data-v="golpes">Golpes (CSV)</button><button class="btn" data-a="exp" data-v="hoyos">Hoyos (CSV)</button><button class="btn" data-a="exp" data-v="json">Copia completa</button><label class="btn file">Restaurar copia<input type="file" accept=".json,application/json" id="impJson"></label></div><p class="hint">${copyLine()}</p></section>
  <section class="card"><h2>Tu cuenta</h2><p class="lbl">Tus vueltas se guardan en tu cuenta privada y se sincronizan entre el móvil y el ordenador.</p><div class="row"><button class="btn" data-a="logout">Cerrar sesión</button></div></section>
  <section class="card"><h2>Modo competición</h2><p>En una vuelta de competición la app oculta las casillas de slope, no mete la vuelta en las estadísticas hasta que la terminas y no te recomienda nada. Apuntar tus golpes y consultar la hoja de días anteriores es lo mismo que llevar tu hoja de papel.</p></section>`}

function vEdit(){const E=S.edit,N=E.n;
  const sum=f=>range(1,N).reduce((a,n)=>a+(num(f(n-1))||0),0);
  return `<header class="hd"><button class="btn ghost sm" data-a="cancelEdit">‹ Más</button><h1>${E.isNew?'Nuevo campo':'Editar campo'}</h1></header>
  ${typeof campoBanner==='function'?campoBanner(E):''}
  ${(()=>{const c=!E.isNew&&S.courses[E.id];if(!c)return '<section class="card"><h2>Greenes para el GPS</h2><p class="lbl">Guarda el campo y vuelve a abrirlo para marcar los greenes en el mapa.</p></section>';const{k,N}=greensDone(c);
    return `<section class="card gcard"><div class="shot-h"><h2>Greenes para el GPS</h2>${gpsTag(c)}</div><p class="lbl">${k>=N?'Están todos marcados: el GPS da distancias en todos los hoyos.':k?`Faltan ${N-k} de ${N}. El mapa se abre en el primer hoyo sin marcar.`:'Aún no hay ninguno. Toca el centro de cada green en el mapa satélite (unos 10 minutos, se hace una vez y sirve para todas las cuentas).'}</p><div class="row"><button class="btn ${k>=N?'':'pri'}" data-a="mapOpen" data-c="${esc(c.id)}">${k>=N?'Revisar en el mapa':'Marcar en el mapa'}</button></div></section>`})()}
  <section class="card"><label class="fld"><span>Nombre</span><input class="in left" data-ef="name" value="${esc(E.name)}" placeholder="Nombre del campo"></label>
   <div class="fld"><span>Hoyos</span><div class="seg">${seg('setN',[['9','9'],['18','18']],String(N))}</div></div>
   ${N===18?`<div class="fld"><span>Del 10 al 18, ¿los mismos greenes que del 1 al 9?</span><div class="seg">${seg('setS9',[['1','Sí (9 hoyos dos vueltas)'],['0','No']],E.same9?'1':'0')}</div></div>`:''}</section>
  ${HAS_AI?'':tjCard(E)}${HAS_AI?'':'<!--'}<section class="card"><h2>Leer la tarjeta de una foto</h2><p class="lbl">Haz una foto a la tarjeta (si viene en dos caras, sube las dos) y Claude rellena par, hándicap y metros de cada barra. Revísalo antes de guardar.</p>
   <div class="row"><label class="btn pri file ${E.busy?'busy':''}">${E.busy?'Leyendo la tarjeta…':'Elegir fotos'}<input type="file" accept="image/jpeg,image/png,image/webp" multiple id="cardImg" ${E.busy?'disabled':''}></label></div>${E.msg?`<p class="note">${esc(E.msg)}</p>`:''}</section>${HAS_AI?'':'-->'}
  <section class="card"><div class="shot-h"><h2>Barras</h2><button class="btn sm" data-a="addTee">+ Barras</button></div>
   <div class="teeed">${E.tees.map((t,j)=>{const rv=(x,k)=>esc(((t.rating||{})[x]||{})[k]??'');return `<div class="te"><button class="tdot" data-a="teeColPick" data-i="${j}" style="background:${teeCol(t)}" aria-label="Elegir el color de las barras" aria-expanded="${E.colPick===j}"></button><input class="in left" data-ef="tee.${j}.name" value="${esc(t.name)}" placeholder="Color de las barras"><button class="x" data-a="delTee" data-i="${j}" aria-label="Quitar barras">×</button></div>${E.colPick===j?`<div class="tcols" role="group" aria-label="Color de las barras">${TEE_PICK.map(([l,c])=>`<button class="tsw" data-a="teeColSet" data-i="${j}" data-v="${c}" style="background:${c}" aria-label="${l}" aria-pressed="${teeCol(t)===c}"></button>`).join('')}<button class="btn sm" data-a="teeColSet" data-i="${j}" data-v="">Según el nombre</button></div>`:''}
    <div class="rt"><label class="mini"><input class="in" inputmode="decimal" data-ef="tee.${j}.r.F.vc" value="${rv('F','vc')}"><span>Vc damas</span></label><label class="mini"><input class="in" inputmode="numeric" data-ef="tee.${j}.r.F.vs" value="${rv('F','vs')}"><span>Vs damas</span></label><label class="mini"><input class="in" inputmode="decimal" data-ef="tee.${j}.r.M.vc" value="${rv('M','vc')}"><span>Vc caballeros</span></label><label class="mini"><input class="in" inputmode="numeric" data-ef="tee.${j}.r.M.vs" value="${rv('M','vs')}"><span>Vs caballeros</span></label></div>`}).join('')||'<p class="mut">Añade al menos unas barras para tener los metros.</p>'}</div></section>
  <section class="card"><h2>Hoyos</h2><p class="lbl">Si la tarjeta da hándicap de damas y de caballeros, usa el tuyo.</p><div class="scroll"><table class="ed"><thead><tr><th>Hoyo</th><th>Par</th><th>Hcp</th>${E.tees.map(t=>`<th>${esc(t.name||'—')}</th>`).join('')}</tr></thead>
   <tbody>${range(1,N).map(n=>{const h=E.holes[n-1]||{};return `<tr><th>${n}</th><td><input class="in" inputmode="numeric" data-ef="hole.${n-1}.par" value="${esc(h.par??'')}" aria-label="Par hoyo ${n}"></td><td><input class="in" inputmode="numeric" data-ef="hole.${n-1}.hcp" value="${esc(h.hcp??'')}" aria-label="Hándicap hoyo ${n}"></td>${E.tees.map((t,j)=>`<td><input class="in" inputmode="numeric" data-ef="tee.${j}.m.${n-1}" value="${esc(uIn((t.m||[])[n-1]))}" aria-label="Metros hoyo ${n}"></td>`).join('')}</tr>`}).join('')}</tbody>
   <tfoot><tr><th></th><td>${sum(i=>(E.holes[i]||{}).par)||''}</td><td></td>${E.tees.map(t=>`<td>${uIn(sum(i=>(t.m||[])[i]))||''}</td>`).join('')}</tr></tfoot></table></div></section>
  <div class="hnav">${E.isNew||(typeof catHas==='function'&&catHas(E.id)&&!canEditCat(E.id))?'<span></span>':'<button class="btn danger" data-a="askDelCourse">Borrar campo</button>'}<button class="btn pri" data-a="saveCourse">Guardar campo</button></div>`}
/* El filtro de Estadísticas recuerda si lo dejaste abierto */
document.addEventListener('toggle',e=>{const t=e.target;if(t&&t.matches&&t.matches('details[data-flt]'))S.st.fOpen=t.open},true);

/* ---------- Putt: en tres partes, curva de embocados y putts largos ---------- */
const PUTT_G=[['Embocar','menos de 3 m',[0,1,2]],['Media distancia','3–8 m',[3,4]],['Aproximar','más de 8 m',[5,6]]];
const PUTT_MID=[0.6,1.5,2.5,4,6.5,10,15];
/* % que se mete según tu tabla: con putts de menos de 8 m casi nunca hay tres putts, así que golpes esperados ≈ 2 − % embocados */
const refMake=(d,ctx)=>{if(d>8)return null;const e=expStrokes('green',d,(ctx&&ctx.k)||1);return e==null?null:Math.max(0,Math.min(1,2-e))};
function puttTab(A,ctx,p18){const T=A.pt,B=T.buck,pc=(a,b)=>b?Math.round(a/b*100)+' %':'–';
  const G=PUTT_G.map(([l,r,ix])=>{let n=0,y=0,sg=0;ix.forEach(i=>{n+=B[i].n;y+=B[i].y;sg+=B[i].sg});return{l,r,n,y,sg:p18(sg)}});
  const worst=G.filter(g=>g.n>=3).sort((a,b)=>a.sg-b.sg)[0];
  const say=!worst?'Aún hay pocos putts para sacar conclusiones.':worst.sg>-0.05?'Ganas golpes o estás a la par en todas las distancias.':`Donde más pierdes: <b>${worst.l.toLowerCase()}</b> (${worst.r}), ${sgn(worst.sg)} por vuelta. Metes ${worst.y} de ${worst.n}.`;
  const head=`<section class="card"><div class="shot-h"><h2>Putt</h2><b class="big ${sgCls(A.sg.putt)}">${sgn(p18(A.sg.putt))}</b></div>
   <p class="lbl">Golpes ganados por vuelta en el green · ${dec(p18(T.n))} putts y ${dec(p18(T.three))} tres putts por vuelta</p>
   <div class="kg">${G.map(g=>`<div><small>${g.l}</small><b class="${g.n?sgCls(g.sg):''}">${g.n?sgn(g.sg):'–'}</b><span>${g.r}</span><em>${g.n?g.y+' de '+g.n:'sin putts'}</em></div>`).join('')}</div>
   <p class="pinsight">${say}</p></section>`;
  /* Curva: % metido por distancia, con la marca de tu tabla */
  const W=340,H=168,L=8,R=8,top=22,bot=38,cols=B.map((b,i)=>({i,lab:BUCK_P[i][2],n:b.n,y:b.y,p:b.n?b.y/b.n:null,ref:refMake(PUTT_MID[i],ctx)}));
  const cw=(W-L-R)/cols.length,yy=v=>top+(H-top-bot)*(1-v);
  const bars=cols.map((c,k)=>{const x=L+k*cw,bw=cw*.56,bx=x+(cw-bw)/2,cls=c.p==null?'':c.ref==null?(B[c.i].sg>=0?'pu':'pd'):Math.abs(c.p-c.ref)<.03?'pz':c.p>c.ref?'pu':'pd';
    return `${c.p!=null?`<rect class="${cls}" x="${bx.toFixed(1)}" y="${Math.min(yy(c.p),H-bot-3).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3,H-bot-yy(c.p)).toFixed(1)}" rx="2"/><text class="pv" x="${(x+cw/2).toFixed(1)}" y="${(yy(c.p)-5).toFixed(1)}">${Math.round(c.p*100)}</text>`:''}${c.ref!=null?`<line class="pr" x1="${(x+cw*.12).toFixed(1)}" x2="${(x+cw*.88).toFixed(1)}" y1="${yy(c.ref).toFixed(1)}" y2="${yy(c.ref).toFixed(1)}"/>`:''}
     <text class="pl" x="${(x+cw/2).toFixed(1)}" y="${H-bot+15}">${esc(c.lab)}</text><text class="pn2" x="${(x+cw/2).toFixed(1)}" y="${H-bot+28}">${c.n?c.n:''}</text>`}).join('');
  const curve=`<section class="card"><h2>Cuántos metes</h2><p class="lbl">% embocado según la distancia (${MG}). La raya es lo que te toca por tu tabla.</p>
   <svg class="pcurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Porcentaje de putts embocados por distancia">${bars}<line class="pb0" x1="${L}" x2="${W-R}" y1="${H-bot}" y2="${H-bot}"/></svg>
   <p class="hint">Azul: metes más que la raya; naranja: menos; dorado: lo mismo. Debajo, cuántos putts hay en cada distancia.</p></section>`;
  /* Putts largos: dónde dejas el primero */
  const Lg=T.lag,in1=Lg.left.filter(v=>v<=1).length;
  const lag=`<section class="card"><h2>Putts largos</h2><p class="lbl">Primeros putts de más de 8 ${MG}: lo que importa es dejarla cerca.</p>
   ${Lg.n?`<div class="kg k4">${[['Putts',String(Lg.n),''],['Dejas a',dec(median(Lg.left))+' '+MG,'mediana'],['Dentro de 1 '+MG,pc(in1,Lg.n),in1+' de '+Lg.n],['Tres putts',pc(Lg.three,Lg.n),Lg.three+' de '+Lg.n]].map(([a,b,c])=>`<div><small>${a}</small><b>${b}</b>${c?`<span>${c}</span>`:''}</div>`).join('')}</div>`:'<p class="mut">Aún no hay primeros putts de más de 8 m con este filtro.</p>'}</section>`;
  const det=`<section class="card"><details class="more"><summary>Detalle por distancia</summary><div class="scroll"><table class="st"><thead><tr><th>${UNITS==='yd'?'Pies':'Metros'}</th><th>Putts</th><th>Metes</th><th>GG / vuelta</th><th>3 putts</th></tr></thead><tbody>
   ${B.map((b,i)=>b.n?`<tr><td>${BUCK_P[i][2]}</td><td>${b.n}</td><td>${pc(b.y,b.n)}</td><td class="${sgCls(p18(b.sg))}">${sgn(p18(b.sg))}</td><td>${b.first?pc(b.three,b.first):'–'}</td></tr>`:'').join('')}</tbody></table></div>
   <p class="hint">3 putts: de los hoyos en que el primer putt fue de esa distancia.</p></details></section>`;
  return head+curve+lag+det}
