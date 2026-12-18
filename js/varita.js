/* ---------- Varita: reconocer el green en la foto de satélite a partir de un toque ----------
   Se leen los píxeles de la foto (zoom 19, unos 0,2 m por píxel) alrededor del toque y se «rellena» la zona de color parecido,
   como la varita mágica de un editor de fotos. El green es más liso y de color más uniforme que el antegreen y la calle;
   se prueban tolerancias crecientes y se elige la última antes de que la zona se «escape» de golpe (a la calle o al rough).
   Con la zona: centro (su centro de masas), entrada y fondo (sus extremos en la dirección de juego) y medidas del green. */
const VZ=19,VT=256;
function vPx(ll,z){const s=VT*2**z,x=(ll[1]+180)/360*s,sin=Math.sin(ll[0]*Math.PI/180),y=(.5-Math.log((1+sin)/(1-sin))/(4*Math.PI))*s;return[x,y]}
function vLL(px,z){const s=VT*2**z,lon=px[0]/s*360-180,n=Math.PI-2*Math.PI*px[1]/s;return[180/Math.PI*Math.atan(.5*(Math.exp(n)-Math.exp(-n))),lon]}
function vTileUrl(z,x,y){const k=typeof mapBaseKey==='function'?(MAP.baseK||mapBaseKey()):'esri';return (k==='pnoa'?PNOA:ESRI).replace('{z}',z).replace('{x}',x).replace('{y}',y)}
function vImg(url){return new Promise((ok,ko)=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>ok(im);im.onerror=()=>ko(new Error('tile'));im.src=url})}
async function vPixels(ll){const p=vPx(ll,VZ),tx=Math.floor(p[0]/VT),ty=Math.floor(p[1]/VT),N=3,cv=document.createElement('canvas');cv.width=cv.height=N*VT;const cx=cv.getContext('2d',{willReadFrequently:true});
  const jobs=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)jobs.push(vImg(vTileUrl(VZ,tx+i,ty+j)).then(im=>cx.drawImage(im,(i+1)*VT,(j+1)*VT)));
  await Promise.all(jobs);const data=cx.getImageData(0,0,N*VT,N*VT).data;/* lanza si la foto no deja leer sus píxeles */
  return{data,W:N*VT,ox:(tx-1)*VT,oy:(ty-1)*VT,sx:Math.round(p[0]-(tx-1)*VT),sy:Math.round(p[1]-(ty-1)*VT)}}
function vDetect(P,mpp){const {data,W,sx,sy}=P,n=W*W;
  /* suavizado 3×3 (las rayas del corte de césped no deben partir la zona) y paso a luminancia + croma */
  const Y=new Float32Array(n),U=new Float32Array(n),V=new Float32Array(n);
  for(let y=1;y<W-1;y++)for(let x=1;x<W-1;x++){let r=0,g=0,b=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const k=((y+dy)*W+x+dx)*4;r+=data[k];g+=data[k+1];b+=data[k+2]}r/=9;g/=9;b/=9;
    const i=y*W+x;Y[i]=.299*r+.587*g+.114*b;U[i]=b-Y[i];V[i]=r-Y[i]}
  let mY=0,mU=0,mV=0,c=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const i=(sy+dy)*W+sx+dx;mY+=Y[i];mU+=U[i];mV+=V[i];c++}mY/=c;mU/=c;mV/=c;
  const dist=i=>Math.sqrt(.45*(Y[i]-mY)**2+(U[i]-mU)**2+(V[i]-mV)**2);
  const Rmax=Math.round(32/mpp),maxA=Math.round(1300/(mpp*mpp)),minA=Math.round(120/(mpp*mpp));
  const grow=t=>{const seen=new Uint8Array(n),st=[sy*W+sx];seen[st[0]]=1;let a=0,hit=false;
    while(st.length){const i=st.pop();a++;if(a>maxA){hit=true;break}const x=i%W,y=(i-x)/W;
      if((x-sx)**2+(y-sy)**2>Rmax*Rmax){hit=true;continue}
      for(const j of [i-1,i+1,i-W,i+W]){if(j<0||j>=n||seen[j])continue;const jx=j%W;if(jx===0||jx===W-1)continue;if(dist(j)<=t){seen[j]=1;st.push(j)}}}
    return{seen,a,hit}};
  let best=null,prev=null;
  for(let t=5;t<=36;t+=1.5){const g=grow(t);if(g.hit||(prev&&prev.a>minA&&g.a>prev.a*1.35))break;prev=g;if(g.a>=minA)best=g}
  if(!best)return null;
  /* rellenar agujeros (la bandera, una mancha) */
  const m=best.seen,out=new Uint8Array(n),st=[];for(let x=0;x<W;x++){st.push(x,(W-1)*W+x)}for(let y=0;y<W;y++){st.push(y*W,y*W+W-1)}
  while(st.length){const i=st.pop();if(out[i]||m[i])continue;out[i]=1;const x=i%W;if(x>0)st.push(i-1);if(x<W-1)st.push(i+1);if(i>=W)st.push(i-W);if(i<n-W)st.push(i+W)}
  /* quitar ~1 m de borde (el antegreen se cuela en el contorno) */
  const er=Math.max(1,Math.round(1/mpp));for(let k=0;k<er;k++){const add=[];for(let i=W;i<n-W;i++)if(!out[i]&&(out[i-1]||out[i+1]||out[i-W]||out[i+W]))add.push(i);add.forEach(i=>out[i]=1)}
  const pts=[];let cx=0,cy=0;for(let i=0;i<n;i++)if(!out[i]){const x=i%W,y=(i-x)/W;cx+=x;cy+=y;pts.push(i)}
  if(pts.length<minA/3)return null;cx/=pts.length;cy/=pts.length;return{pts,cx,cy,W,area:pts.length*mpp*mpp}}
/* Extremos de la zona a lo largo de un eje (x a la derecha, y hacia abajo, en píxeles) */
function vExtent(R,ax){let lo=1e9,hi=-1e9,plo=1e9,phi=-1e9;const W=R.W;for(const i of R.pts){const x=i%W,y=(i-x)/W,dx=x-R.cx,dy=y-R.cy,a=dx*ax[0]+dy*ax[1],p=-dx*ax[1]+dy*ax[0];if(a<lo)lo=a;if(a>hi)hi=a;if(p<plo)plo=p;if(p>phi)phi=p}return{lo,hi,plo,phi}}
function vHull(R,P){const W=R.W,ps=[];const step=Math.max(1,Math.floor(R.pts.length/4000));for(let k=0;k<R.pts.length;k+=step){const i=R.pts[k];ps.push([i%W,Math.floor(i/W)])}
  ps.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
  for(const p of ps){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(let k=ps.length-1;k>=0;k--){const p=ps[k];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  const h=lo.slice(0,-1).concat(up.slice(0,-1));return h.map(p=>vLL([p[0]+P.ox,p[1]+P.oy],VZ))}
/* Desde dónde se juega el green: el giro del dogleg si lo hay; si no, la salida si está marcada; si no, el green del hoyo anterior (la salida suele estar al lado). */
function vFrom(r,n){const g=greenPts(r,n)||{};if(g.v)return g.v;if(g.t)return g.t;const t=teeOf(r,n);if(t)return t;const L=r.list,i=L.indexOf(n),pv=L[(i-1+L.length)%L.length],gp=greenPts(r,pv);return gp&&gp.c||null}
async function greenWand(r,n,ll){let P;try{P=await vPixels(ll)}catch(e){return{err:'No puedo leer los píxeles de esta foto. Prueba con la otra capa (PNOA / Esri) o marca entrada y fondo a mano.'}}
  const mpp=156543.03392*Math.cos(ll[0]*Math.PI/180)/2**VZ,R=vDetect(P,mpp);
  if(!R)return{err:'No he reconocido el green en ese punto (sombras o colores muy parecidos alrededor). Toca más en el centro o marca entrada y fondo a mano.'};
  const cLL=vLL([R.cx+P.ox,R.cy+P.oy],VZ),from=vFrom(r,n);let ax;
  if(from){const a=vPx(from,VZ),b=[R.cx+P.ox,R.cy+P.oy],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);ax=L>5?[dx/L,dy/L]:null}
  if(!ax){/* sin dirección: eje largo del green */let sxx=0,syy=0,sxy=0;for(const i of R.pts){const x=i%R.W-R.cx,y=Math.floor(i/R.W)-R.cy;sxx+=x*x;syy+=y*y;sxy+=x*y}const th=.5*Math.atan2(2*sxy,sxx-syy);ax=[Math.cos(th),Math.sin(th)]}
  const e=vExtent(R,ax),f=vLL([R.cx+ax[0]*e.lo+P.ox,R.cy+ax[1]*e.lo+P.oy],VZ),b=vLL([R.cx+ax[0]*e.hi+P.ox,R.cy+ax[1]*e.hi+P.oy],VZ);
  return{c:cLL,f,b,d:Math.round((e.hi-e.lo)*mpp),w:Math.round((e.phi-e.plo)*mpp),area:Math.round(R.area),hull:vHull(R,P),dirOk:!!from}}
/* Guarda lo reconocido en el campo (centro, entrada, fondo y medidas) */
function wandSave(r,n,W){const c=courseOf(r);if(!c)return;setGreenPt(r,n,'c',W.c);setGreenPt(r,n,'f',W.f);setGreenPt(r,n,'b',W.b);
  const g=c.gps[gpsN(c,n,'dm')];if(!g)return;g.dm=[W.d,W.w];g.auto=1;c.updatedAt=Date.now();c._dirty=true;queueSave('courses',c.id,300)}
