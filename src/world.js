// A diamond grid in the coordinate system of the 1536 × 1024 coast paintings.
export const W = 1536, H = 1024, DX = 16, DY = 8.5, OX = 516, OY = 446
export const key = (i, j) => i + ',' + j
export const point = (i, j) => ({x: OX + (i - j) * DX, y: OY + (i + j) * DY})
export function tile(x, y) {
  const a = (x - OX) / DX, b = (y - OY) / DY
  return {i: Math.round((a+b)/2), j: Math.round((b-a)/2)}
}
export const dirs = [[1,0],[0,1],[-1,0],[0,-1]]
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))
export const regions = {
  ionia: {
    name:'Ionia', sea:'Aegean Sea', city:'Kallipolis', names:['Miletus','Ephesus','Smyrna','Phocaea','Priene','Teos','Colophon','Erythrae','Clazomenae','Lebedos','Myus','Magnesia','Halicarnassus','Chios','Samos'], bonus:'Harbours earn 50% more gold.', risk:'Sea storms halt trade and fishing for two seasons.', event:'Sea storm', shield:'A lighthouse keeps ports and fisheries open.', guard:'beacon',
    land:[[150,174],[205,125],[340,68],[590,88],[753,102],[926,164],[1220,248],[1490,386],[1480,457],[1390,574],[1455,670],[1360,790],[1160,839],[1010,788],[930,746],[817,780],[688,741],[604,695],[510,684],[407,631],[357,602],[298,563],[213,532],[239,472],[203,425],[220,354],[186,312],[158,269]],
    coast:[[0,146],[98,211],[131,267],[100,295],[168,420],[185,456],[156,493],[215,542],[282,562],[348,605],[374,643],[515,700],[605,719],[686,773],[823,816],[1050,937],[1370,1024]],
    hills:[[-9,-28],[3,-30],[9,-32],[21,-34],[39,-18],[46,-5],[30,6],[-19,-24]],
    ports:[[250,340],[365,490],[549,723]]
  },
  sicily: {
    name:'Sicily', sea:'Ionian Sea', city:'Syracuse', names:['Syracuse','Akragas','Gela','Selinus','Himera','Naxos','Megara Hyblaea','Catana','Leontini','Messana','Kamarina','Tauromenion','Zankle','Heraclea Minoa'], bonus:'Fertile soil yields 50% more grain.', risk:'Volcanic ash halts grain harvests for two seasons.', event:'Volcanic ash', shield:'A granary protects your harvest.', guard:'granary',
    land:[[200,208],[382,124],[482,156],[547,112],[755,123],[950,185],[1050,254],[1029,292],[1200,365],[1330,402],[1446,485],[1390,652],[1270,710],[1290,776],[1140,791],[1120,895],[998,907],[908,804],[793,782],[674,734],[606,716],[460,696],[399,657],[421,575],[398,528],[277,480],[289,435],[210,370]],
    coast:[[0,300],[118,376],[187,420],[259,506],[361,538],[402,579],[380,658],[422,701],[494,731],[651,749],[784,803],[959,939],[1020,1024]],
    hills:[[-17,-22],[-10,-27],[-1,-28],[7,-25],[18,-26],[34,-22],[42,9],[29,10]],
    ports:[[307,375],[456,717]]
  },
  cyrene: {
    name:'Cyrenaica', sea:'Libyan Sea', city:'Apollonia', names:['Cyrene','Apollonia','Barca','Euesperides','Taucheira','Berenice','Ptolemais','Aziris','Darnis'], bonus:'Quarries produce twice as much marble.', risk:'Drought cuts farm and olive grove yields by 75% for two seasons.', event:'Summer drought', shield:'Three fountains secure a water reserve.', guard:'fountain', needed:3,
    land:[[221,214],[178,153],[300,83],[559,135],[781,110],[886,166],[1047,202],[1300,320],[1455,325],[1494,531],[1400,627],[1194,755],[1142,846],[1026,848],[976,778],[814,768],[643,690],[546,706],[460,651],[396,585],[307,542],[312,475],[253,414],[240,316]],
    coast:[[0,158],[127,231],[190,345],[178,436],[242,511],[325,564],[420,626],[447,674],[515,715],[559,769],[685,790],[836,809],[890,911],[1227,987]],
    hills:[[-23,-16],[-13,-23],[-3,-28],[9,-31],[21,-31],[32,-27],[38,-6],[34,7]],
    ports:[[325,398],[449,518],[722,822]]
  },
  cimmeria: {
    name:'Cimmeria', sea:'Black Sea', city:'Panticapaeum', names:['Panticapaeum','Chersonesos','Theodosia','Nymphaeum','Phanagoria','Hermonassa','Myrmekion','Tyritake','Gorgippia','Kerkinitis','Olbia','Tanais','Kepoi'], bonus:'Steppe trade doubles market income.', risk:'A harsh winter triples food needs for two seasons.', event:'Harsh winter', shield:'Two granaries keep the city fed.', guard:'granary', needed:2, firstEvent:11,
    land:[[121,178],[224,83],[540,68],[969,152],[1184,213],[1323,306],[1470,384],[1380,451],[1450,582],[1398,622],[1464,723],[1279,780],[1176,857],[1024,803],[965,833],[837,788],[650,744],[568,697],[474,631],[431,572],[349,548],[294,477],[238,431],[318,378],[190,323],[171,228]],
    coast:[[0,143],[88,218],[67,267],[152,355],[198,406],[190,451],[276,490],[326,553],[357,615],[454,659],[561,707],[620,765],[729,790],[823,812],[962,881],[1100,965],[1290,1024]],
    hills:[[-15,-25],[-3,-31],[3,-33],[14,-33],[25,-32],[36,-22],[43,3],[34,8]],
    ports:[[239,306],[466,500],[551,586],[658,911]]
  },
  // Later colonies. Each new terrain painting keeps the shoreline, hills and
  // beaches of the region named in `like`, so they share its land outline.
  // Until a region's own art is bundled, it borrows that region's art.
  propontis: {
    name:'Propontis', sea:'Sea of Marmara', city:'Byzantion', like:'ionia', names:['Byzantion','Chalcedon','Cyzicus','Selymbria','Perinthus','Astacus','Parium','Lampsacus','Proconnesus','Abydos','Sestos','Cardia','Bisanthe'], bonus:'Tuna shoals double the catch. Each fishing wharf also sells 10 drachmas of salt fish.', risk:'Ship fever halves the workforce for two seasons.', event:'Ship fever', shield:'Two physicians keep the sick from spreading it.', guard:'physician', needed:2, loss:'coins', firstEvent:13
  },
  liguria: {
    name:'Liguria', sea:'Ligurian Sea', city:'Massalia', like:'sicily', names:['Massalia','Antipolis','Nikaia','Olbia','Agathe','Tauroeis','Kitharista','Monoikos','Athenopolis','Theline','Rhodanousia','Heraclea'], bonus:'Celtic buyers double pottery and olive oil sales.', risk:'The mistral halves wheat and olive yields for two seasons.', event:'Mistral', shield:'Three sacred groves of cypress break the wind.', guard:'garden', needed:3, firstEvent:14
  },
  iberia: {
    name:'Iberia', sea:'Iberian Sea', city:'Emporion', like:'cyrene', names:['Emporion','Rhode','Hemeroskopeion','Mainake','Alonis','Akra Leuke','Kypsela','Pyrene','Lebedontia'], bonus:'Tartessian silver: every staffed mine earns 12 drachmas.', risk:'A Punic blockade closes the harbours for two seasons.', event:'Punic blockade', shield:'Two barracks crew guard ships for the traders.', guard:'barracks', needed:2, loss:'coins', firstEvent:12
  }
}
for(const r of Object.values(regions))if(r.like){
  const {land,coast,hills,ports}=regions[r.like]
  Object.assign(r,{land,coast,hills,ports})
}
// A later region appears in the game only once its terrain painting and its
// card are bundled. Simulations outside the browser can use every region.
export const playable=id=>typeof ART==='undefined'||!regions[id].like||!!(ART[id]&&ART['landscape-'+id])
// Lend the earlier art to a later region until Codex paints its own.
export const standIns={
  lookout:'outpost','back-lookout':'back-outpost',depot:'outpost','back-depot':'back-outpost',ropewalk:'stoa','back-ropewalk':'back-stoa',
  raider4:'raider1',raider5:'raider1',raider6:'raider3',thracian:'merchant',celt:'scythian',tartessian:'merchant'
}
export function lendArt(art){
  const lend=(want,have)=>{if(!art[want]&&art[have])art[want]=art[have]}
  for(const [id,r] of Object.entries(regions))if(r.like)
    for(const prefix of ['raid-','disaster-','field-'])lend(prefix+id,prefix+r.like)
  for(const [want,have] of Object.entries(standIns))lend(want,have)
}
export function shore(region, x) {
  let c = regions[region].coast
  // Use the outer shoreline where the headlands bend back.
  for (let k=c.length-1;k>0;k--) {
    let [u,v]=c[k-1], [w,z]=c[k]
    if (x>=u) return v+(z-v)*clamp((x-u)/(w-u),0,1)
  }
  return c[0][1]
}
const terrain = new Map()
export function land(region,i,j) {
  const k = region+key(i,j)
  if (terrain.has(k)) return terrain.get(k)
  const {x,y}=point(i,j), polygon=regions[region].land
  let inside=false
  for(let a=0,b=polygon.length-1;a<polygon.length;b=a++) {
    const [ax,ay]=polygon[a], [bx,by]=polygon[b]
    if((ay>y)!==(by>y) && x < (bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside
  }
  if(inside&&regions[region].hills.some(([a,b])=>(i-a)**2+(j-b)**2<=2))inside=false
  terrain.set(k,inside)
  return inside
}
export function portSite(region,i,j) {
  const {x,y}=point(i+.5,j+.5)
  const d=shore(region,x)-y
  return d>=8 && d<38 && regions[region].ports.some(([a,b])=>x>=a&&x<=b)
}
export function portSites(region) {
  let available=[]
  for(let i=-30;i<40;i++)for(let j=0;j<30;j++) if(portSite(region,i,j)) available.push({i,j})
  return available
}
export function cells(i,j,n=1) {
  const out=[]
  for(let a=i;a<i+n;a++)for(let b=j;b<j+n;b++)out.push({i:a,j:b})
  return out
}
export function line(a,b) {
  let {i,j}=a, result=[{i,j}]
  function horizontal(){while(i!==b.i){i+=Math.sign(b.i-i);result.push({i,j})}}
  function vertical(){while(j!==b.j){j+=Math.sign(b.j-j);result.push({i,j})}}
  if(Math.abs(b.i-i)>=Math.abs(b.j-j)){horizontal();vertical()}else{vertical();horizontal()}
  return result
}

export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

const naturalFeatures=new Map()
export function foliage(region) {
  if(naturalFeatures.has(region))return naturalFeatures.get(region)
  const rand=random(492),items=[]
  function tree(x,y,name,w) {
    const t=tile(x,y)
    if(!land(region,t.i,t.j))return
    items.push({...t,x,y,w,name,flip:rand()<.5,base:.09})
  }
  for(let k=0;k<245;k++){
    const cx=rand()*W,cy=rand()*H
    if(Math.hypot((cx-515)/1.7,cy-446)<177&&rand()<.85)continue
    const n=rand()<.52?1:rand()*5
    for(let l=0;l<n;l++){
      const x=cx+(rand()-.5)*83,y=cy+(rand()-.5)*45,r=rand()
      if(r<.22)tree(x,y,'cypress',14+rand()*12)
      else if(r<.56)tree(x,y,'olive',18+rand()*24)
      else if(r<.90)tree(x,y,'pine',30+rand()*45)
      else tree(x,y,'rocks',14+rand()*30)
    }
  }
  for(let k=0;k<150;k++) tree(110+rand()*1300,80+rand()*800,rand()<.8?'olive':'rocks',11+rand()*14)
  for(const [i,j,w,name='cypress'] of [[-12,0,49,'pine'],[-5,-4,32],[-9,3,27],[-9,6,39,'pine'],[-3,6,21],[-4,7,16],[-2,10,30,'olive'],
    [4,10,26],[10,6,34],[11,7,40,'olive'],[13,0,21],[9,-13,45,'olive'],[-7,-5,39,'olive'],[-4,-8,25],
    [1,-4,22],[2,4,14],[-5,9,27],[2,-9,20],[7,-2,20],[7,-6,19],[8,2,17],[3,12,19,'pots'],[0,12,16,'pots'],[5,9,14,'pots']]){
    const {x,y}=point(i,j);tree(x,y,name,w)
  }
  naturalFeatures.set(region,items)
  return items
}
