/* Centros de green preparados a partir de la foto aérea (PNOA) y del plano del campo, para no tener que marcarlos uno a uno.
   Solo rellenan los hoyos que aún no tienen centro; lo que marques tú siempre manda. Se pueden afinar con la varita en el mapa. */
const GREEN_SEEDS={
  'rfeg-las-caldas':{1:[43.326367,-5.911111],2:[43.32737,-5.91088],3:[43.328774,-5.909006],4:[43.3309,-5.9046],5:[43.328925,-5.907808],6:[43.326724,-5.910177],
    8:[43.325158,-5.91511],9:[43.326762,-5.913852],10:[43.32799,-5.909989],11:[43.328779,-5.915398],12:[43.330237,-5.913826],13:[43.33303,-5.910815],
    15:[43.3276,-5.917407],16:[43.32803,-5.920686],17:[43.326682,-5.917678],18:[43.326914,-5.914299]},
  'rfeg-la-llorea':{1:[43.523196,-5.575916],2:[43.525997,-5.577817],3:[43.522937,-5.577531],4:[43.526015,-5.578601],5:[43.526948,-5.578397],
    6:[43.522653,-5.578403],7:[43.520353,-5.578779],8:[43.521601,-5.579677],9:[43.519227,-5.579958],
    10:[43.515682,-5.573935],11:[43.518314,-5.573777],12:[43.515167,-5.57304],13:[43.515455,-5.575149],14:[43.517006,-5.575246],
    15:[43.5152,-5.579],16:[43.516891,-5.577576],17:[43.515423,-5.580192],18:[43.518317,-5.577398]}};
/* Campos que no están en la RFEG, preparados con la tarjeta oficial (Turismo Asturias) y la foto aérea */
/* Tarjeta de La Morgal (web del club, dic. 2026): amarillas 6.420 m y rojas 5.488 m. Valoraciones de esas distancias:
   amarillas caballeros 75,0 / 141; rojas damas 75,8 / 127 y rojas caballeros 69,6 / 132. El hoyo 14 marca 415 en la ficha y 416
   en el dibujo: 416 cuadra con el total de 6.420 m. */
const MORGAL_NAMES=['Salida franca','El pañuelo','Dogleg a izquierda','Bajo los castaños','El largo','Calle en cuesta','Green en meseta','Drivable','Vuelta a casa'];
const MORGAL_CARD={n:18,
  holes:[[4,13],[4,3],[3,17],[4,1],[4,5],[5,11],[4,9],[4,7],[4,15],[4,12],[5,14],[3,18],[4,2],[4,4],[5,10],[4,8],[4,6],[4,16]].map(([par,hcp],i)=>({par,hcp,name:MORGAL_NAMES[i%9]})),
  tees:[{name:'Amarillas',m:[351,381,114,413,416,495,322,355,334,351,443,110,413,416,495,322,355,334],rating:{M:{vc:75.0,vs:141}}},
        {name:'Rojas',m:[300,318,103,325,355,425,273,316,302,300,381,94,325,355,425,273,316,302],rating:{F:{vc:75.8,vs:127},M:{vc:69.6,vs:132}}}]};
/* Campos de EE. UU. (Carolina del Sur), de la tarjeta publicada en GolfPass, pasada de yardas a metros.
   Hándicap de cada hoyo: el de damas cuando la tarjeta da dos (como hace el lector de tarjetas). Valoración y slope por barras de la misma fuente. */
const SANTEE_CARD={n:18,
  holes:[[4,15],[5,5],[4,1],[4,9],[3,17],[5,7],[3,11],[4,3],[4,13],[5,2],[4,6],[4,4],[3,12],[4,16],[4,10],[4,8],[3,18],[5,14]].map(([par,hcp])=>({par,hcp})),
  tees:[{name:'Negras',m:[371, 478, 358, 378, 162, 486, 206, 371, 370, 458, 368, 347, 213, 364, 375, 358, 163, 498],rating:{M:{vc:72.9,vs:128}}},
        {name:'Blancas',m:[331, 394, 332, 337, 134, 420, 170, 345, 326, 421, 343, 298, 185, 325, 336, 326, 130, 467],rating:{M:{vc:69.3,vs:121}}},
        {name:'Doradas',m:[293, 359, 301, 304, 110, 385, 154, 321, 300, 351, 297, 262, 146, 282, 299, 288, 99, 453],rating:{M:{vc:65.6,vs:112}}},
        {name:'Rojas',m:[259, 341, 281, 276, 88, 318, 124, 299, 263, 302, 260, 241, 124, 241, 263, 255, 82, 323],rating:{F:{vc:68.2,vs:116}}}]};
const HILLCREST_SC_CARD={n:18,
  holes:[[4,12],[3,10],[4,4],[5,6],[4,2],[5,8],[4,16],[3,14],[4,18],[4,7],[4,3],[3,13],[5,11],[4,1],[5,5],[3,17],[4,9],[4,15]].map(([par,hcp])=>({par,hcp})),
  tees:[{name:'Azules',m:[366, 184, 352, 465, 369, 491, 334, 157, 312, 365, 373, 174, 488, 401, 462, 139, 375, 341],rating:{M:{vc:72.0,vs:128}}},
        {name:'Blancas',m:[342, 152, 316, 437, 338, 460, 306, 132, 283, 339, 346, 147, 450, 367, 411, 113, 330, 312],rating:{M:{vc:68.9,vs:120}}},
        {name:'Doradas',m:[307, 141, 307, 430, 330, 451, 295, 122, 271, 330, 338, 139, 441, 355, 399, 107, 280, 298],rating:{M:{vc:67.9,vs:114}}},
        {name:'Rojas',m:[283, 102, 240, 430, 285, 419, 262, 101, 215, 301, 284, 112, 406, 328, 369, 104, 280, 240],rating:{F:{vc:69.1,vs:117}}}]};
const COURSE_SEEDS={'la-morgal':Object.assign({name:'La Morgal',club:'Campo de Golf La Morgal (Llanera)',source:'card',loc:[43.4275,-5.828],gps:{}},JSON.parse(JSON.stringify(MORGAL_CARD))),
  'us-sc-santee-national':Object.assign({name:'Santee National',club:'Santee National Golf Club (Santee, SC, EE. UU.)',source:'card',url:'https://www.golfpass.com/travel-advisor/courses/12300-santee-national-golf-club/scorecard-and-layout',gps:{}},JSON.parse(JSON.stringify(SANTEE_CARD))),
  'us-sc-hillcrest-orangeburg':Object.assign({name:'Hillcrest',club:'Hillcrest Golf Course (Orangeburg, SC, EE. UU.)',source:'card',url:'https://www.golfpass.com/travel-advisor/courses/12279-hillcrest-golf-course/scorecard-and-layout',gps:{}},JSON.parse(JSON.stringify(HILLCREST_SC_CARD)))};
/* Correcciones de tarjeta para campos ya creados: cambian pares, hándicaps y salidas; los greens no se tocan */
/* from: si el campo ya tiene esa versión de la tarjeta, solo se añaden los nombres de los hoyos y las valoraciones que falten (se respetan los colores y lo que hayas cambiado) */
const COURSE_FIXES={'la-morgal':{v:4,from:3,d:MORGAL_CARD}};
function fixCourses(){for(const id in COURSE_FIXES){const c=S.courses[id],F=COURSE_FIXES[id];if(!c||(c.fixV||0)>=F.v)continue;
  if(typeof canEditCat==='function'&&!canEditCat(id))continue;const d=JSON.parse(JSON.stringify(F.d));
  if(F.from&&(c.fixV||0)>=F.from){(c.holes||[]).forEach((h,i)=>{const nh=d.holes[i];if(nh&&nh.name&&!h.name)h.name=nh.name});
    (c.tees||[]).forEach(t=>{const nt=d.tees.find(x=>x.name===t.name);if(!nt)return;t.rating=t.rating||{};for(const k in nt.rating)if(!t.rating[k])t.rating[k]=nt.rating[k]})}
  else{c.n=d.n;c.holes=d.holes;c.tees=d.tees}c.fixV=F.v;c.updatedAt=Date.now();c._dirty=true;queueSave('courses',id,800)}}
/* Hoyos cuya posición es dudosa: el mapa avisa para revisarlos */
const GREEN_SEED_CHECK={'rfeg-las-caldas':[3,4,5,6],'rfeg-la-llorea':[10,13,14,15]};
function seedCourses(){for(const id in COURSE_SEEDS){if(S.courses[id]||(S.catIds&&S.catIds.has(id)))continue;
  const c=JSON.parse(JSON.stringify(COURSE_SEEDS[id]));c.id=id;c.updatedAt=Date.now();c._dirty=true;c.seeded=1;S.courses[id]=c;queueSave('courses',id,800);if(typeof catPush==='function')catPush(id,c)}}
function seedGreens(){seedCourses();fixCourses();let any=false;
  for(const id in GREEN_SEEDS){const c=S.courses[id];if(!c||c.seeded)continue;const G=GREEN_SEEDS[id];let ch=false;c.gps=c.gps&&typeof c.gps==='object'?c.gps:{};
    for(const n in G){const g=c.gps[n]||{};if(g.c)continue;g.c=G[n];g.seed=1;c.gps[n]=g;ch=true}
    c.seeded=1;if(ch){any=true;if(typeof canEditCat!=='function'||canEditCat(id)){c.updatedAt=Date.now();c._dirty=true;queueSave('courses',id,800)}}}
  if(any&&typeof softRender==='function')softRender()}
