/* ---------- Diseñar un golpe en el mapa ----------
   Eliges desde dónde pegas (tu posición, la salida o un punto que arrastras), a dónde apuntas y el palo, y se dibuja dónde
   suelen quedar tus bolas con ese palo: un óvalo con 2 de cada 3 golpes y otro, más claro, con 9 de cada 10.
   Los datos salen, por este orden: tus golpes en el campo con ese palo (dispersión respecto a donde apuntabas), tus prácticas
   con launch monitor (las 20 últimas sesiones), o, si no hay bastantes, una estimación por tu hándicap. Distancias: x = metros a la derecha (+) o
   izquierda (−) de la línea de tiro; y = metros recorridos a lo largo de ella. */
const PL_MIN=6,PL_K90=2.15/1.48;
const PL_SRC={campo:'En el campo',prac:'Prácticas',est:'Estimado'};
function plCourse(club){if(typeof dispShots!=='function')return[];
  const eq=typeof wxEq==='function';return dispShots(roundList()).filter(p=>p.club===club&&p.d0>30&&!p.s.nd&&!p.s.ns&&lieAt(p.r.holes[p.n].shots,p.i)!=='recovery').map(p=>{const y=p.d0+p.y;return{x:p.x,y:eq?wxDay(club,wxEq(wxHoleCond(p.r,p.n),club,y)):y}})}
/* Prácticas: cada golpe equalizado con el tiempo de su sesión y llevado a las condiciones de hoy */
function plPrac(club,m){const out=[],eq=typeof wxEq==='function';for(const s of lmList().slice(0,20))for(const x of s.shots){if(x.l||lmCode(x.c)!==club)continue;const y=m==='ca'||x.to==null?x.ca:x.to;out.push({x:x.la||0,y:eq?wxDay(club,y*wxF(s.wx,club,x.ca)):y})}return out}
/* Línea con el tiempo de ahora y cuánto cambia la distancia */
function plWx(r,n){if(typeof wxToday!=='function'||!wxOn())return '';let w=wxToday();
  if(!w){const me=myLL(),g=greenPts(r,n);wxFetchNow(me||(g&&g.c)||wxCourseLL(S.courses[r.courseId]));const R=wxRef();return `<p class="hint">Distancias de un día a ${dec(R.T,0)} °C y ${R.el} m (aún sin el tiempo de hoy).</p>`}
  const p=wxPct(w);return `<p class="hint"><span>Hoy:</span> <span class="notr">${esc(wxTxt(w,true))}</span> · <b>${p>=0?'+':'−'}${dec(Math.abs(p))} %</b> <span>de distancia frente a ${dec(wxRef().T,0)} °C y ${wxRef().el} m; ya está en las distancias.</span></p>`}
function plMed(P){const q=(a,p)=>{const b=a.slice().sort((x,y)=>x-y),i=(b.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return b[lo]+(b[hi]-b[lo])*(i-lo)};return{x:q(P.map(p=>p.x),.5),y:q(P.map(p=>p.y),.5)}}
/* Estimación por hándicap: desviación lateral y de largo como porcentaje de la distancia */
function plEst(club){const h0=S.prof&&S.prof.hi!=null?+S.prof.hi:typeof curHi==='function'?curHi(roundList()):null,hi=Math.max(-4,Math.min(36,h0!=null&&Number.isFinite(h0)?h0:18)),D=clubM(club),sx=D*(.035+.003*hi),sy=D*(.045+.003*hi);
  return sy>=sx?{mx:0,my:D,a:1.48*sy,b:1.48*sx,ang:Math.PI/2}:{mx:0,my:D,a:1.48*sx,b:1.48*sy,ang:0}}
function plModel(club,src,m){const C=plCourse(club),Pr=typeof lmCode==='function'?plPrac(club,m):[];
  const avail={campo:C.length,prac:Pr.length,est:1};let s=src;
  if(s==='campo'&&C.length<PL_MIN||s==='prac'&&Pr.length<PL_MIN||!s||s==='auto')s=C.length>=PL_MIN?'campo':Pr.length>=PL_MIN?'prac':'est';
  if(s==='est')return{src:s,avail,P:[],E:plEst(club),med:{x:0,y:clubM(club)}};
  const P=s==='campo'?C:Pr;return{src:s,avail,P,E:ellipse(P),med:plMed(P)}}
/* Palo cuya distancia mediana se parece más a la del golpe */
function plBest(D,src,m){let best=null,bd=1e9;for(const c of S.bag){if(c==='P'||c==='Pt')continue;const M=plModel(c,src,m),v=M.med.y;if(!v)continue;const df=Math.abs(v-D);if(df<bd){bd=df;best=c}}return best||S.bag[0]}
function plInit(r,n,g,me){const t=teeOf(r,n),near=me&&g.c&&hav(me,g.c)<650;const from=near?me:t||null,to=pinLL(r,n)||g.c||null;
  MAP.plan={n,from,to,club:null,auto:true,src:'auto',m:'to'};if(from&&to)MAP.plan.club=plBest(hav(from,to),'auto','to')}
function planTap(ll){const P=MAP.plan;if(!P)return;if(!P.from)P.from=ll;else P.to=ll;if(P.auto&&P.from&&P.to)P.club=plBest(hav(P.from,P.to),P.src,P.m);mapPaint()}
function planAct(a,d){const P=MAP.plan;if(!P)return;const me=myLL();
  if(a==='mapPlClub'){P.club=d.v;P.auto=false}else if(a==='mapPlSrc')P.src=d.v;else if(a==='mapPlM')P.m=d.v;
  else if(a==='mapPlMe'){if(me)P.from=me}else if(a==='mapPlTee'){const r=mapR(),t=r&&teeOf(r,MAP.n);if(t)P.from=t}
  else if(a==='mapPlAuto'){P.auto=true;if(P.from&&P.to)P.club=plBest(hav(P.from,P.to),P.src,P.m)}
  mapPaint()}
function planInfo(r,n,g,me){if(!MAP.plan||MAP.plan.n!==n)plInit(r,n,g,me);const P=MAP.plan,K=uK(),U=uL(),R=v=>Math.round(v*K);
  if(!P.from)return `<p>Toca en el mapa <b>desde dónde pegas</b> y luego <b>a dónde apuntas</b>.</p>`;
  if(!P.to)return `<p>Ahora toca <b>a dónde apuntas</b>.</p>`;
  const D=hav(P.from,P.to),M=plModel(P.club,P.src,P.m),E=M.E;
  const clubs=S.bag.filter(c=>c!=='P'&&c!=='Pt').map(c=>`<button data-a="mapPlClub" data-v="${esc(c)}" aria-pressed="${c===P.club}">${esc(clubLab(c))}</button>`).join('');
  const srcB=['campo','prac','est'].filter(k=>k==='est'||M.avail[k]>=PL_MIN).map(k=>`<button data-a="mapPlSrc" data-v="${k}" aria-pressed="${M.src===k}">${PL_SRC[k]}${k!=='est'?' ('+M.avail[k]+')':''}</button>`).join('');
  const en=LANG==='en',ctr=M.med.y,dl=ctr-D,cn=esc(clubLab(P.club)),mx=R(Math.abs(M.med.x));
  /* Ancho y largo del óvalo de 2 de cada 3, medidos a lo largo y a lo ancho de la línea de tiro */
  const ext=E?{x:2*Math.sqrt((E.a*Math.cos(E.ang))**2+(E.b*Math.sin(E.ang))**2),y:2*Math.sqrt((E.a*Math.sin(E.ang))**2+(E.b*Math.cos(E.ang))**2)}:null;
  /* Frases montadas ya en el idioma de la app (llevan números y palos dentro) */
  const side=Math.abs(M.med.x)<1.5?'':en?` and ${mx} ${U} ${M.med.x>0?'right':'left'}`:` y ${mx} ${U} a la ${M.med.x>0?'derecha':'izquierda'}`;
  const fit=Math.abs(dl)<5?(en?'The distance suits the club.':'La distancia encaja con el palo.'):dl<0?(en?`With this club you come up about <b>${R(-dl)} ${U} short</b> of the target.`:`Con este palo te quedas unos <b>${R(-dl)} ${U} corta</b> del punto.`):(en?`With this club you go about <b>${R(dl)} ${U}</b> past the target.`:`Con este palo te pasas unos <b>${R(dl)} ${U}</b> del punto.`);
  const head=en?`Shot of <b>${R(D)} ${U}</b>. With ${cn} your ball usually finishes at <b>${R(ctr)} ${U}</b>${side}. ${fit}`:`Golpe de <b>${R(D)} ${U}</b>. Con ${cn} tu bola suele quedar a <b>${R(ctr)} ${U}</b>${side}. ${fit}`;
  const oval=ext?(en?`Strong oval: 2 out of 3 shots (${R(ext.x)} × ${R(ext.y)} ${U}); light: 9 out of 10.`:`Óvalo fuerte: 2 de cada 3 golpes (${R(ext.x)} × ${R(ext.y)} ${U}); claro: 9 de cada 10.`):'';
  return `<p class="notr">${head}</p>
   ${ext?`<p class="hint"><span class="notr">${oval}</span> <span>${M.src==='est'?'Estimado por tu hándicap hasta que haya golpes tuyos con ese palo.':M.src==='prac'?'Con tus prácticas (en esterilla suele salir algo más recto).':'Con tus golpes en el campo.'}</span></p>`:''}
   ${plWx(r,n)}<div class="seg mseg trs plclubs">${clubs}</div>
   <div class="mrow"><div class="seg">${srcB}</div>${M.src==='prac'?`<div class="seg">${[['to','Total'],['ca','Carry']].map(([v,l])=>`<button data-a="mapPlM" data-v="${v}" aria-pressed="${P.m===v}">${l}</button>`).join('')}</div>`:''}</div>
   <div class="mrow">${me?'<button class="btn sm" data-a="mapPlMe">Pegar desde mi posición</button>':''}${teeOf(r,n)?'<button class="btn sm" data-a="mapPlTee">Desde la salida</button>':''}${P.auto?'':'<button class="btn sm" data-a="mapPlAuto">Elegir palo por la distancia</button>'}</div>
   <p class="hint">Toca el mapa para cambiar a dónde apuntas; arrastra los puntos para moverlos.</p>`}
function planDraw(r,n){const P=MAP.plan;if(!P||P.n!==n||!P.from||!window.L)return;
  const from=P.from,mk=(ll,cls,txt,k)=>{const m=L.marker(ll,{icon:L.divIcon({className:'mk drag '+cls,html:txt,iconSize:[30,30],iconAnchor:[15,15]}),draggable:true,keyboard:false,autoPan:true}).addTo(MAP.lay);
    m.on('dragend',e=>{const p=e.target.getLatLng();P[k]=[p.lat,p.lng];if(P.auto&&P.from&&P.to)P.club=plBest(hav(P.from,P.to),P.src,P.m);mapPaint()});return m};
  mk(from,'mk-plf','●','from');if(!P.to)return;
  const v=toXY(from,P.to),Lh=Math.hypot(v[0],v[1])||1,u=[v[0]/Lh,v[1]/Lh],rt=[u[1],-u[0]],at=(x,y)=>fromXY(from,u[0]*y+rt[0]*x,u[1]*y+rt[1]*x);
  L.polyline([from,P.to],{color:'#fff',weight:2,dashArray:'6 6',opacity:.9,interactive:false}).addTo(MAP.lay);
  const M=plModel(P.club,P.src,P.m),E=M.E;let outer=[];
  if(E){const ring=k=>{const pts=[];for(let i=0;i<=48;i++){const t=i/48*2*Math.PI,ex=E.a*k*Math.cos(t),ey=E.b*k*Math.sin(t),c=Math.cos(E.ang),s=Math.sin(E.ang);pts.push(at(E.mx+ex*c-ey*s,E.my+ex*s+ey*c))}return pts};
    outer=ring(PL_K90);L.polygon(outer,{color:'#ffd23f',weight:1,opacity:.7,fillColor:'#ffd23f',fillOpacity:.12,interactive:false}).addTo(MAP.lay);
    L.polygon(ring(1),{color:'#ffd23f',weight:2,fillColor:'#ffd23f',fillOpacity:.28,interactive:false}).addTo(MAP.lay)}
  M.P.slice(-80).forEach(p=>L.circleMarker(at(p.x,p.y),{radius:2.5,weight:0,fillColor:'#fff',fillOpacity:.75,interactive:false}).addTo(MAP.lay));
  const c=at(M.med.x,M.med.y);L.polyline([from,c],{color:'#ffd23f',weight:2,opacity:.85,interactive:false}).addTo(MAP.lay);
  L.marker(c,{icon:L.divIcon({className:'mk mk-plc',html:esc(clubLab(P.club)),iconSize:[34,22],iconAnchor:[17,11]}),interactive:false,keyboard:false}).addTo(MAP.lay);
  mk(P.to,'mk-plt','◎','to');
  /* Encuadrar el golpe entero (salida, objetivo y óvalo) cuando cambia algo, sin pelearse con el zoom de la jugadora */
  /* Encuadre solo la primera vez que el golpe tiene origen y destino; después el zoom y la posición son los que tú dejes */
  if(!P.fitted&&typeof frame==='function'){P.fitted=true;MAP.m.invalidateSize({pan:false});MAP.follow=false;frame([at(0,-15),P.to,...outer.filter((_,i)=>i%6===0),...(E?[at(E.mx,E.my+Math.max(E.a,E.b)*PL_K90*1.35)]:[])],true)}}
