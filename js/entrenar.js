/* ---------- Qué entrenar ----------
   Cada golpe se compara con lo que haría una jugadora del nivel objetivo (tu hándicap, 2 golpes menos, scratch o una pro)
   en esa misma situación: tipo de golpe, desde dónde y a qué distancia. Se suman los golpes perdidos por vuelta en cada
   situación y se ordenan: arriba, lo que más golpes te cuesta. Para ordenar se encogen hacia 0 las situaciones con pocos
   golpes (peso de 5), para que una mala tarde con 2 golpes no salga la primera. */
const ENT_T=[['hcp','Tu hándicap'],['m2','2 golpes menos'],['s0','Scratch'],['pro','Pro']];
const ENT_LIE={tee:'salida',fairway:'calle',rough:'rough',sand:'bunker',recovery:'recuperación'};
const BUCK_C=[[0,10,'0–10 m'],[10,ATG_M+.01,'10–30 m']];
const ENT_K=5,ENT_MIN=4;
function entHi(t){const hi=curHi(roundList());if(t==='pro')return null;if(t==='s0')return 0;if(hi==null)return undefined;return t==='m2'?Math.round((hi-2)*10)/10:hi}
function entCtx(rs,t){if(t==='pro')return{k:kMe()};const hi=entHi(t);if(hi===undefined)return{k:kMe(),noHi:true};return{k:kMe(),ref:buildRef(rs,{hi,pure:true}),hi}}
function entTargetLab(t,c){if(t==='pro')return proMe()==='PGA'?'un pro del PGA Tour':'una pro (LPGA aprox.)';if(c&&c.noHi)return 'una pro (no tengo tu hándicap)';
  const hi=c&&c.hi!=null?c.hi:entHi(t);const h=hi<0?'+'+dec(-hi):dec(hi),J=S.prof&&S.prof.sex==='M'?'un jugador':'una jugadora';return t==='s0'?J+' scratch (hándicap 0)':t==='m2'?J+' de hándicap '+h:J+' de tu hándicap ('+h+')'}
function entKey(x){if(x.cat==='drive')return 'drive';if(x.d==null)return null;if(x.cat==='putt')return 'putt|'+bucket(BUCK_P,x.d);
  const lg=x.lie==='fringe'?'fairway':x.lie;
  if(x.cat==='app')return 'app|'+lg+'|'+bucket(BUCK_S,x.d);
  if(lg==='sand')return 'atg|sand|0';return 'atg|'+(lg==='recovery'?'rough':lg==='tee'?'fairway':lg)+'|'+bucket(BUCK_C,x.d)}
function entLab(k){const [c,l,b]=k.split('|');if(c==='drive')return 'Salidas de par 4 y 5';if(c==='putt')return 'Putts de '+BUCK_P[+l][2];
  if(c==='app')return l==='tee'?'Salida de par 3 de '+BUCK_S[+b][2]:'Approach '+BUCK_S[+b][2]+' desde '+ENT_LIE[l];
  return l==='sand'?'Bunker de green':'Juego corto '+BUCK_C[+b][2]+' desde '+ENT_LIE[l]}
function entItems(rs,t){const ctx=entCtx(rs,t),M={};let holes=0;
  rs.forEach((r,ri)=>{if(ctx.ref&&ctx.ref.setRound)ctx.ref.setRound(r);
    for(const n of r.list){const h=r.holes[n];if(!holePlayed(h))continue;holes++;const info=r.info[n-1]||{par:4};
      holeSG(h,info,ctx).seq.forEach(x=>{if(x.sg==null)return;const k=entKey(x);if(!k)return;
        const o=M[k]||(M[k]={k,n:0,sg:0,rec:[0,0],old:[0,0],g:0,prox:[],in:0,fw:0,big:0});o.n++;o.sg+=x.sg;(ri<5?o.rec:o.old)[0]+=x.sg;(ri<5?o.rec:o.old)[1]++;
        const onG=x.endLie==='green'||x.endLie==='holed';if(onG)o.g++;if(x.cat!=='drive'&&x.cat!=='putt'&&onG&&x.endD!=null)o.prox.push(x.endD);if(x.putt&&!x.next)o.in++;
        if(x.cat==='drive'){if(x.s.miss==='O')o.fw++;if(x.pen||(x.next&&x.next.lie==='recovery'))o.big++}})}});
  if(ctx.ref&&ctx.ref.setRound)ctx.ref.setRound(null);
  const R=holes/18,it=Object.values(M).map(o=>Object.assign(o,{v:R?o.sg/R:0,per:o.sg/o.n,rank:R?o.sg/R*o.n/(o.n+ENT_K):0}));
  it.sort((a,b)=>a.rank-b.rank);return{it,R,holes,ctx,rounds:rs.length}}
function entExtra(o){const c=o.k.split('|')[0],p=(a,b)=>b?Math.round(a/b*100)+' %':'–';
  if(c==='drive')return 'calles '+p(o.fw,o.n)+' · fallos graves '+p(o.big,o.n);
  if(c==='putt')return 'embocas '+p(o.in,o.n);
  if(c==='app')return 'green '+p(o.g,o.n)+(o.prox.length?' · deja a '+dec(median(o.prox))+' '+MG:'');
  return o.prox.length?'deja a '+dec(median(o.prox))+' '+MG+(o.g<o.n?' · sin green '+p(o.n-o.g,o.n):''):''}
/* Tendencia: tus 5 últimas vueltas frente a las anteriores del filtro, en golpes por golpe */
function entTrend(o){const [a,na]=o.rec,[b,nb]=o.old;if(na<ENT_MIN||nb<ENT_MIN)return '';const d=a/na-b/nb;
  if(Math.abs(d)<.04)return '<span class="etr">= igual que antes</span>';return d>0?'<span class="etr pos">↗ mejorando en tus 5 últimas</span>':'<span class="etr neg">↘ peor en tus 5 últimas</span>'}
/* Ejercicio para cada situación, con un objetivo que se puede contar */
function entDrill(o){const [c,l,b]=o.k.split('|'),i=+l,j=+b;
  if(c==='drive'){const big=o.n&&o.big/o.n>=.12;return big?{t:'Lo caro son los fallos graves (penalidad o recuperación). En el campo de prácticas, marca una calle de 30 m y juega 14 salidas con tu rutina, cada una a un hoyo distinto y con el palo que usarías.',o:'12 de 14 dentro, sin ninguna fuera por el lado peligroso.'}
    :{t:'Marca una calle de 30 m entre dos banderas y juega 14 salidas con tu rutina completa, cambiando de objetivo en cada bola.',o:'10 de 14 dentro de la calle.'}}
  if(c==='putt'){if(i<=1)return{t:'Reloj: 4 bolas alrededor del hoyo a 1 m, luego a 1,5 m y a 2 m. Si fallas una, vuelves a empezar.',o:'12 seguidas.'};
    if(i<=3)return{t:'Escalera: 5 putts desde 2, 3 y 4 m, con la rutina de la vuelta en cada uno.',o:'7 embocados de 15 y ninguno corto.'};
    if(i<=4)return{t:'Desde 5, 6 y 7 m, 5 putts de cada distancia buscando dejarla como mucho a medio metro pasado.',o:'4 embocados de 15 y ninguno a más de 1 m.'};
    return{t:'Putt largo: 5 bolas desde 10, 15 y 20 m a una zona de 1 m alrededor del hoyo.',o:'13 de 15 dentro de 1 m (ningún tres putts).'}}
  if(c==='atg'){if(l==='sand')return{t:'Bunker de green: 10 bolas a una bandera cercana y 10 a una lejana, cambiando de posición cada vez.',o:'18 de 20 fuera y 10 dentro de 3 m.'};
    if(j===0)return{t:'Chips desde '+(l==='rough'?'el rough':'el antegreen')+' a 3 banderas distintas, 10 bolas a cada una, eligiendo dónde bota antes de pegar.',o:'21 de 30 dentro de 1,5 m.'};
    return{t:'Pitches a 15, 20 y 25 m desde '+(l==='rough'?'rough':'calle')+', 10 bolas a cada distancia y cambiando de bandera.',o:'mediana a bandera de menos de 3 m.'}}
  const tgt=[{t:'Wedges a 50, 70 y 90 m, 5 bolas a cada distancia, sin repetir dos seguidas.',o:'mediana a bandera de menos de 6 m.'},
    {t:'Tres distancias (110, 125 y 140 m), 5 bolas cada una, cambiando de palo y de objetivo en cada bola.',o:'9 de 15 en green.'},
    {t:'Hierros largos e híbridos a 160, 175 y 190 m hacia un green de unos 25 m de ancho.',o:'6 de 15 en green y 12 a menos de 15 m.'},
    {t:'Maderas e híbridos de más de 200 m hacia una zona de 30 m de ancho delante del green.',o:'10 de 15 dentro de la zona.'}][j]||{t:'',o:''};
  const from=l==='rough'?' Pégalas desde rough (o con la bola hundida en hierba alta en el campo corto).':l==='sand'?' Desde bunker de calle: bola primero y sin pasarte de palo.':l==='recovery'?' Practica también salidas por debajo de ramas hacia la calle.':'';
  return{t:tgt.t,f:from.trim(),o:tgt.o}}
function entLi(o,k,show){const d=entDrill(o);return `<li class="ent-i"><div class="ent-h"><span class="tn">${k+1}</span><span class="tt"><b>${esc(entLab(o.k))}</b><small>${o.n} golpes${entExtra(o)?' · '+esc(entExtra(o)).replace(/ %/g,'&nbsp;%'):''}</small></span><b class="tv ${sgCls(o.v)}">${sgn(o.v)}</b></div>
  ${show?`<p class="ent-d"><span>${esc(d.t)}</span>${d.f?' <span>'+esc(d.f)+'</span>':''}</p><p class="ent-o"><b>Objetivo:</b> ${esc(d.o)}</p>`:''}${entTrend(o)}</li>`}
function entTab(rs){const t=S.st.ent||'hcp',E=entItems(rs,t),lab=entTargetLab(t,E.ctx);
  const ok=E.it.filter(o=>o.n>=ENT_MIN),bad=ok.filter(o=>o.v<-.05).slice(0,3),good=ok.slice().reverse().filter(o=>o.v>.05&&!bad.includes(o)).slice(0,2);
  const loss=E.it.reduce((a,o)=>a+o.v,0);
  return `<section class="card ent"><h2>Qué entrenar</h2><div class="fld"><span>Comparar con</span><div class="seg wide trs">${seg('stEnt',ENT_T,t)}</div></div>
   <p class="lbl">Golpes por vuelta frente a ${esc(lab)}, en estas ${E.rounds} vueltas (${E.holes} hoyos). En total: <b class="${sgCls(loss)}">${sgn(loss)}</b> por vuelta.</p>
   ${bad.length?`<p class="eyb">Tus prioridades</p><ol class="tl ent-l">${bad.map((o,k)=>entLi(o,k,true)).join('')}</ol>`:`<p class="mut">No pierdes golpes en ninguna situación con datos suficientes frente a ${esc(lab)}. Prueba con un objetivo más exigente.</p>`}
   ${good.length?`<p class="eyb">Lo que ya tienes</p><ol class="tl ok ent-l">${good.map((o,k)=>entLi(o,k,false)).join('')}</ol>`:''}
   <p class="hint">Cada ejercicio tiene un objetivo que se puede contar: apunta cuántas consigues cada día. Si una prioridad mejora, verás «mejorando» cuando haya golpes suficientes en tus 5 últimas vueltas.</p></section>
   <section class="card"><h2>Todas las situaciones</h2><p class="lbl">Ordenadas de más a menos golpes perdidos por vuelta</p><div class="scroll"><table class="st ent-t"><thead><tr><th>Situación</th><th>Golpes</th><th>Por vuelta</th><th>Por golpe</th></tr></thead><tbody>
   ${E.it.map(o=>`<tr class="${o.n<ENT_MIN?'few':''}"><td>${esc(entLab(o.k))}</td><td>${o.n}</td><td class="${sgCls(o.v)}">${sgn(o.v)}</td><td class="${sgCls(o.per,2)}">${sg2(o.per)}</td></tr>`).join('')||'<tr><td colspan="4" class="mut">Sin golpes con distancia.</td></tr>'}
   </tbody></table></div><p class="hint">En gris, situaciones con menos de ${ENT_MIN} golpes: todavía poco fiables. Para ordenar se tiene en cuenta cuántos golpes hay, por eso una situación con pocos golpes puede salir por debajo de otra que pierde algo menos.</p></section>
   <p class="hint foot"><span>Cómo se calcula: cada golpe se compara con lo que haría ${esc(lab)} desde ese mismo sitio y distancia.</span> ${t==='pro'||E.ctx.noHi?'':'<span>Lo que pierde '+(S.prof&&S.prof.sex==='M'?'un jugador':'una jugadora')+' de ese hándicap frente '+(S.prof&&S.prof.sex==='M'?'al':'a la')+' pro sale del valor de campo y el slope de cada vuelta, repartido por áreas como en «Tu tabla» (salida 28 %, approach 40 %, juego corto 17 %, putt 15 %).</span> '}<span>Los ejercicios son orientativos: si tienes entrenador, enséñale esta lista.</span></p>`}
/* Resumen: las 3 primeras, con enlace al plan */
function entCard(rs){const t=S.st.ent||'hcp',E=entItems(rs,t),bad=E.it.filter(o=>o.n>=ENT_MIN&&o.v<-.05).slice(0,3);if(!bad.length)return '';
  return `<section class="card train"><h2>Qué entrenar</h2><p class="lbl">Donde más golpes pierdes por vuelta frente a ${esc(entTargetLab(t,E.ctx))}.</p><ol class="tl ent-l">${bad.map((o,k)=>entLi(o,k,false)).join('')}</ol>
   <button class="btn ghost" data-a="stTab" data-v="ent">Ver ejercicios y todas las situaciones ›</button></section>`}
