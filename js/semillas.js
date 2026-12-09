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
const MORGAL_G={1:[43.42734,-5.82509],2:[43.42945,-5.82895],3:[43.42921,-5.82509],4:[43.42574,-5.82525],5:[43.42585,-5.82668],6:[43.42569,-5.83074],7:[43.42658,-5.8259],8:[43.42674,-5.83063],9:[43.42839,-5.83068]};
const COURSE_SEEDS={'la-morgal':{name:'La Morgal',club:'Campo de Golf La Morgal (Llanera)',source:'card',n:18,
  holes:[[4,7],[4,15],[4,11],[5,13],[3,17],[4,1],[4,3],[5,9],[3,5],[4,8],[4,16],[4,12],[5,14],[3,18],[4,2],[4,4],[5,10],[3,6]].map(([par,hcp])=>({par,hcp})),
  tees:[{name:'Amarillas',m:[353,334,351,443,114,413,416,495,180,353,334,351,443,114,413,416,495,180],rating:{M:{vc:72.2,vs:123}}},
        {name:'Rojas',m:[322,302,300,381,103,325,355,425,167,322,302,300,381,103,325,355,425,167],rating:{F:{vc:73.0,vs:117}}}],
  loc:[43.4275,-5.828],gps:{}}};
Object.keys(MORGAL_G).forEach(n=>{COURSE_SEEDS['la-morgal'].gps[n]={c:MORGAL_G[n],seed:1};COURSE_SEEDS['la-morgal'].gps[+n+9]={c:MORGAL_G[n],seed:1}});
/* Hoyos cuya posición es dudosa: el mapa avisa para revisarlos */
const GREEN_SEED_CHECK={'la-morgal':[1,2,5,10,11,14],'rfeg-las-caldas':[3,4,5,6],'rfeg-la-llorea':[10,13,14,15]};
function seedCourses(){for(const id in COURSE_SEEDS){if(S.courses[id]||(S.catIds&&S.catIds.has(id)))continue;
  const c=JSON.parse(JSON.stringify(COURSE_SEEDS[id]));c.id=id;c.updatedAt=Date.now();c._dirty=true;c.seeded=1;S.courses[id]=c;queueSave('courses',id,800);if(typeof catPush==='function')catPush(id,c)}}
function seedGreens(){seedCourses();let any=false;
  for(const id in GREEN_SEEDS){const c=S.courses[id];if(!c||c.seeded)continue;const G=GREEN_SEEDS[id];let ch=false;c.gps=c.gps&&typeof c.gps==='object'?c.gps:{};
    for(const n in G){const g=c.gps[n]||{};if(g.c)continue;g.c=G[n];g.seed=1;c.gps[n]=g;ch=true}
    c.seeded=1;if(ch){any=true;if(typeof canEditCat!=='function'||canEditCat(id)){c.updatedAt=Date.now();c._dirty=true;queueSave('courses',id,800)}}}
  if(any&&typeof softRender==='function')softRender()}
