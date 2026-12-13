// Mi golf · Pantallas: hoja, estadísticas, más, editar campo
'use strict';
function vHoja(){const H=S.hoja,rs=roundList();
  const head=`<header class="hd"><h1>Hoja</h1>${syncLine()}</header><div class="seg wide">${seg('hojaMode',[['hoyo','Por hoyo'],['vuelta','Por vuelta']],H.mode)}</div>`;
  if(!rs.length)return head+'<section class="card"><p class="mut">Cuando apuntes vueltas, aquí tendrás tu hoja como la de papel: cada hoyo con todas tus vueltas, o una vuelta entera.</p></section>';
  if(H.mode==='hoyo'){const cids=[...new Set(rs.map(r=>r.courseId))];if(!cids.includes(H.course))H.course=cids[0];
    const ofC=rs.filter(r=>r.courseId===H.course),N=Math.max(...ofC.map(r=>r.info.length));if(!(H.hole>=1&&H.hole<=N))H.hole=1;
    const cname=id=>(S.courses[id]&&S.courses[id].name)||(rs.find(r=>r.courseId===id)||{}).course||'Campo';
    const info=ofC[0].info[H.hole-1]||{};
    return head+`<section class="card"><label class="fld"><span>Campo</span><select data-c="hoja.course">${cids.map(id=>`<option value="${esc(id)}" ${id===H.course?'selected':''}>${esc(cname(id))}</option>`).join('')}</select></label>
    <div class="holes plain">${range(1,N).map(k=>`<button class="hc ${k===H.hole?'on':''}" data-a="hojaHole" data-n="${k}"><span>${k}</span></button>`).join('')}</div>
    <h2>Hoyo ${H.hole} <span class="mut">· Par ${esc(info.par||'–')}${info.m?' · '+esc(info.m)+' m':''}${info.hcp?' · Hcp '+esc(info.hcp):''}</span></h2>
    ${sheetTable(ofC.map(r=>({lab:fdate(r.date),sub:r.type==='competicion'?'Comp.':'',r,n:H.hole})),'Fecha')}
    <p class="hint">Distancias: sin slope / con slope. Fallo: O es calle o green; la flecha indica hacia dónde (arriba, largo). B: bunker. OB: out o bola perdida. Agua e Inj: área de penalidad e injugable. Todas suman un golpe.</p></section>`}
  const r=S.rounds[H.round]||rs[0];H.round=r.id;const t=roundTot(r);
  const par=r.list.reduce((a,n)=>a+((r.info[n-1]||{}).par||0),0);
  const foot=`<tfoot><tr><th>Total</th><td colspan="8">Par ${par}</td><td></td><td>${t.putts}</td><td>${t.on?r.list.filter(n=>holePlayed(r.holes[n])&&r.holes[n].obj!=null).reduce((a,n)=>a+r.holes[n].obj,0):''}</td><td>${t.n?t.score:''}</td><td>${t.pts??''}</td></tr></tfoot>`;
  return head+`<section class="card"><label class="fld"><span>Vuelta</span><select data-c="hoja.round">${rs.map(x=>`<option value="${esc(x.id)}" ${x.id===r.id?'selected':''}>${esc(fdate(x.date)+' · '+rName(x)+(x.type==='competicion'?' · Comp.':''))}</option>`).join('')}</select></label>
  <p class="lbl">${esc(r.tee)} · ${t.n} hoyos · <b>${t.n?t.score:'–'}</b> (${esc(fmtPar(t.vs))}) · ${t.putts} putts${r.hj!=null?` · HJ ${esc(fmtHj(r.hj))} · <b>${t.pts??0} pts</b>`:''}</p>${t.on?`<p class="lbl">Objetivo cumplido en <b>${t.ok} de ${t.on}</b> hoyos · <b class="${t.od<=0?'pos':'neg'}">${t.od===0?'justo en tu objetivo':(t.od>0?'+':'')+t.od+' golpes respecto al objetivo'}</b></p>`:''}${(r.done||r.type!=='competicion')?roundSGLine(r):''}
  ${sheetTable(r.list.map(n=>({lab:String(n),sub:'Par '+((r.info[n-1]||{}).par||''),r,n})),'Hoyo',foot)}
  <div class="row"><button class="btn" data-a="open" data-id="${esc(r.id)}">Editar esta vuelta</button></div></section>`;
}

function miniRose(m){const tot=Object.values(m).reduce((a,b)=>a+b,0);if(!tot)return '';
  /* 3 × 3 visto desde donde pegas: arriba largo, abajo corto; el centro es acertar (calle o green). Cada casilla, % de los golpes. */
  const txt=GRID.map(g=>{const k=g==='C0'?'O':g,v=m[k]||0;return v?`${g==='C0'?'Centro':MISS_L[k]} ${Math.round(v/tot*100)} %`:''}).filter(Boolean).join(', ');
  return `<span class="mr" role="img" aria-label="${esc(txt)}" title="${esc(txt)}">${GRID.map(g=>{const k=g==='C0'?'O':g,v=m[k]||0,a=v/tot;return `<i class="${a>.55?'hi':''}${g==='C0'?' ctr':''}" style="--a:${a.toFixed(2)}">${v?Math.round(a*100):''}</i>`}).join('')}</span>`}
const MR_NOTE='<p class="hint mrn">Fallos: arriba, largo; abajo, corto; a los lados, izquierda y derecha. El centro es acertar. Cada número, % de los golpes.</p>';
const bars=rows=>`<div class="bars">${rows.map(([l,y,n])=>`<div class="bar"><span>${l}</span><span class="tr"><i style="width:${n?Math.round(y/n*100):0}%"></i></span><span class="v">${n?Math.round(y/n*100)+' %':'–'} <small class="mut">(${n})</small></span></div>`).join('')}</div>`;
