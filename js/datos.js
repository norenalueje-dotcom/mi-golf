// Mi golf · Forma de los datos (vueltas, campos, hoyos)
'use strict';
/* ---------- data shape ---------- */
function normHole(h){if(!h||typeof h!=='object')h={};
  h.pin=h.pin&&typeof h.pin==='object'?h.pin:{d:null,l:null,s:''};
  h.wind=h.wind&&typeof h.wind==='object'?h.wind:{f:null,dir:''};
  h.shots=Array.isArray(h.shots)?h.shots.filter(x=>x&&typeof x==='object'):[];
  if(!h.shots.length)h.shots.push({});
  h.putts=Array.isArray(h.putts)?h.putts.filter(p=>p==='TI'||typeof p==='number'):[];
  if(typeof h.score!=='number')h.score=null;if(typeof h.obj!=='number')delete h.obj;if(typeof h.plan!=='string')delete h.plan;return h}
function normRound(r){if(!r||!Array.isArray(r.list)||!Array.isArray(r.info))return null;
  r.holes=r.holes&&typeof r.holes==='object'?r.holes:{};for(const k in r.holes)r.holes[k]=normHole(r.holes[k]);if(typeof r.name!=='string'||!r.name.trim())delete r.name;return r}
const rName=r=>r.name||r.course;
const hasDist=s=>s.e!=null||s.es!=null||s.b!=null||s.bs!=null;
const hasData=s=>!!(s.club||s.miss||hasDist(s)||s.pen||s.bunker);
const pens=h=>h.shots.reduce((a,s)=>a+(s.pen?1:0),0);
const autoScore=h=>{const n=h.shots.filter(hasData).length+pens(h)+h.putts.length;return n||null};
const score=h=>h?(h.score!=null?h.score:autoScore(h)):null;
const holePlayed=h=>score(h)!=null;
/* Un hoyo cuenta en el total solo cuando está terminado: lo marcas tú, metes un tap-in o embocas desde fuera, o la vuelta está terminada.
   Hoyos de antes de existir esta marca: cuentan si tienen putts apuntados. */
function holeDone(r,n){const h=r&&r.holes[n];if(!h||!holePlayed(h))return false;if(h.done===true||h.score!=null||r.done)return true;if(h.done===false)return false;return h.putts.length>0||h.shots.some(s=>s.holed)}
const roundStarted=r=>!!(r&&(r.startedAt||r.done||r.list.some(n=>holePlayed(r.holes[n]))));
const roundState=r=>r.done?'Terminada':roundStarted(r)?'En juego':'Preparada';
const ensureHole=(r,n)=>(r.holes[n]=normHole(r.holes[n]));
const roundList=()=>Object.values(typeof roundsSrc==='function'?roundsSrc():S.rounds).filter(r=>r&&Array.isArray(r.list)).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(b.createdAt||0)-(a.createdAt||0));
const courseList=()=>Object.values(S.courses).filter(c=>c&&c.name).sort((a,b)=>String(a.name).localeCompare(String(b.name),'es'));
function roundTot(r){let n=0,sc=0,par=0,putts=0,pts=null,on=0,od=0,ok=0;const sm=strokesMap(r);for(const k of r.list){const h=r.holes[k];if(!holeDone(r,k))continue;n++;const s=score(h),p=(r.info[k-1]||{par:4}).par||4;sc+=s;par+=p;putts+=h.putts.length;if(sm)pts=(pts||0)+ptsOf(s,p,sm[k]);if(h.obj!=null){on++;od+=s-h.obj;if(s<=h.obj)ok++}}return{n,score:sc,vs:n?sc-par:null,putts,pts,on,od,ok}}
const fmtPar=v=>v==null?'–':v===0?'par':(v>0?'+':'')+v;
const scCls=d=>d==null||!Number.isFinite(d)?'':d<=-2?'eg':d===-1?'bi':d===0?'pa':d===1?'bo':d===2?'db':'tb';
const scName=d=>({'-3':'Albatros','-2':'Eagle','-1':'Birdie','0':'Par','1':'Bogey','2':'Doble bogey','3':'Triple bogey'})[d]??(d>3?'+'+d:'');
const pinTxt=p=>{if(!p||(p.d==null&&p.l==null&&!p.s))return '';const side=p.s==='C'||p.l===0?'C':(p.l!=null?String(p.l).replace('.',','):'')+(p.s||'');return (p.d!=null?String(p.d).replace('.',','):'–')+(side?' '+side:'')};
const windTxt=w=>{if(!w||(w.f==null&&!w.dir))return '';if(w.f===0)return '0';return (w.f!=null?fmtF(w.f):'')+(w.dir?' '+ARROW[OPP[w.dir]]:'')};
const PEN_T={ob:'Out',agua:'Agua',inj:'Injugable'};const PEN_S={ob:' OB',agua:' Agua',inj:' Inj'};
const missSym=s=>(s.miss==='O'?'O':s.miss==='F'?'Calle':s.miss?ARROW[s.miss]||'':'')+(s.bunker?' B':'')+(s.pen?(PEN_S[s.penT]||' +1'):'');
const dd=(a,b)=>a==null&&b==null?'':(a!=null?String(a):'–')+(b!=null?'/'+b:'');
const puttTxt=p=>p==='TI'?'T.I.':UNITS==='yd'?Math.round(p*FT)+' ft':String(p).replace('.',LANG==='en'?'.':',')+' m';
const puttShort=p=>p==='TI'?'T.I.':UNITS==='yd'?String(Math.round(p*FT)):String(p).replace('.',LANG==='en'?'.':',');
const parseHi=v=>{const t=String(v??'').trim();if(!t)return null;const n=num(t.replace(/^\+/,''));if(n==null)return null;return t.startsWith('+')?-Math.abs(n):n};
const fmtHi=h=>h==null?'':h<0?'+'+String(-h).replace('.',','):String(h).replace('.',',');
const fmtHj=h=>h==null?'':h<0?'+'+(-h):String(h);
const teeRating=(t,sex)=>t&&t.rating&&t.rating[sex]&&t.rating[sex].vc!=null&&t.rating[sex].vs!=null?t.rating[sex]:null;
function playHcp(hi,rt,par,nh,pct){if(hi==null||!rt)return null;const v=nh===9?hi*rt.vs/226+(rt.vc/2-par):hi*rt.vs/113+(rt.vc-par);return Math.round(v*(pct||100)/100)}
function strokesMap(r){if(r.hj==null)return null;const hs=r.list.map(n=>({n,h:+((r.info[n-1]||{}).hcp)||99})).sort((a,b)=>a.h-b.h);const N=hs.length,m={},k=Math.abs(r.hj),base=Math.floor(k/N),ex=k%N;
  hs.forEach((x,i)=>{m[x.n]=r.hj>=0?base+(i<ex?1:0):-(base+(i>=N-ex?1:0))});return m}
const ptsOf=(s,par,st)=>s==null||st==null?null:Math.max(0,2+par+st-s);
function normCourse(c){if(!c||typeof c!=='object'||!c.name)return null;c.holes=Array.isArray(c.holes)?c.holes.map(h=>h&&typeof h==='object'?h:{}):[];
  c.tees=Array.isArray(c.tees)?c.tees.filter(t=>t&&t.name).map(t=>({...t,m:Array.isArray(t.m)?t.m:[],rating:t.rating&&typeof t.rating==='object'?t.rating:{}})):[];return c}
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
