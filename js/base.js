// Mi golf · Utilidades comunes y estado
'use strict';
const app=document.getElementById('app'),tabsEl=document.getElementById('tabs'),toastEl=document.getElementById('toast'),modal=document.getElementById('modal');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const pad=n=>String(n).padStart(2,'0');
const todayIso=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
/* Idioma (es / en) y unidades (m / yd): se eligen en Más; se recuerdan en este dispositivo y en la cuenta */
let LANG=(()=>{try{const v=localStorage.getItem('golf:lang');if(v==='es'||v==='en')return v}catch(e){}return /^es\b/i.test(navigator.language||'es')?'es':'en'})();
let UNITS=(()=>{try{const v=localStorage.getItem('golf:units');if(v==='m'||v==='yd')return v}catch(e){}return LANG==='en'&&/US|LR|MM/.test(navigator.language||'')?'yd':'m'})();
/* Unidades: todo se guarda en metros. uIn: metros → lo que se escribe en pantalla; uOut: lo escrito → metros.
   MG marca «metros de green» (en yardas se enseñan en pies). */
const YD=1.0936133,FT=3.2808399,MG='m\u2060';
const uK=()=>UNITS==='yd'?YD:1;
const uIn=m=>m==null||m===''||!Number.isFinite(+m)?'':UNITS==='yd'?Math.round(+m*YD):m;
const uOut=v=>v==null?null:UNITS==='yd'?Math.round(v/YD*10)/10:v;
const uInG=m=>m==null||m===''||!Number.isFinite(+m)?'':UNITS==='yd'?Math.round(+m*FT):m;
const uOutG=v=>v==null?null:UNITS==='yd'?Math.round(v/FT*100)/100:v;
const uL=()=>UNITS==='yd'?'yd':'m';
const fdate=s=>{if(!s||typeof s!=='string')return '';const p=s.split('-');if(p.length<3)return s;return LANG==='en'?(+p[1])+'/'+(+p[2])+'/'+p[0].slice(2):(+p[2])+'/'+(+p[1])+'/'+p[0].slice(2)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=v=>{if(v==null)return null;const t=String(v).trim().replace(',','.');if(t==='')return null;const n=Number(t);return Number.isFinite(n)?n:null};
const clone=o=>JSON.parse(JSON.stringify(o));
const clean=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='_dirty'?undefined:v));
const range=(a,b)=>{const r=[];for(let i=a;i<=b;i++)r.push(i);return r};
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const quant=(a,p)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),i=(s.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};
const r0=x=>x==null?'–':String(Math.round(x));
const pct=(a,b)=>b?Math.round(a/b*100)+' %':'–';
const dec=(x,d=1)=>{if(x==null||!Number.isFinite(x))return '–';const r=+x.toFixed(d);return LANG==='en'?(r===0?0:r).toFixed(d):(r===0?0:r).toFixed(d).replace('.',',')};
const sgn=(x,d=1)=>{if(x==null||!Number.isFinite(x))return '–';const r=+x.toFixed(d);return (r>0?'+':'')+dec(r,d)};
const use=n=>window.claude&&typeof window.claude.use==='function'?Promise.resolve(window.claude.use(n)).catch(()=>null):Promise.resolve(null);
const HAS_AI=!!(window.claude&&window.claude.use); // leer fotos con Claude: solo dentro de Claude

const GRID=['NW','N','NE','W','C0','E','SW','S','SE'];
const ARROW={N:'↑',NE:'↗',E:'→',SE:'↘',S:'↓',SW:'↙',W:'←',NW:'↖'};
const OPP={N:'S',NE:'SW',E:'W',SE:'NW',S:'N',SW:'NE',W:'E',NW:'SE'};
const WIND_L={N:'Contra',NE:'Contra dcha',E:'Dcha',SE:'Favor dcha',S:'Favor',SW:'Favor izq',W:'Izq',NW:'Contra izq'};
const MISS_L={O:'Acierto',F:'Calle',N:'Largo',NE:'Largo dcha',E:'Dcha',SE:'Corto dcha',S:'Corto',SW:'Corto izq',W:'Izq',NW:'Largo izq'};
const FORCES=[0,.25,.5,.75,1,1.5,2];
const fmtF=f=>({0:'0',0.25:'¼',0.5:'½',0.75:'¾',1:'1',1.5:'1½',2:'2'})[f]??String(f);
/* Nombres de los palos. Se guardan con su código de siempre (7, H4, 52…) y se enseñan así:
   Dr · M3 (madera) · Hb4 (híbrido) · H7 (hierro) · PW · 52° (wedges por su grado, que no depende de la marca) */
const clubLab=c=>{c=String(c||'');let m;if(/^[1-9]$/.test(c))return 'H'+c;if((m=/^H([1-9])$/i.exec(c)))return 'Hí'+m[1];if((m=/^([1-9])W$/i.exec(c)))return 'M'+m[1];
  if(/^(4[4-9]|5\d|6[0-4])$/.test(c))return c+'°';if(/^(pw|gw|aw|sw|lw|uw)$/i.test(c))return c.toUpperCase();return c};
const clubCode=l=>{const x=String(l||'').trim().replace(/\s+/g,'');let m;if(!x)return '';
  if((m=/^(?:H|I|Hierro)?([1-9])(?:i|I|H)?$/.exec(x))&&!/^[1-9]H$/.test(x))return m[1];
  if((m=/^(?:Hb|Hy|HY|Hib|Híb|hb|hy)([1-9])$/.exec(x)||/^([1-9])(?:Hb|Hy|H)$/.exec(x)))return 'H'+m[1];
  if((m=/^(?:M|W|Madera)([1-9])$/i.exec(x)||/^([1-9])W$/i.exec(x)))return 'M'+m[1];
  if((m=/^(?:W|SW|GW|LW|AW)?(4[4-9]|5\d|6[0-4])[°º]?$/i.exec(x)))return m[1];
  if(/^(dr|driver|d)$/i.test(x))return 'Dr';if(/^(pw|gw|aw|sw|lw|uw)$/i.test(x))return x.toUpperCase();return x.slice(0,8)};
/* Iconos pequeños del sitio desde donde se pega y donde queda la bola */
const LIE_IC={
  tee:'<svg viewBox="0 0 20 20"><rect x="1" y="14" width="18" height="4" rx="2" fill="#7cc36a"/><path d="M6 14v-4M14 14v-4" stroke="#6b5a3e" stroke-width="1.6"/><circle cx="6" cy="8" r="2.6" fill="#e9b949" stroke="#8a6d1d"/><circle cx="14" cy="8" r="2.6" fill="#e9b949" stroke="#8a6d1d"/></svg>',
  fairway:'<svg viewBox="0 0 20 20"><rect x="1" y="5" width="18" height="11" rx="3" fill="#8fd17c"/><path d="M1 8.6h18M1 12.3h18" stroke="#6fb85c" stroke-width="2.2"/></svg>',
  fringe:'<svg viewBox="0 0 20 20"><rect x="1" y="5" width="18" height="11" rx="3" fill="#6fbf5a"/><path d="M4 5v11M8 5v11M12 5v11M16 5v11" stroke="#5aa648" stroke-width="1.6"/></svg>',
  rough:'<svg viewBox="0 0 20 20"><path d="M.5 18.5C1.2 14 3.6 11.2 7.2 10.4 5 12.6 4.4 15.4 4.6 18.5z" fill="#5f8a3f"/><path d="M3 18.5c.2-4.8 2.8-8 7-9.4-2.6 2.6-3.4 5.8-3 9.4z" fill="#78ad4e"/><path d="M6.6 18.5C6.4 11.4 8.4 5.6 12.6 1.5c-1.6 5.2-1.8 11-0.6 17z" fill="#5f8a3f"/><path d="M10.6 18.5c.8-5.4 3.2-9.6 7-12-2 3.8-2.8 7.8-2.6 12z" fill="#78ad4e"/><path d="M13.6 18.5c1-3.4 3-5.8 5.9-6.8-1.6 2-2.4 4.2-2.4 6.8z" fill="#5f8a3f"/></svg>',
  sand:'<svg viewBox="0 0 20 20"><path d="M2 12c0-4 4-6 8-6s8 2 8 6-4 5-8 5-8-1-8-5z" fill="#ecd59a" stroke="#c7a55a" stroke-width="1.2"/><circle cx="7" cy="11" r=".9" fill="#b8954b"/><circle cx="11" cy="9.5" r=".9" fill="#b8954b"/><circle cx="13" cy="13" r=".9" fill="#b8954b"/></svg>',
  recovery:'<svg viewBox="0 0 20 20"><circle cx="10" cy="7.5" r="5.5" fill="#3f8f45"/><rect x="9" y="11.5" width="2.2" height="6" fill="#7a5a34"/></svg>',
  green:'<svg viewBox="0 0 20 20"><ellipse cx="10" cy="14" rx="8.5" ry="4.5" fill="#5cc061"/><path d="M10 14V2.5" stroke="#555" stroke-width="1.3"/><path d="M10.6 2.5l6 2.4-6 2.4z" fill="#e5483b"/><ellipse cx="10" cy="14" rx="1.6" ry=".8" fill="#2d5f2f"/></svg>',
  holed:'<svg viewBox="0 0 20 20"><ellipse cx="10" cy="14" rx="8.5" ry="4.5" fill="#5cc061"/><ellipse cx="10" cy="14" rx="3" ry="1.6" fill="#1f3d20"/><circle cx="10" cy="12.6" r="1.8" fill="#fff" stroke="#999" stroke-width=".6"/></svg>',
  pen:'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#fde4e1" stroke="#d6453a" stroke-width="1.4"/><path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="#d6453a" stroke-width="2" stroke-linecap="round"/></svg>'};
const lieIc=(k,t)=>LIE_IC[k]?`<i class="lic" role="img" aria-label="${esc(t||k)}">${LIE_IC[k]}</i>`:'';
const DEFAULT_BAG=['Dr','M3','M5','H4','5','6','7','8','9','PW','50','54','58'];
const TEE_COL=[['blanc','#f2f2ee'],['amar','#f2c200'],['azul','#2563eb'],['roj','#d6332b'],['negr','#222222'],['verd','#1f8f4e'],['naranj','#f28c1b'],['plat','#b8bcc2'],['dorad','#c9a227'],['gris','#8a8f94']];
/* Colores para elegir a mano (además de los de TEE_COL) */
const TEE_PICK=[['Blancas','#f2f2ee'],['Amarillas','#f2c200'],['Azules','#2563eb'],['Rojas','#d6332b'],['Negras','#222222'],['Verdes','#1f8f4e'],['Naranjas','#f28c1b'],['Moradas','#7c3aed'],['Rosas','#e85d9c'],['Doradas','#c9a227'],['Plateadas','#b8bcc2'],['Grises','#8a8f94']];
/* Color de unas barras: el que elegiste o, si no, el que sale de su nombre */
const teeCol=t=>t&&/^#[0-9a-f]{6}$/i.test(t.col||'')?t.col:teeColor(t&&t.name);
const teeColor=n=>{const s=String(n||'').toLowerCase();const f=TEE_COL.find(([k])=>s.includes(k));return f?f[1]:'#9aa59e'};
const BUCK_A=[[0,50,'< 50 m'],[50,75,'50–75 m'],[75,100,'75–100 m'],[100,125,'100–125 m'],[125,150,'125–150 m'],[150,175,'150–175 m'],[175,1e9,'175+ m']];
const BUCK_P=[[0,1,'< 1 '+MG],[1,2,'1–2 '+MG],[2,3,'2–3 '+MG],[3,5,'3–5 '+MG],[5,8,'5–8 '+MG],[8,12,'8–12 '+MG],[12,1e9,'12+ '+MG]];
const bucket=(B,v)=>{const i=B.findIndex(b=>v>=b[0]&&v<b[1]);return i<0?B.length-1:i};
const SAFE_ID=/^[A-Za-z0-9_\-~:@+]{1,80}$/;

const S={courses:{},rounds:{},lm:{},bag:DEFAULT_BAG.slice(),bagAt:0,view:'inicio',playId:null,hole:1,
  nr:{course:'',tee:'',date:todayIso(),type:'entreno',holes:'18',start:'1',hi:'',q:''},prof:{hi:null,sex:'F',pct:100},
  hoja:{mode:'hoyo',course:'',hole:1,round:''},st:{n:'10',type:'all',course:'all'},
  mas:'main',edit:null,confirm:null,sync:'cargando',ready:false,pendingRender:false,openPrev:false};
let db=null;
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const DEL=new Set(LS.get('golf:del')||[]);

/* Estética: «club» (verde oscuro) o «sol» (la misma en claro, para leer mejor a pleno sol) */
const themeNow=()=>document.documentElement.dataset.theme==='sol'?'sol':'club';
function setTheme(t){t=t==='sol'?'sol':'club';document.documentElement.dataset.theme=t;try{localStorage.setItem('golf:theme',t)}catch(e){}
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='sol'?'#F6F1E4':'#0F3B2D'}
setTheme(themeNow());
const themeBtn=()=>`<button class="btn sm thsw" data-a="theme" data-v="${themeNow()==='sol'?'club':'sol'}" aria-label="${themeNow()==='sol'?'Volver al modo club (oscuro)':'Modo sol: colores claros para leer mejor al sol'}" title="${themeNow()==='sol'?'Modo club':'Modo sol'}">${themeNow()==='sol'?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>':'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'}</button>`;

/* Copia descargada a mano: cuándo fue la última en este dispositivo */
function copyAgo(){const t=LS.get('golf:lastCopy');if(!t)return null;return Math.floor((Date.now()-t)/864e5)}
function copyLine(){const d=copyAgo();return d==null?'Aún no has descargado ninguna copia en este dispositivo.':d===0?'Última copia descargada: hoy.':d===1?'Última copia descargada: ayer.':`Última copia descargada: hace ${d} días.`}
function copyNudge(){const n=Object.keys(S.rounds||{}).length,d=copyAgo();if(n<3||(d!=null&&d<30)||S.prof&&S.prof.autoCopy)return '';
  return `<section class="card copyn"><p><b>${d==null?'Guarda una copia de tus datos':'Hace '+d+' días de tu última copia'}</b></p><p class="lbl">Un archivo con todas tus vueltas, por si algo falla en la nube.</p><div class="row"><button class="btn sm" data-a="exp" data-v="json">Descargar copia</button></div></section>`}
