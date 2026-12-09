/* ---------- Traducción de la pantalla ----------
   La app se escribe en español. En inglés, cada texto que aparece en pantalla (y los avisos) se cambia por su traducción
   de idioma-en.js: primero el texto entero; si no, con los números como comodín; si no, por partes separadas por « · ». */
const I18N={map:null,rx:null};
const NUM_RX=/[+−-]?\d+(?:[.,]\d+)?/g;
function i18nInit(){if(I18N.map)return;const m=new Map();for(const k in I18N_EN)m.set(k,I18N_EN[k]);I18N.map=m;
  const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  I18N.rx=I18N_EN_RX.map(([k,v])=>[new RegExp('^'+esc(k).replace(/#/g,'(.+?)')+'$'),v])}
const toEnNum=x=>x.replace(/^(\d+),(\d+)$/,'$1.$2').replace(/^([+−-]\d+),(\d+)$/,'$1.$2');
function trCore(s,deep,lvl=0){const m=I18N.map;if(m.has(s))return m.get(s);
  const nums=[];const k=s.replace(NUM_RX,x=>{nums.push(x);return '#'});
  if(nums.length&&m.has(k)){let i=0;return m.get(k).replace(/#/g,()=>toEnNum(nums[i++]||''))}
  if(!deep||lvl>3)return null;
  const W=I18N_WORDS_EN;if(W[s])return W[s];
  for(const [re,v] of I18N.rx){const r=re.exec(s);if(r&&!r.slice(1).some(c=>/ · /.test(c||''))){let i=1;return v.replace(/#/g,()=>{const c=r[i++]||'';return trCore(c,true,lvl+1)??c})}}
  {const p=s.match(/^(.*?)([.:,;!?…]+)$/);if(p&&p[1]){const a=trCore(p[1],true,lvl+1);if(a!=null)return a+p[2]}}
  if(/ · |: | — |, | → /.test(s)){const parts=s.split(/( · |: | — |, | → )/);let any=false;const out=parts.map((x,i)=>{if(i%2)return x;const y=trCore(x.trim(),true,lvl+1);if(y!=null){any=true;return y}return x});if(any)return out.join('')}
  return null}
function tr(s){if(s==null)return s;if(UNITS==='yd')s=uConv(String(s));if(LANG!=='en')return s;s=String(s);if(!/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(s))return s;i18nInit();
  const lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0],t=s.trim().replace(/\s+/g,' ').replace(/\u2060/g,'');if(!t)return s;
  let o=trCore(t,true);
  if(o==null&&/^[·•]\s/.test(t)){const y=trCore(t.replace(/^[·•]\s+/,''),true);if(y!=null)o='· '+y}
  if(o==null&&/\d\+? (yd|ft)\b/.test(t)){const us=[];const t2=t.replace(/(\d\+?) (yd|ft)\b/g,(x,a,u)=>{us.push(u);return a+' m'});const y=trCore(t2,true);if(y!=null){let i=0;o=y.replace(/(\d\+?) m\b/g,(x,a)=>a+' '+(us[i++]||us[us.length-1]))}}
  if(o==null)return s;o=o.replace(/(^|[^\d.,])1 (rounds|holes|shots|strokes|greens|pins|targets|pages|tee shots|courses)\b/g,(x,a,w)=>a+'1 '+w.replace(/s$/,'').replace(/^tee shot$/,'tee shot'));return lead+o+trail}
/* En yardas: «120 m» → «131 yd», «100–150 m» → «110–165 yd», y los metros de green (MG) → pies */
const N1='(\\d+(?:[.,]\\d+)?)';const RX_G=new RegExp(N1+'(?:\\s?([–-])\\s?'+N1+')?(\\+)?\\s?m\u2060','g');
const RX_M=new RegExp('([<>]\\s?)?'+N1+'(?:\\s?([–-])\\s?'+N1+')?(\\+)?\\s?m(?![²³\\wáéíóúñ])','g');
const pN=x=>parseFloat(String(x).replace(',','.'));
function uConv(s){if(!/\d\+?\s?m/.test(s))return s;
  s=s.replace(new RegExp(N1+' × '+N1+' m(?![²\\w])','g'),(all,a,b)=>Math.round(pN(a)*YD)+' × '+Math.round(pN(b)*YD)+' yd');
  s=s.replace(RX_G,(all,a,dash,b,plus)=>{const f=v=>Math.round(pN(v)*FT);return f(a)+(b?'–'+f(b):'')+(plus||'')+' ft'});
  s=s.replace(RX_M,(all,lt,a,dash,b,plus)=>{const rng=!!(b||lt||plus);const f=v=>{const y=pN(v)*YD;return rng&&y>=50?Math.round(y/5)*5:y<10&&!rng&&String(v).match(/[.,]/)?Math.round(y*10)/10:Math.round(y)};
    return (lt||'')+f(a)+(b?'–'+f(b):'')+(plus||'')+' yd'});return s}
/* Recorrer un trozo de página y traducir textos y atributos visibles */
const I18N_ATTR=['placeholder','aria-label','title'];const I18N_DONE=new WeakMap();
function trNode(n){if(n.nodeType===3){const v=n.nodeValue;if(I18N_DONE.get(n)===v)return;const p=n.parentNode;if(p&&(p.nodeName==='SCRIPT'||p.nodeName==='STYLE'||p.closest&&p.closest('[translate=no],.notr')))return;
    const o=tr(v);if(o!==v){n.nodeValue=o}I18N_DONE.set(n,o);return}
  if(n.nodeType!==1)return;if(n.nodeName==='SCRIPT'||n.nodeName==='STYLE'||n.getAttribute('translate')==='no'||n.classList.contains('notr'))return;
  for(const a of I18N_ATTR){const v=n.getAttribute(a);if(v){const o=tr(v);if(o!==v)n.setAttribute(a,o)}}
  if(n.nodeName==='INPUT'&&(n.type==='button'||n.type==='submit')&&n.value){const o=tr(n.value);if(o!==n.value)n.value=o}
  for(let c=n.firstChild;c;c=c.nextSibling)trNode(c)}
let i18nObs=null;
function i18nStart(){document.documentElement.lang=LANG;if(LANG!=='en'&&UNITS!=='yd'){if(i18nObs){i18nObs.disconnect();i18nObs=null}return}
  i18nInit();trNode(document.body);if(i18nObs)return;
  i18nObs=new MutationObserver(ms=>{if(LANG!=='en'&&UNITS!=='yd')return;for(const m of ms){if(m.type==='characterData')trNode(m.target);else if(m.type==='attributes')trNode(m.target);else m.addedNodes.forEach(trNode)}});
  i18nObs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:I18N_ATTR})}
function setLang(l){if(l!=='es'&&l!=='en')return;const was=LANG;LANG=l;try{localStorage.setItem('golf:lang',l)}catch(e){}
  if(S&&S.prof){S.prof.lang=l;S.bagAt=Date.now();if(typeof queueSave==='function')queueSave('settings','main',200)}
  if(was==='en'&&l==='es'){location.reload();return}i18nStart();if(typeof render==='function')render()}
document.addEventListener('DOMContentLoaded',()=>i18nStart());
function setUnits(u){if(u!=='m'&&u!=='yd')return;const was=UNITS;UNITS=u;try{localStorage.setItem('golf:units',u)}catch(e){}
  if(S&&S.prof){S.prof.units=u;S.bagAt=Date.now();if(typeof queueSave==='function')queueSave('settings','main',200)}if(was==='yd'&&u==='m'&&LANG!=='en'){location.reload();return}i18nStart();if(typeof render==='function')render()}

/* Selector de idioma arriba a la derecha en todas las pantallas (bandera + desplegable) */
function langPick(){return `<label class="langpick notr" title="Idioma / Language"><span class="lpf" aria-hidden="true">${LANG==='en'?'🇬🇧':'🇪🇸'}</span><span class="lpc" aria-hidden="true">${LANG.toUpperCase()} ▾</span><select data-lang aria-label="Idioma / Language"><option value="es"${LANG==='es'?' selected':''}>🇪🇸 Español</option><option value="en"${LANG==='en'?' selected':''}>🇬🇧 English</option></select></label>`}
function langMount(){const root=document.getElementById('app');if(!root)return;const h=root.querySelector('header');
  const top=h&&h.querySelector('.hh-top');
  if(top){const last=top.lastElementChild;const w=document.createElement('div');w.className='hh-r';w.innerHTML=langPick();if(last&&!last.classList.contains('hh-r')){top.replaceChild(w,last);w.appendChild(last)}return}
  if(h){h.classList.add('haslang');h.insertAdjacentHTML('beforeend',langPick());return}
  root.insertAdjacentHTML('afterbegin',`<div class="langtop">${langPick()}</div>`)}
document.addEventListener('change',e=>{const t=e.target;if(t.matches&&t.matches('select[data-lang]'))setLang(t.value)});
