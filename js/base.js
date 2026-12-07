// Mi golf · Utilidades comunes y estado
'use strict';
const app=document.getElementById('app'),tabsEl=document.getElementById('tabs'),toastEl=document.getElementById('toast'),modal=document.getElementById('modal');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const pad=n=>String(n).padStart(2,'0');
const todayIso=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const fdate=s=>{if(!s||typeof s!=='string')return '';const p=s.split('-');return p.length<3?s:(+p[2])+'/'+(+p[1])+'/'+p[0].slice(2)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=v=>{if(v==null)return null;const t=String(v).trim().replace(',','.');if(t==='')return null;const n=Number(t);return Number.isFinite(n)?n:null};
const clone=o=>JSON.parse(JSON.stringify(o));
const clean=o=>JSON.parse(JSON.stringify(o,(k,v)=>k==='_dirty'?undefined:v));
const range=(a,b)=>{const r=[];for(let i=a;i<=b;i++)r.push(i);return r};
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const quant=(a,p)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),i=(s.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};
const r0=x=>x==null?'–':String(Math.round(x));
const pct=(a,b)=>b?Math.round(a/b*100)+' %':'–';
const dec=(x,d=1)=>x==null||!Number.isFinite(x)?'–':x.toFixed(d).replace('.',',');
const sgn=x=>x==null||!Number.isFinite(x)?'–':(x>0?'+':'')+dec(x);
const use=n=>window.claude&&typeof window.claude.use==='function'?Promise.resolve(window.claude.use(n)).catch(()=>null):Promise.resolve(null);
const HAS_AI=!!(window.claude&&window.claude.use); // leer fotos con Claude: solo dentro de Claude

const GRID=['NW','N','NE','W','C0','E','SW','S','SE'];
const ARROW={N:'↑',NE:'↗',E:'→',SE:'↘',S:'↓',SW:'↙',W:'←',NW:'↖'};
const OPP={N:'S',NE:'SW',E:'W',SE:'NW',S:'N',SW:'NE',W:'E',NW:'SE'};
const WIND_L={N:'Contra',NE:'Contra dcha',E:'Dcha',SE:'Favor dcha',S:'Favor',SW:'Favor izq',W:'Izq',NW:'Contra izq'};
const MISS_L={O:'Acierto',F:'Calle',N:'Largo',NE:'Largo dcha',E:'Dcha',SE:'Corto dcha',S:'Corto',SW:'Corto izq',W:'Izq',NW:'Largo izq'};
const FORCES=[0,.25,.5,.75,1,1.5,2];
const fmtF=f=>({0:'0',0.25:'¼',0.5:'½',0.75:'¾',1:'1',1.5:'1½',2:'2'})[f]??String(f);
const DEFAULT_BAG=['Dr','M3','M5','H4','5','6','7','8','9','PW','50','54','58'];
const TEE_COL=[['blanc','#f2f2ee'],['amar','#f2c200'],['azul','#2563eb'],['roj','#d6332b'],['negr','#222222'],['verd','#1f8f4e'],['naranj','#f28c1b'],['plat','#b8bcc2'],['dorad','#c9a227'],['gris','#8a8f94']];
const teeColor=n=>{const s=String(n||'').toLowerCase();const f=TEE_COL.find(([k])=>s.includes(k));return f?f[1]:'#9aa59e'};
const BUCK_A=[[0,50,'< 50'],[50,75,'50–75'],[75,100,'75–100'],[100,125,'100–125'],[125,150,'125–150'],[150,175,'150–175'],[175,1e9,'175+']];
const BUCK_P=[[0,1,'< 1 m'],[1,2,'1–2 m'],[2,3,'2–3 m'],[3,5,'3–5 m'],[5,8,'5–8 m'],[8,12,'8–12 m'],[12,1e9,'12+ m']];
const bucket=(B,v)=>{const i=B.findIndex(b=>v>=b[0]&&v<b[1]);return i<0?B.length-1:i};
const SAFE_ID=/^[A-Za-z0-9_\-~:@+]{1,80}$/;

const S={courses:{},rounds:{},bag:DEFAULT_BAG.slice(),bagAt:0,view:'jugar',playId:null,hole:1,
  nr:{course:'',tee:'',date:todayIso(),type:'entreno',holes:'18',start:'1',hi:'',q:''},prof:{hi:null,sex:'F',pct:100},
  hoja:{mode:'hoyo',course:'',hole:1,round:''},st:{n:'10',type:'all',course:'all'},
  mas:'main',edit:null,confirm:null,sync:'cargando',ready:false,pendingRender:false,openPrev:false};
let db=null;
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const DEL=new Set(LS.get('golf:del')||[]);
