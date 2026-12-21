import {cells, key, land, portSite, portSites, regions, line, clamp, foliage, point, random} from './world.js'
import {specialties,localLife} from './regional.js'

import {wonders,project,buildSeason,siteNearSea,possiblePlots,currentPhase,requiredWorkers} from './wonders.js'
import {materials,initMaterials,industry,capacity as storageLimit,mines} from './metals.js'
import {trades,newGoods,newPrices,newStorage,forgeIron,armsLimit,armsBonus,toolUsers,toolShare,toolBoost,wineRates,etnaGrapes,
  tavernHappiness,tavernWine,tavernCap,tavernFood,tavernSailors,domesticHappiness,vessel,policies,policyCooldown} from './economy.js'
import {decorations,isDecor,decorLimits} from './decor.js'
import {perimeter,wallState,buildWall,fortified,raidApproach,wallRoll,sideNames,wallHappiness,wallWorkers} from './walls.js'
import {connection,roadPrice} from './roads.js'

export const buildings = {
  ironMine:{name:'Iron mine',n:3,jobs:8,cost:{coins:105,wood:25,stone:10},info:'Only on the marked iron deposits in the outer hills. Produces 12 iron ore per season, or 16 in Cimmeria. In Iberia it also earns 12 drachmas in silver.'},
  copperMine:{name:'Copper mine',n:3,jobs:8,cost:{coins:105,wood:25,stone:10},info:'Only on the marked copper deposits in the outer hills. Produces 12 copper ore per season, or 16 in Sicily. In Iberia it also earns 12 drachmas in silver.'},
  smelter:{name:'Smelter',n:3,jobs:6,cost:{coins:120,wood:18,stone:20},info:'Choose iron, copper or bronze after building. Each batch uses timber. Import tin to make bronze.'},
  hall: {name:'Agora', icon:'agora', n:5, info:'The public square holds the city treasury. Roads that reach it distribute goods and services. The Agora cannot burn down.'},
  fishery: {name:'Fishing wharf', n:2, cost:{coins:70,wood:20}, jobs:4, info:'A coastal fishing fleet brings in 16 food per season. In the Propontis it lands 32 and sells 10 drachmas of salt fish. Poseidon’s blessing improves the catch.'},
  barracks: {name:'Militia Barracks', icon:'palaestra', n:3, places:6, cost:{coins:100,wood:20,stone:15}, info:'Six militia places. Recruit infantry and, with stables, citizen riders. Recruits remain on duty if their barracks is damaged.'},
  largeBarracks: {name:'Large Barracks', category:'defence', n:5, places:18, unlock:150, cost:{coins:250,wood:50,stone:40}, info:'Takes two seasons with road access. Provides 18 militia places. Train infantry and citizen riders. Only the Large Barracks can recruit noble cavalry, with stables and a noble villa.'},
  road: {name:'Road', n:1, cost:{coins:2}, info:'Connect buildings to the Agora. Drag to lay a continuous road.'},
  house: {name:'Housing', n:2, cost:{coins:35,wood:10}, info:'Starts as a shanty for 4. Connect a shrine or temple and supply water to upgrade. Villas and noble villas also need luxuries, and use them up. A noble villa holds 18.'},
  fountain: {name:'Fountain', n:2, cost:{coins:50,stone:12}, info:'Provides fresh water to homes within 9 tiles. Shanties also need a connected shrine or temple to grow.'},
  physician: {name:'Physician', n:3, cost:{coins:115,wood:20,stone:20}, jobs:4, info:'The iatreion is a Greek physician’s office. Provides healthcare within 9 tiles and helps villas reach the highest level. Two guard the Propontis against ship fever.'},
  park: {name:'Garden', n:2, cost:{coins:40,wood:5,stone:4}, info:'Plant directly against the side of a home to unlock noble villas. A shared corner does not count. Needs no road.'},
  farm: {name:'Wheat farm', n:4, cost:{coins:65,wood:18}, jobs:6, info:'Grows 18 food per season before regional effects. Each unit feeds four citizens.'},
  orchard: {name:'Olive grove', n:3, cost:{coins:65,wood:8}, jobs:4, info:'Produces 5 olives for trade and 6 food each season. Local oil sales earn 8 drachmas, or 16 in Liguria.'},
  granary: {name:'Granary', n:2, cost:{coins:85,wood:24,stone:10}, jobs:2, info:'Stores another 300 food. One protects Sicilian harvests against ash. Two guard against hard winters in Cimmeria.'},
  timber: {name:'Lumber yard', n:3, cost:{coins:70,stone:5}, jobs:5, info:'Build beside mature trees. Supplies 12 timber each season while a nearby tree or planted grove remains.'},
  quarry: {name:'Quarry', n:3, cost:{coins:90,wood:18}, jobs:6, info:'Requires a rocky hillside. Supplies 8 marble each season, doubled in Cyrenaica.'},
  kiln: {name:'Pottery workshop', n:3, cost:{coins:85,wood:15,stone:8}, jobs:4, info:'Makes 5 units of pottery for trade each season. Local sales earn 8 drachmas, or 16 with a connected market. Liguria doubles both. Select a workshop to make fine cups, oil flasks or glazed beads for villas instead.'},
  yard: {name:'Storage yard', n:3, cost:{coins:75,wood:18,stone:6}, info:'Stores an extra 200 each of timber and marble, plus 100 each of pottery, olives, ores and metals.'},
  warehouse: {name:'Trade warehouse', n:4, cost:{coins:110,wood:20,stone:12}, info:'Holds four kinds of luxury and 100 of each imported project material. Two guards protect the building and stock during raids. Connect it to the Agora to supply villas.'},
  market: {name:'Market', n:3, cost:{coins:95,wood:18,stone:10}, jobs:4, info:'Earns 12 drachmas per season, or 24 in Cimmeria. Serves homes within 10 tiles and unlocks resource exchange.'},
  harbour: {name:'Harbour', n:2, cost:{coins:120,wood:35,stone:16}, jobs:8, info:'Takes two seasons with road access. Connect to the Agora to trade with other cities. Coastal traffic earns 20 drachmas per season before bonuses.'},
  theatre: {name:'Theatre', n:6, cost:{coins:200,wood:25,stone:55}, jobs:6, info:'Takes two seasons with road access. Boosts happiness. Stages a play each year while the city has 36 citizens for every theatre. Plays add 4 happiness, and each theatre costs 8 drachmas a season to run them. With imported luxuries, townhouses become villas.'},
  gymnasium: {name:'Gymnasium', n:3, cost:{coins:140,wood:20,stone:30}, jobs:4, info:'Takes two seasons with road access. Send athletes to Olympia every four years. Victories earn prestige, happiness and divine favour.'},
  beacon: {name:'Lighthouse', n:2, cost:{coins:150,wood:20,stone:40}, jobs:2, info:'Keeps trade and fishing open in sea storms. Each harbour earns 8 extra drachmas with a lit beacon.'},
  garden: {name:'Sacred grove', icon:'cypress', n:2, cost:{coins:35,wood:5}, info:'A peaceful grove of cypresses. Each of the first five adds 2 happiness. Three shelter Liguria from the mistral.'},
  remove: {name:'Demolish', n:1, info:'Remove a building or road and recover half its construction cost. The founding Agora is permanent.'}
}
for(const [region,def] of Object.entries(specialties))buildings[def.type]={...def,region}
for(const [type,def] of Object.entries(trades))buildings[type]={...def}
for(const [type,def] of Object.entries(decorations))buildings[type]={name:def.name,n:1,category:'decor',cost:def.cost,unlock:def.unlock,info:def.info}
// Wall tiles appear on the map so they can be selected and built around.
buildings.wall={name:'Great City Wall',icon:'wall',n:1,info:'The city wall. Manage it under Wonders.'}
// Buildings that place no automatic road: they need none, or sit on the wall.
export const roadless=type=>type==='park'||type==='garden'||type==='road'||type==='remove'||type==='wall'||isDecor(type)
export const unlockOf=type=>buildings[type]?.unlock||0
export const unlocked=(g,type)=>Math.max(g.best??0,g.pop)>=unlockOf(type)
for(const [type,def] of Object.entries(wonders))buildings[type]={name:def.name,n:def.n,category:'culture',cost:{coins:250},info:def.benefit}
// Each god's blessing scales with favour and with the size of the sanctuary.
// One function writes the numbers for the rules, chooser, panels and guide.
export const amount=(k,m)=>Math.round(k*m)
export const gods={
  athena:{name:'Athena',influence:'Building',text:m=>'+'+amount(4,m)+' timber and +'+amount(3,m)+' marble per season'},
  poseidon:{name:'Poseidon',influence:'Seafaring',text:m=>'+'+amount(6,m)+' food per fishing wharf and +'+amount(10,m)+' drachmas per harbour per season'},
  demeter:{name:'Demeter',influence:'Farming',text:m=>'+'+amount(5,m)+' food per wheat farm per season'},
  apollo:{name:'Apollo',influence:'Happiness',text:m=>'+'+amount(8,m)+' happiness'},
  zeus:{name:'Zeus',influence:'Protection',text:m=>'Regional disasters destroy '+amount(10,m)+'% less of your stores and cost '+amount(5,m)+' less happiness'},
  hades:{name:'Hades',influence:'Mining',text:m=>'+'+amount(4,m)+' ore per working mine per season'},
  hera:{name:'Hera',influence:'Families',text:m=>'Up to '+amount(2,m)+' more '+(amount(2,m)===1?'arrival':'arrivals')+' per season while the city grows'},
  hermes:{name:'Hermes',influence:'Trade',text:m=>'+'+amount(6,m)+' drachmas for each cargo sold to a foreign city'}
}
for(const god of Object.values(gods))god.gift=god.text(1)
// Cities founded before patrons keep a temple for each of the first four gods.
export const legacyGods=['athena','poseidon','demeter','apollo']
const templeArt={athena:'hall',poseidon:'poseidon2',demeter:'demeter',apollo:'apollo'}
for(const [id,god] of Object.entries(gods))buildings[id]={name:'Temple of '+god.name,icon:templeArt[id]||'temple-'+id,n:4,cost:{coins:160,wood:22,stone:40},info:'Allows homes to upgrade across the city. At normal favour, grants '+god.gift+'. Hold festivals to keep the blessing.'}
// A patron city raises one sanctuary and rebuilds it larger as it grows.
// Each stage unlocks for good the first time the city reaches its population.
export const sanctuaries=[
  {name:'Shrine',n:2,pop:0,factor:.5,cost:{coins:60,wood:10,stone:15}},
  {name:'Temple',n:4,pop:150,factor:1,cost:{coins:160,wood:22,stone:40}},
  {name:'Great temple',n:8,pop:400,factor:1.5,cost:{coins:450,wood:60,stone:120}}
]
// Temples built before patrons have no tier and stay 4 × 4.
export const tierOf=b=>b.tier??1
export const unlockedTier=g=>{
  const best=Math.max(g.best??0,g.pop)
  return sanctuaries.findLastIndex(t=>best>=t.pop)
}
export const sanctuary=(g,id=g.patron)=>g.buildings.find(b=>b.type===id)
// The stage the next placement of this god's sanctuary would build.
export function nextTier(g,id){
  if(!g.patron)return 1
  const current=sanctuary(g,id)
  return current?tierOf(current)+1:0
}
export const sanctuaryName=(id,tier)=>(tier===1?'Temple':tier===2?'Great temple':'Shrine')+' of '+gods[id].name
export const sanctuaryArt=(id,tier)=>tier===0?'shrine-'+id:tier===2?'greatTemple-'+id:buildings[id].icon
export const nameOf=b=>gods[b.type]?sanctuaryName(b.type,tierOf(b)):buildings[b.type].name
export const costOf=b=>gods[b.type]?sanctuaries[tierOf(b)].cost:buildings[b.type].cost||{}
// The name, cost and footprint of the building a tool would place next.
export function toolFor(g,type){
  if(!gods[type])return {name:buildings[type].name,cost:buildings[type].cost,n:buildings[type].n}
  const tier=nextTier(g,type),stage=sanctuaries[Math.min(tier,2)]
  return {name:sanctuaryName(type,Math.min(tier,2)),cost:stage.cost,n:stage.n,tier}
}
export const coastal=t=>t==='harbour'||t==='fishery'
// Each connected theatre stages a yearly play once a third of the citizens
// can fill at least 12 seats in every theatre. While plays are staged they
// add happiness, and each theatre costs drachmas every season to run them.
export const playAudience=12,playHappiness=4,playUpkeep=8
export const playsStaged=(pop,theatres)=>theatres>0&&Math.floor(pop/(3*theatres))>=playAudience
export const festivalCost={coins:300,food:100}
export const festivalDuration=4,festivalHappiness=10
export const festivalPrice=s=>s.wonder==='olympion'?{coins:festivalCost.coins/2,food:festivalCost.food/2}:festivalCost
// The same calendar advances in a campaign's inactive colonies.
function currentFestival(g){
  const event=g.lastFestival
  if(!event)return
  const left=event.turn+festivalDuration-g.turn
  if(left>0)return {...event,left,guests:Math.min(g.pop,40)}
}
export function canHoldFestival(g,s,id){
  const price=festivalPrice(s)
  return !!(Object.hasOwn(gods,id)&&s.n(id)&&!currentFestival(g)&&g.stock.coins>=price.coins&&g.stock.food>=price.food)
}
export function festival(g,s,id){
  if(!canHoldFestival(g,s,id))return false
  purchase(g,festivalPrice(s))
  g.lastFestival={id,turn:g.turn}
  g.favour[id]=100
  record(g,'The festival of '+gods[id].name+' began in the Agora. The city celebrates for a year.')
  return true
}
export const prices = {food:2,wood:3,stone:4,pottery:4,olives:3,...newPrices}
// Pottery workshops can turn their own wares into luxuries for villas. Each
// batch is four shares, the same as an imported cargo, and keeps up to eight.
export const crafts={
  cups:{name:'Fine drinking cups',cost:{pottery:4},buy:'corinth',sell:'kition',price:60,value:32},
  flasks:{name:'Filled oil flasks',cost:{pottery:2,olives:3},buy:'kition',sell:'sardis',price:70,value:40},
  beads:{name:'Glazed beads',cost:{pottery:2,copper:1},buy:'sardis',sell:'corinth',price:80,value:48}
}
export const lot=4,craftLimit=8
export const pressedFlask={pottery:2,oliveOil:2}
// Each villa draws a quarter share of the oldest guarded luxury every season.
// Each noble villa draws half a share of each of its two goods.
export const villaUse=.25,nobleUse=.5
export const craftGrace=4
export const supplyCraft='Supply fine drinking cups, filled oil flasks or glazed beads.'
export const supplySecond='Supply a second kind of luxury.'
// Shares are stored to the nearest hundredth so that quarter shares never drift.
export const shares=n=>Math.round(n*100)/100
export const cargo = Object.keys(prices)
export const stocks = ['coins',...cargo]
export const seasonLength=18
const constructionTypes=new Set(['theatre','largeBarracks','gymnasium','council','harbour','shipyard'])
export const needsConstruction=type=>constructionTypes.has(type)
export const constructionDuration=2*seasonLength
export function constructionStage(b){
  return b.buildLeft>seasonLength?'Foundations':b.buildLeft>0?'Scaffold':''
}
// Only connected sites in the active city receive construction time.
export function advanceConstruction(s,elapsed){
  let changed=false
  for(const b of s.constructionSites){
    const stage=constructionStage(b)
    b.buildLeft=Math.max(0,b.buildLeft-elapsed)
    // A new theatre joins the next annual gathering, never a show in progress.
    if(stage&&!b.buildLeft&&b.type==='theatre')b.firstShowTurn=s.turn+4-s.turn%4
    if(stage!==constructionStage(b))changed=true
  }
  return changed
}
export const offeringCost=50
export const disasterInterval=16
export const disasterDuration=2
export const quakeInterval=80
// Zeus shields stores and spirits, but never below zero: a disaster stays a loss.
export function disasterImpact(g,safe,shield=0){
  const resource=regions[g.region].loss??(g.region==='ionia'?'coins':'food')
  return {resource,percent:clamp((safe?10:30)-amount(10,shield),0,100),happiness:clamp((safe?5:20)-amount(5,shield),0,100)}
}
export const levels=['Shanty','House','Townhouse','Villa','Noble villa']
export const resourceNames = {coins:'Drachmas',food:'Food',wood:'Timber',stone:'Marble',pottery:'Pottery',olives:'Olives',...newGoods,people:'Citizens',happiness:'Happiness'}
export function initStock(g){
  for(const k of cargo)g.stock[k]??=0
  initMaterials(g)
}
export const seasons=['Spring','Summer','Autumn','Winter']
export const eclipseTurn=2*seasons.length
export function date(g){return seasons[g.turn%4]+', '+(650-Math.floor(g.turn/4)>0?(650-Math.floor(g.turn/4))+' BC':(Math.floor(g.turn/4)-649)+' AD')}
// Older saves omit the footprint of theatres and warehouses.
export const size = b => gods[b.type]?sanctuaries[tierOf(b)].n:b.type==='theatre'?b.n??4:b.type==='warehouse'?b.n??3:buildings[b.type].n
export const center = b => ({i:b.i+(size(b)-1)/2,j:b.j+(size(b)-1)/2})
export const signature = b=>key(b.i,b.j)
export function createGame(region='ionia',name=regions[region].city,starter=false,turn=0,patron) {
  if(starter)patron='athena'
  const g={region,name,turn,founded:turn,...(gods[patron]?{patron}:{}),eclipse:0,craftGrace:0,progress:0,pop:starter?84:8,stage:0,prestige:0,best:starter?84:8,events:[],buildings:[],militia:newMilitia(turn),favour:{},luxuries:{},
    stock:starter?{coins:1250,food:240,wood:180,stone:95}:{coins:1050,food:150,wood:150,stone:90}}
  initStock(g)
  const add=(type,i,j)=>g.buildings.push({type,i,j})
  function road(i,j,x,y){
    for(const p of line({i,j},{i:x,j:y})) if(!g.buildings.some(b=>b.i===p.i&&b.j===p.j))add('road',p.i,p.j)
  }
  add('hall',-2,-2)
  road(-3,-3,3,-3);road(-3,3,3,3);road(-3,-3,-3,3);road(3,-3,3,3)
  if(starter){
    road(-10,3,14,3);road(3,-14,3,11);road(-8,-4,-8,8);road(-8,8,8,8)
    road(-1,11,9,11);road(1,11,1,12)
    road(9,-11,9,4);road(-3,-8,12,-8);road(-3,-8,-3,-3);road(-8,-3,-3,-3)
    ;[[-7,-2],[-7,0],[-5,0],[-7,4],[-5,4],[4,4],[6,4],[4,6],[6,6],
      [-2,-7],[0,-7],[4,0],[7,0],[4,-3]].forEach(([a,b])=>add('house',a,b))
    g.buildings.push({type:'athena',i:-5,j:-12,tier:1});g.favour.athena=60
    add('market',-2,4);add('fountain',1,5)
    add('harbour',1,13);add('timber',-11,-1)
    add('orchard',4,-7);add('farm',10,-7);add('farm',4,-12)
    add('garden',0,9);g.buildings.push({type:'warehouse',i:10,j:11,n:buildings.warehouse.n})
  } else {
    add('house',-2,4);add('house',0,4);add('fountain',4,0)
  }
  record(g, 'Founding families have arrived in '+name+'.')
  return g
}
export function record(g,message) {
  g.events.unshift({date:date(g),message})
  g.events.length=Math.min(g.events.length,20)
}
export function neighbours(a,b){
  const x=Math.abs(center(a).i-center(b).i),y=Math.abs(center(a).j-center(b).j)
  const d=(size(a)+size(b))/2
  return Math.max(x,y)===d&&Math.min(x,y)<d
}
const adjacent=(b,fn)=>{
  const n=size(b)
  for(let d=0;d<n;d++){
    fn(b.i-1,b.j+d);fn(b.i+n,b.j+d);fn(b.i+d,b.j-1);fn(b.i+d,b.j+n)
  }
}
// Trees under the proposed building will be cleared and cannot supply it.
const treeOffsets=cells(-2,-2,5).filter(({i,j})=>Math.max(Math.abs(i),Math.abs(j))===2)
function nearTrees(trees,i,j){
  return treeOffsets.some(p=>trees.has(key(i+1+p.i,j+1+p.j)))
}
function onHillside(region,i,j){
  return regions[region].hills.some(([a,b])=>(a-i-1)**2+(b-j-1)**2<=20)
}
// Only selected outer hills contain ore. Each resource has its own deposits.
export function deposits(region,type){
  const indices=type==='ironMine'?(region==='cimmeria'?[0,4,6]:[0,4]):
    (region==='sicily'?[1,5,7]:[1,5])
  return indices.map(i=>regions[region].hills[i])
}
export function depositIndex(region,type,i,j){
  return deposits(region,type).findIndex(([a,b])=>(a-i-1)**2+(b-j-1)**2<=16)
}
// Use the same terrain rules for the overlay, the build preview and the actual purchase.
export function sites(g,s,type){
  let candidates=[]
  if(wonders[type])candidates=possiblePlots(g.region,type)
  if(mines.includes(type))for(const [i,j] of deposits(g.region,type))candidates.push(...cells(i-5,j-5,9))
  if(coastal(type))candidates=portSites(g.region)
  if(buildings[type].coast&&!wonders[type])candidates=shoreSites(g.region,buildings[type].n)
  if(type==='quarry')for(const [i,j] of regions[g.region].hills)candidates.push(...cells(i-5,j-5,9))
  if(type==='timber')for(const tree of s.trees.values()){
    for(const p of treeOffsets)candidates.push({i:tree.i-1-p.i,j:tree.j-1-p.j})
  }
  const seen=new Set(),choices=[]
  for(const {i,j} of candidates){
    const k=key(i,j)
    if(seen.has(k))continue
    seen.add(k)
    if(mines.includes(type)&&depositIndex(g.region,type,i,j)<0)continue
    if(type==='quarry'&&!onHillside(g.region,i,j))continue
    const n=buildings[type].n
    if(cells(i,j,n).some(p=>s.occ.has(signature(p))||!coastal(type)&&!land(g.region,p.i,p.j)))continue
    choices.push({i,j,...point(i+(n-1)/2,j+(n-1)/2)})
  }
  return choices
}
// Plots beside the sea for a shipyard, found once per region and size.
const shores=new Map()
export function shoreSites(region,n){
  const k=region+n
  if(!shores.has(k)){
    const list=[]
    for(let i=-44;i<66;i++)for(let j=-54;j<=36;j++)
      if(siteNearSea(region,i,j,n)&&cells(i,j,n).every(a=>land(region,a.i,a.j)))list.push({i,j})
    shores.set(k,list)
  }
  return shores.get(k)
}
// Use up a season of guarded luxuries. The order of the rest is kept.
function consume(held,guarded,use){
  for(const id of guarded){
    held[id]=shares(held[id]-use[id])
    if(held[id]<=0)delete held[id]
  }
  return held
}
// Each working craft workshop makes at most one batch, in saved building
// order. Ingredients are spent only when the whole batch fits in store.
export function craftBatches(g,s,stock,luxuries){
  const status=new Map()
  for(const b of g.buildings){
    const recipe=crafts[b.craft]
    if(b.type!=='kiln'||!recipe||!s.live.has(b))continue
    const held=luxuries[b.craft]||0
    // Flask makers fill their jars with pressed oil when the city has it.
    const cost=b.craft==='flasks'&&(stock.oliveOil||0)>=pressedFlask.oliveOil?pressedFlask:recipe.cost
    const missing=Object.keys(cost).find(r=>(stock[r]||0)<cost[r])
    let problem
    if(s.staff<.5)problem='Needs workers'
    else if(!s.luxuryCapacity)problem='Needs a connected trade warehouse'
    else if(held>craftLimit-lot)problem='Stores full · '+held+' shares held'
    else if(!held&&Object.keys(luxuries).length>=s.luxuryCapacity)problem='Warehouse full · Build another trade warehouse'
    else if(missing)problem='Needs '+cost[missing]+' '+(resourceNames[missing]||materials[missing]).toLowerCase()
    if(problem){status.set(b,problem);continue}
    for(const [r,v] of Object.entries(cost))stock[r]-=v
    luxuries[b.craft]=shares(held+lot)
    status.set(b,'Making '+lot+' shares of '+recipe.name.toLowerCase()+' next season')
  }
  return status
}
// Give a city that had noble villas before crafts a few seasons under the
// old rule. The date is saved once, so reloading never restarts it.
export function initCrafts(g){
  if(g.craftGrace!==undefined)return
  g.craftGrace=g.turn+craftGrace
  g.craftGrace=analyse(g).nobles?g.turn+craftGrace:0
}
// Flood the road network from every Agora entrance. Buildings never relay a connection.
export function analyse(g) {
  const constructionSites=[],playhouses=[]
  let occ=new Map(),roads=new Map(),live=new Set(),queue=[],counts={}
  for(const b of g.buildings) {
    for(const p of cells(b.i,b.j,size(b))) occ.set(signature(p),b)
    if(b.type==='road')roads.set(signature(b),b)
  }
  // The wall's tiles count as occupied, except where a road makes a gate.
  if(g.wall)for(const t of perimeter(g.wall)){
    const k=key(t.i,t.j)
    if(land(g.region,t.i,t.j)&&!occ.has(k))occ.set(k,{type:'wall',i:t.i,j:t.j,wall:true})
  }
  const scenery=foliage(g.region).filter(o=>!occ.has(signature(o)))
  const trees=new Map(),idle=new Set()
  for(const o of scenery)if(o.name==='pine'||o.name==='cypress'||(o.name==='olive'&&o.w>=24))trees.set(signature(o),o)
  for(const b of g.buildings)if(!b.burned&&(b.type==='garden'||b.type==='orchard')){
    for(const p of cells(b.i,b.j,size(b)))trees.set(signature(p),p)
  }
  function visit(i,j) {
    const b=roads.get(key(i,j))
    if(b&&!live.has(b)){live.add(b);queue.push(b)}
  }
  adjacent(g.buildings[0],visit)
  for(const b of queue) adjacent(b,visit)
  let jobs=0
  for(const b of g.buildings){
    if(b.type==='road'||b.burned)continue
    if(b.type==='hall'||b.type==='park'||isDecor(b.type))live.add(b)
    adjacent(b,(i,j)=>{if(live.has(roads.get(key(i,j)))) live.add(b)})
    if(b.type==='timber'&&!nearTrees(trees,b.i,b.j)){
      idle.add(b);live.delete(b)
    }
    if(live.has(b)){
      if(b.buildLeft>0){
        live.delete(b)
        constructionSites.push(b)
        continue
      }
      if(b.type==='theatre'&&(b.firstShowTurn??0)<=g.turn)playhouses.push(b)
      counts[b.type]=(counts[b.type]||0)+1
      jobs+=buildings[b.type].jobs||0
    }
  }
  const n=t=>counts[t]||0
  const monument=project(g),wonder=monument?.dedicated?monument.type:null
  const productivity=wonder==='library'?1.25:1
  const temple=Object.keys(gods).some(id=>n(id))
  const luxuryCapacity=4*n('warehouse')
  const luxuries=Object.keys(g.luxuries||{}).slice(0,luxuryCapacity)
  // Cities that had noble villas before crafts keep the old two-kind rule for
  // a few seasons. Without a saved date there is no grace period.
  const grace=g.turn<(g.craftGrace??0)?g.craftGrace-g.turn:0
  const craft=luxuries.find(k=>crafts[k])
  // Noble villas use the oldest craft and the oldest other luxury.
  const nobleGoods=grace?luxuries.slice(0,2):craft?[craft,luxuries.find(k=>k!==craft)].filter(Boolean):[]
  const nobleReady=nobleGoods.length===2
  const festival=currentFestival(g)
  const blessing=id=>!n(id)?0:festival?.id===id?3:g.favour[id]>=80?2:g.favour[id]<25?-1:1
  // The blessing level scaled by the size of the sanctuary that grants it.
  const scale={}
  for(const b of live)if(gods[b.type])scale[b.type]=sanctuaries[tierOf(b)].factor
  const boon=id=>blessing(id)*(scale[id]??0)
  const bless=(id,k)=>amount(k,boon(id))
  // Index the live service buildings once, so each home checks only the few
  // that can serve it rather than every building in the city.
  const services={fountain:[],market:[],physician:[],park:[],square:[],well:[],pleasant:[]}
  for(const a of g.buildings)if(live.has(a)){
    if(services[a.type])services[a.type].push(a.type==='park'?a:center(a))
    const effect=decorations[a.type]?.effect
    if(effect==='well'||effect==='pleasant')services[effect].push(a)
  }
  const near=(b,t,d)=>{
    const c=center(b)
    return services[t].some(a=>Math.hypot(a.i-c.i,a.j-c.j)<=d)
  }
  // A proposed home receives the same services as a built one on this plot.
  function housingAt(b,connected){
    const fountain=near(b,'fountain',9),well=near(b,'well',decorLimits.wellRadius),wet=fountain||well
    const market=near(b,'market',10),care=near(b,'physician',9)
    const park=services.park.some(a=>neighbours(a,b))
    let level=!connected||!wet||!temple?0:!market?1:!n('theatre')||!luxuries.length?2:!care||!park||!nobleReady?3:4
    // A well alone waters a house, never a townhouse.
    if(!fountain&&level>1)level=1
    const plaza=near(b,'square',6),pleasant=near(b,'pleasant',decorLimits.pleasantRadius)
    const max=connected?[4,8,12,14,18][level]+(plaza&&level>=1?2:0):0
    return {wet,fountain,well,market,care,park,plaza,pleasant,max,level}
  }
  let homes=new Map(),capacity=0,water=0,trade=0,health=0,nobles=0,villas=0,plazas=0,pleasant=0
  for(const b of g.buildings)if(b.type==='house'){
    const home=housingAt(b,live.has(b))
    homes.set(b,home)
    const {max,wet,market,care,level}=home
    if(max){capacity+=max;water+=+wet;trade+=+market;health+=+care;nobles+=+(level===4);villas+=+(level===3);plazas+=+home.plaza;pleasant+=+home.pleasant}
  }
  const region=regions[g.region],guardCount=n(region.guard)+(region.guard==='barracks'?n('largeBarracks'):0)
  const safe=guardCount>=(region.needed||1)||g.region==='ionia'&&wonder==='pharos'
  const first=region.firstEvent??12
  // Keep the first regional date, then return in the same season every four years.
  const phase=(g.turn-first)%disasterInterval
  const until=g.turn<first?first-g.turn:disasterInterval-phase
  const weatherLeft=g.turn<first?0:Math.max(0,disasterDuration-phase)
  const weather=weatherLeft>0
  const danger=weather&&!safe
  const local=localLife(g,n,weather,until)
  // Ship fever keeps half the workers at home.
  const staff=Math.min(1,g.pop/Math.max(1,jobs))*(danger&&g.region==='propontis'?.5:1)
  // The council's policy applies only while its house is connected.
  const policy=n('council')&&policies[g.policy?.id]?g.policy.id:'none'
  // Forges work from the iron already in store, so their tools never depend
  // on this season's ore. Each forge makes tools or arms, or stands idle.
  const forges=new Map()
  let ironUsed=0,toolsMade=0,arms=0
  for(const b of live){
    if(b.type!=='blacksmith')continue
    const mode=b.mode||'tools',amount=Math.floor(forgeIron*staff)
    if(mode==='idle'){forges.set(b,'Forge idle');continue}
    if(!amount){forges.set(b,'Needs workers');continue}
    if(g.stock.iron-ironUsed<forgeIron){forges.set(b,'Needs '+forgeIron+' iron');continue}
    ironUsed+=forgeIron
    if(mode==='arms'){arms++;forges.set(b,arms>armsLimit?'Arms stored · Only two forges add strength':'Arming the militia · +'+armsBonus+'% defence')}
    else{toolsMade+=amount;forges.set(b,'Forging '+amount+' tools a season')}
  }
  const toolDemand=Math.ceil(toolUsers.reduce((k,t)=>k+n(t),0)/toolShare)
  const toolsUsed=Math.min(toolDemand,(g.stock.tools||0)+toolsMade)
  const tools=toolDemand?1+toolBoost*toolsUsed/toolDemand:1
  const crafted=productivity*tools
  const farmYield=g.region==='sicily'&&danger?0:(g.region==='sicily'?27:18)+bless('demeter',5)
  const foodFactor=danger&&g.region==='cyrene'?.25:danger&&g.region==='liguria'?.5:1
  const storm=danger&&g.region==='ionia'
  const blockade=danger&&g.region==='iberia'
  const maritime=wonder==='pharos'?1.5:wonder==='colossus'?1.3:1
  const fleet=Math.min(vessel.limit,g.fleet||0)
  const privilege=policy==='merchants'?1.2:1
  const portProfit=storm||blockade?0:Math.round(maritime*privilege*(1+vessel.income*fleet)*((g.region==='ionia'?30:20)+(n('beacon')?8:0)+bless('poseidon',10)))
  const catchSize=storm?0:(g.region==='propontis'?32:16)+bless('poseidon',6)
  const fishing=catchSize*n('fishery')
  // Flocks graze on any ground. Drought and ash leave them untouched.
  let foldWool=0
  for(const b of live)if(b.type==='sheepfold')foldWool+=(g.region==='cyrene'||g.region==='cimmeria'?6:4)+(onHillside(g.region,b.i,b.j)?2:0)
  const foldFood=5*n('sheepfold')
  const farming=policy==='agriculture'?1.2:1
  const yieldFood=Math.floor(farming*staff*((farmYield*n('farm')*tools+6*n('orchard'))*foodFactor+fishing+local.food+foldFood))
  const meals=Math.ceil(Math.ceil(g.pop/4)*(danger&&g.region==='cimmeria'?3:1)*(policy==='settlement'?1.15:1))
  const marketProfit=Math.round((g.region==='cimmeria'?24:12)*privilege)
  // Celtic buyers in Liguria pay double for jars and oil.
  const celtic=g.region==='liguria'?2:1
  const potteryProfit=(n('market')?16:8)*celtic
  // A workshop making luxuries gives up its ordinary pottery and sales.
  const potters=n('kiln')-[...live].filter(b=>b.type==='kiln'&&crafts[b.craft]).length
  const silver=g.region==='iberia'?12*(n('ironMine')+n('copperMine')):0
  const saltFish=g.region==='propontis'?10*n('fishery'):0
  const plays=playsStaged(g.pop,playhouses.length),playCost=plays?playUpkeep*playhouses.length:0
  const stalls=Math.min(decorLimits.stalls,n('decorFruitStall'))
  const soldiers=militiaSize(g.militia)
  const policyCost={military:3*soldiers,agriculture:25,culture:40}[policy]||0
  const horsesBred=n('stables')?Math.floor(staff*((g.region==='cyrene'?4:2)*n('stables')+(g.region==='cimmeria'?Math.min(2,n('outpost')):0))):0
  const delta={
    coins:-playCost-policyCost+12+Math.floor(g.pop/6)+decorLimits.stallCoins*stalls+Math.floor(staff*(portProfit*n('harbour')+marketProfit*n('market')+8*celtic*n('orchard')*foodFactor+potteryProfit*potters*tools+silver+saltFish+local.coins+(n('harbour')?tavernSailors*n('tavern'):0))),
    food:4+yieldFood-meals-tavernFood*n('tavern')-2*n('stables'),
    wood:Math.max(0,3+Math.floor(staff*12*n("timber")*crafted)+bless('athena',4)),
    stone:Math.max(0,2+Math.floor(staff*(g.region==='cyrene'?16:8)*n("quarry")*crafted)+bless('athena',3)),
    pottery:Math.floor(staff*5*potters*tools),
    olives:Math.floor(staff*5*n('orchard')*foodFactor),
    wool:Math.floor(staff*foldWool),
    vintage:Math.floor(staff*((wineRates[g.region]||3)*n('winery')+(g.region==='sicily'?etnaGrapes*Math.min(n('winery'),n('vineyard')):0))),
    oliveOil:0,
    tools:toolsMade-toolsUsed,
    horses:horsesBred
  }
  // Each press turns six olives into four jars of oil.
  for(const b of live){
    if(b.type!=='olivePress')continue
    const amount=Math.floor(4*staff)
    if(!amount)forges.set(b,'Needs workers')
    else if(g.stock.olives+delta.olives<6)forges.set(b,'Needs 6 olives')
    else{delta.olives-=6;delta.oliveOil+=amount;forges.set(b,'Pressing 6 olives into '+amount+' oil a season')}
  }
  const workshops=industry(g,{n,staff,delta,live,ore:bless('hades',4),tin:local.tin},crafted)
  delta.iron-=ironUsed
  // Taverns pour first, then the wealthy households. Lamps burn oil in every home.
  const wineHeld=g.stock.vintage+delta.vintage
  const tavernsPoured=Math.min(n('tavern'),Math.floor(wineHeld/tavernWine))
  const householdWine=villas+nobles?Math.ceil((villas+nobles)/4):0
  const wineServed=wineHeld-tavernsPoured*tavernWine>=householdWine&&householdWine>0
  delta.vintage-=tavernsPoured*tavernWine+(wineServed?householdWine:0)
  const lamps=homes.size?Math.ceil(g.pop/60):0
  const oilServed=lamps>0&&g.stock.oliveOil+delta.oliveOil>=lamps
  if(oilServed)delta.oliveOil-=lamps
  const tavernJoy=Math.min(tavernCap,tavernHappiness*n('tavern')+tavernWine*tavernsPoured)
  const goods=Object.keys(newGoods)
  const capacityByResource={food:300+300*n('granary'),wood:200+200*n('yard'),stone:150+200*n('yard'),
    pottery:100+100*n('yard'),olives:100+100*n('yard'),...Object.fromEntries(goods.map(k=>[k,newStorage.base+newStorage.yard*n('yard')]))}
  // Losing access to a store pauses deliveries. Existing goods remain available to spend.
  const storedDelta={...delta}
  for(const r in capacityByResource){
    storedDelta[r]=clamp(delta[r],-g.stock[r],Math.max(0,capacityByResource[r]-g.stock[r]))
  }
  for(const r in materials)storedDelta[r]=clamp(delta[r],-g.stock[r],Math.max(0,storageLimit({n},r)-g.stock[r]))
  const rations=g.stock.food+delta.food>=0
  // The city uses one share of each guarded kind a season. Villas draw on
  // the oldest kind, and noble villas on their own pair.
  const luxuryUse=Object.fromEntries(luxuries.map(id=>[id,1]))
  if(villas)luxuryUse[luxuries[0]]+=villas*villaUse
  for(const id of nobleGoods)luxuryUse[id]+=nobles*nobleUse
  for(const id in luxuryUse)luxuryUse[id]=shares(luxuryUse[id])
  const luxurySeasons=id=>Math.ceil(g.luxuries[id]/(luxuryUse[id]||1))
  // Forecast next season's batches from the stores they will find.
  const after={...g.stock}
  for(const r in storedDelta)after[r]+=storedDelta[r]
  const crafting=craftBatches(g,{live,staff,luxuryCapacity},after,consume({...g.luxuries},luxuries,luxuryUse))
  const luxuryBonus=Math.min(12,3*luxuries.length)
  const olympicBonus=g.lastGames&&g.turn<g.lastGames.turn+4?g.lastGames.wins*prize.happiness:0
  const eclipse=g.turn>=eclipseTurn&&g.turn<eclipseTurn+seasons.length?(g.eclipse??0):0
  const houses=Math.max(1,n('house'))
  // Decorations and squares add a little, never as much as a service.
  const decor=Math.round(decorLimits.pleasant*pleasant/houses)+Math.min(decorLimits.monument,n('decorHelmet')+n('decorBanner'))
  const civic=Math.round(6*plazas/houses)+tavernJoy+(oilServed?domesticHappiness:0)+(wineServed?domesticHappiness:0)+(fortified(g)?wallHappiness:0)+
    (policy==='culture'?6:policy==='merchants'?-5:0)
  const morale=clamp(51+eclipse+(wonder==='colossus'?5:0)+luxuryBonus+local.happiness+olympicBonus+(festival?festivalHappiness:0)+(plays?playHappiness:0)+bless('apollo',8)+Math.round((20*water+12*trade+5*health)/Math.max(1,n('house')))
    +Math.min(10,n('theatre')*10)+Math.min(10,n('garden')*2)+decor+civic-(rations?0:42),0,100)
  const shield=boon('zeus')
  const happiness=Math.max(0,morale-(weather?disasterImpact(g,safe,shield).happiness:0))
  // Hera brings more families only while there is food, space and safety.
  const growth=!rations?-Math.min(8,Math.ceil(g.pop/8)):g.pop>capacity?-Math.min(g.pop-capacity,6):
    danger?0:clamp((happiness>=80?6:happiness>=65?4:2)+bless('hera',2)+(policy==='settlement'?2:0),0,capacity-g.pop)
  // A wonder's crew is mustered first. The wall takes the spare hands left.
  const site=project(g)
  const wonderCrew=site&&!site.dedicated&&!site.paused&&live.has(site)&&!g.militia.attacking&&currentPhase(site)?Math.min(requiredWorkers,Math.max(0,g.pop-jobs)):0
  const wall=wallState(g,occ,Math.min(wallWorkers,Math.max(0,g.pop-jobs-wonderCrew)))
  // The fleet guards an Ionian coast, where raiders come by sea.
  const edge=Math.min(50,armsBonus*Math.min(armsLimit,arms)+(policy==='military'?15:0)+5*Math.min(2,n('stables'))+(g.region==='ionia'?vessel.defence*fleet:0))
  const altarSlow=Math.min(decorLimits.altarSlow,Math.floor(n('decorAltar')/2))
  return {occ,roads,live,queue,scenery,trees,idle,n,jobs,staff,homes,housingAt,capacity,water,trade,health,nobles,villas,temple,happiness,luxuries,luxuryUse,luxurySeasons,luxuryCapacity,luxuryBonus,grace,nobleGoods,crafting,potters,delta,capacityByResource,storedDelta,meals,rations,
    growth:Math.max(4-g.pop,growth),plays,playCost,safe,danger,weather,weatherLeft,until,portProfit,farmYield,catchSize,blessing,boon,shield,local,workshops,wonder,olympicBonus,
    turn:g.turn,constructionSites,connected:b=>live.has(b)||constructionSites.includes(b),playhouses,guardCount,policy,policyCost,forges,tools,toolDemand,toolsUsed,arms,fleet,edge,wall,wonderCrew,altarSlow,plazas,pleasant,decor,civic,tavernJoy,tavernsPoured,wineServed,oilServed,householdWine,lamps,stalls,horsesBred,festival}
}
export function mission(g,s) {
  if(g.stage===5)return {title:'The Age of Heroes',goals:[['Reach 500 citizens',g.pop,500],['Reach 85% happiness',s.happiness,85],['Dedicate a wonder',0,1]]}
  const count=(t,v=1)=>[s.n(t),v]
  const population=v=>['Reach '+v+' citizens',g.pop,v]
  return [
    {title:'A New Colony',gold:150,goals:[['Connect a harbour',...count('harbour')],['Build a granary',...count('granary')],population(150)]},
    {title:'Local Industry',gold:240,goals:[['Open a lumber yard',...count('timber')],['Open a quarry',...count('quarry')],['Plant two olive groves',...count('orchard',2)]]},
    {title:'Civic Life',gold:300,goals:[['Develop a noble villa',s.nobles,1],['Supply water to 12 homes',s.water,12],['Reach 90% happiness',s.happiness,90]]},
    {title:'A Maritime Power',gold:500,goals:[['Light a lighthouse',...count('beacon')],['Connect two harbours',...count('harbour',2)],population(250)]},
    {title:'A Thriving Polis',gold:1000,goals:[population(400),['Store 500 food',g.stock.food,500],['Reach 95% happiness',s.happiness,95]]}
  ][g.stage]
}
export function complete(g,s) {
  if(g.stage>=5)return // The last chapter ends at a player-led dedication.
  const m=mission(g,s)
  if(m&&m.goals.every(([,x,y])=>x>=y)){
    g.stock.coins+=m.gold;g.stage++
    const msg=m.title+' complete! +'+m.gold+' drachmas'
    record(g,msg)
    return msg
  }
}
// All colonies use the same four-year calendar, even when founded mid-cycle.
export const prize={prestige:10,happiness:5,favour:15}
export const entryCost=count=>({coins:40*count,food:10*count})
const olympiad=4*seasons.length
export const nextGames=g=>g.turn+olympiad-g.turn%olympiad
const athletes=['Ariston','Milon','Lykos','Damon','Kleon','Theron','Nikon','Philon','Doros','Iason','Leon','Glaukos']
export function olympicTeam(g){
  const turn=nextGames(g),training=Math.min(8,turn-g.turn)
  const index=turn/olympiad-1+Object.keys(regions).indexOf(g.region)
  // Each generation has a different strongest event.
  return ['runner','discus'].map((image,i)=>({
    image,event:i?'Discus':'Footrace',name:athletes[(index*2+i)%athletes.length],
    chance:i===index%2?20+10*training:25+5*training
  }))
}
export function sendAthletes(g,s,entries){
  if(g.delegation||!s.n('gymnasium'))return false
  const team=olympicTeam(g).filter(a=>entries.includes(a.image))
  if(!team.length||team.length!==entries.length||!purchase(g,entryCost(team.length)))return false
  g.delegation={turn:nextGames(g),team}
  record(g,team.map(a=>a.name).join(' and ')+' left for the Olympic Games in '+date(g.delegation)+'.')
  return true
}
export function resolveGames(g){
  if(!g.turn||g.turn%olympiad||g.lastGames?.turn===g.turn)return
  if(!g.delegation){
    record(g,'The Olympic Games opened at Olympia. Send a team from a gymnasium under Culture for the next Games.')
    return
  }
  if(g.delegation.turn!==g.turn)return
  // Roll per event, independent of the other entry and stable across reloads.
  const roll=random(g.turn*7919+Object.keys(regions).indexOf(g.region)*104729)
  const draws={runner:roll(),discus:roll()}
  const team=g.delegation.team.map(a=>({...a,won:draws[a.image]*100<a.chance}))
  const winners=team.filter(a=>a.won),wins=winners.length
  g.lastGames={turn:g.turn,team,wins}
  delete g.delegation
  if(wins){
    g.prestige+=wins*prize.prestige
    for(const id in gods)if(!g.patron||id===g.patron)g.favour[id]=Math.min(100,(g.favour[id]??60)+wins*prize.favour)
  }
  const message=wins?'Olympic victory! '+winners.map(a=>a.name+' ('+a.event+')').join(' and ')+
    ' won +'+wins*prize.prestige+' prestige, +'+wins*prize.happiness+' happiness for a year and +'+wins*prize.favour+' favour with '+(g.patron?gods[g.patron].name:'each god')+'.':
    'Olympic Games · '+team.map(a=>a.name).join(' and ')+' returned from Olympia without a wreath.'
  record(g,message)
  return message
}
// Charge the initial loss just once. Building protection during the event
// can restore production but cannot retroactively recover lost stores.
function regionalDisaster(g,s){
  const {resource,percent}=disasterImpact(g,s.safe,s.shield)
  const lost=Math.ceil(g.stock[resource]*percent/100)
  g.stock[resource]-=lost
  g.lastDisaster={turn:g.turn,resource,percent,lost,pending:true}
  const r=regions[g.region]
  return r.event+'! Lost '+lost+' '+resourceNames[resource].toLowerCase()+'. '+(s.safe?r.shield:r.risk)
}

function earthquake(g,s){
  const targets=g.buildings.filter(b=>!b.burned&&!wonders[b.type]&&!isDecor(b.type)&&!['road','hall','park','garden'].includes(b.type))
  const count=Math.min(targets.length,Math.max(2,Math.ceil(targets.length*.15)))
  const draw=random(g.turn*1031+targets.length)
  const types=[]
  for(let i=0;i<count;i++){
    const [b]=targets.splice(Math.floor(draw()*targets.length),1)
    ruin(b,g.turn,s)
    b.quake=true
    types.push(b.type)
  }
  g.lastQuake={turn:g.turn,types,pending:true}
  return 'Earthquake! '+(count?count+(count===1?' building collapsed.':' buildings collapsed.'):'All buildings survived.')
}

// Rank seasonal news so that one event never hides another. Every notice is
// kept in the chronicle, and the game shows them in this order.
const urgency={raid:0,disaster:1,quake:1,progress:2,games:2,famine:3,dismissal:3,forecast:4,favour:5,sanctuary:5,passed:6,olympics:7,fair:8}
export function seasonNotices(g,s=analyse(g),deliveries,elapsed=seasonLength) {
  // Live play already advances work each frame. Simulations take a whole season.
  if(elapsed&&advanceConstruction(s,elapsed))s=analyse(g)
  // An unattended season can advance without opening its report (simulations,
  // imported saves). Never present an expired forecast as a new emergency.
  if(g.lastDisaster?.pending)delete g.lastDisaster.pending
  if(g.lastQuake?.pending)delete g.lastQuake.pending
  for(const [r,v] of Object.entries(s.storedDelta))g.stock[r]+=v
  const progress=buildSeason(g,s)
  const walling=buildWall(g,s.wall,s.policy==='works'?1.25:1)
  const launched=shipyards(g,s)
  if(s.policy==='culture')g.prestige=(g.prestige||0)+1
  consume(g.luxuries,s.luxuries,s.luxuryUse)
  craftBatches(g,s,g.stock,g.luxuries)
  // Announce a stage the first time the city's peak reaches its milestone.
  const opened=sanctuaries.findLastIndex(t=>(g.best??0)>=t.pop)
  g.best=Math.max(g.best??0,g.pop)
  g.pop+=s.growth;g.turn++
  g.best=Math.max(g.best,g.pop)
  const notices=[]
  // Some events record themselves in the chronicle. The rest are recorded here.
  const note=(kind,text,logged=false)=>{
    if(!text)return
    if(!logged)record(g,text)
    notices.push({kind,text})
  }
  const before={}
  for(const id in gods)if(s.n(id)){
    before[id]=g.favour[id]??60
    g.favour[id]=clamp(before[id]+(s.wonder==='olympion'?2:-3+(s.altarSlow||0)),0,100)
  }
  const games=resolveGames(g)
  note('games',games,true)
  // An Olympic victory can restore favour this season, so warn only afterwards.
  for(const id in before)if(before[id]>=35&&g.favour[id]<35)note('favour',gods[id].name+' is losing favour. Hold a festival under Temples.')
  const tier=unlockedTier(g)
  if(g.patron&&tier>opened)note('sanctuary',sanctuaries[tier].pop+' citizens! You can now raise a '+sanctuaries[tier].name.toLowerCase()+' to '+gods[g.patron].name+'. Upgrade under Temples.')
  const r=regions[g.region]
  if(s.until===1)note('disaster',regionalDisaster(g,s))
  else if(s.until===3&&!s.safe)note('forecast',r.event+' expected in two seasons. '+r.shield)
  else if(s.weatherLeft===1&&s.danger)note('passed','The '+r.event.toLowerCase()+' has passed.')
  if(!s.rations&&g.turn%4===0)note('famine','Food shortage! Build farms or buy food at the market.')
  if(!g.delegation&&s.n('gymnasium')&&nextGames(g)-g.turn===8)
    note('olympics','Two years until the Olympic Games. Send athletes now for a full training camp.')
  const raid=advanceRaid(g,s)
  note('raid',raid,true)
  if(g.turn%quakeInterval===0)note('quake',earthquake(g,s))
  // Continuous trade can replace expiring luxuries in this very season.
  // Check the villas only once deliveries and damage are both known.
  deliveries?.()
  const dismissal=reconcileCavalry(g)
  const result=g.militia.outcome
  if(dismissal&&result?.losses&&result.turn===g.turn)result.dismissal=dismissal
  note('dismissal',dismissal,true)
  if(!raid&&g.region==='cyrene'&&g.turn%4===0)note('fair','The Libyan horse fair has opened at the Agora.')
  note('progress',progress)
  note('progress',walling)
  note('fair',launched)
  return notices.sort((a,b)=>urgency[a.kind]-urgency[b.kind]).map(n=>n.text)
}
// Each staffed shipyard works one season on its vessel.
function shipyards(g,s){
  let launched=0
  for(const b of g.buildings){
    if(b.type!=='shipyard'||b.order===undefined||!s.live.has(b)||s.staff<.5)continue
    b.order++
    if(b.order>=vessel.seasons){delete b.order;g.fleet=(g.fleet||0)+1;launched++}
  }
  if(launched)return (launched===1?'A merchant vessel was launched':launched+' merchant vessels were launched')+' from the shipyard. The fleet now numbers '+g.fleet+'.'
}
export function commissionVessel(g,s,b){
  const building=g.buildings.filter(o=>o.type==='shipyard'&&o.order!==undefined).length
  if(b?.type!=='shipyard'||b.order!==undefined||!s.live.has(b)||(g.fleet||0)+building>=vessel.limit||!purchase(g,vessel.cost))return false
  b.order=0
  record(g,'The shipyard began a new merchant vessel.')
  return true
}
// The council can change its policy every two years.
export function setPolicy(g,s,id){
  const left=g.policy?Math.max(0,g.policy.since+policyCooldown-g.turn):0
  if(!s.n('council')||!Object.hasOwn(policies,id)||left||(g.policy?.id??'none')===id)return false
  g.policy={id,since:g.turn}
  record(g,'The council adopted a new policy · '+policies[id].name+'.')
  return true
}
// The single most important notice of the season.
export function step(g,s,deliveries){return seasonNotices(g,s,deliveries)[0]}
export function costFor(type,amount=1){
  return Object.fromEntries(Object.entries(buildings[type].cost||{}).map(([r,c])=>[r,c*amount]))
}
export function plan(g,s,type,start,end=start,options={}) {
  const {i,j}=start
  if(type==='remove'){
    const target=s.occ.get(key(i,j))
    return {type,target,tiles:target?cells(target.i,target.j,size(target)):[start],
      error:!target?'Choose a building or road':target.type==='hall'?'The founding Agora is permanent':wonders[target.type]?'Manage this site under Wonders':target.type==='wall'?'Manage the city wall under Wonders':null}
  }
  const isRoad=type==='road'
  // A patron's larger sanctuary may cover its predecessor, which it replaces.
  const god=gods[type],tool=toolFor(g,type),tier=god?tool.tier:undefined
  const replaces=god&&g.patron?sanctuary(g,type):undefined
  const tiles=isRoad?line(start,end).filter(p=>!s.roads.has(signature(p))):cells(i,j,tool.n)
  const cost=god?{...tool.cost}:costFor(type,isRoad?tiles.length:1)
  // Public works raise the timber and marble every new building needs.
  if(s.policy==='works'&&!isRoad)for(const r of ['wood','stone'])if(cost[r])cost[r]=Math.ceil(cost[r]*1.15)
  const missing=Object.keys(cost).filter(r=>cost[r]>g.stock[r])
  let error
  if(!tiles.length)error='Road already built'
  else if(wonders[type]&&project(g))error='One wonder per colony'
  else if(wonders[type]&&g.stage!==5)error='Finish the first five chapters to build a wonder'
  else if(wonders[type]?.coast&&!siteNearSea(g.region,i,j,buildings[type].n))error='Choose a site beside the sea'
  else if(mines.includes(type)&&depositIndex(g.region,type,i,j)<0)error='Choose a marked '+(type==='ironMine'?'iron':'copper')+' deposit in the outer hills'
  else if(buildings[type].region&&type!==s.local.type)error='Only available in '+regions[buildings[type].region].name
  else if(coastal(type)&&!portSite(g.region,i,j))error='Choose a highlighted beach'
  else if(god&&!g.patron&&!legacyGods.includes(type))error=god.name+' has no temple in this older city'
  else if(god&&!g.patron&&sanctuary(g,type))error='This deity already has a temple'
  else if(god&&g.patron&&type!==g.patron)error=gods[g.patron].name+' is the patron of this city'
  else if(god&&tier>2)error='The great temple is already built'
  else if(replaces?.burned)error='Repair the '+nameOf(replaces).toLowerCase()+' first'
  else if(god&&g.patron&&unlockedTier(g)<tier)error='Reach '+sanctuaries[tier].pop+' citizens to build a '+sanctuaries[tier].name.toLowerCase()
  else if(type==='quarry'&&!onHillside(g.region,i,j))error='Quarries need a rocky hillside'
  else if(type==='timber'&&!nearTrees(s.trees,i,j))error='Leave mature trees beside the yard'
  else if(!unlocked(g,type))error='Reach '+unlockOf(type)+' citizens to build a '+buildings[type].name.toLowerCase()
  else if(type==='council'&&g.buildings.some(b=>b.type==='council'))error='One council house per city'
  else if(buildings[type].coast&&!wonders[type]&&!siteNearSea(g.region,i,j,tool.n))error='Choose a site beside the sea'
  // Mark the tiles in the way, so a large footprint shows where it clashes.
  const blocked=isRoad?[]:tiles.filter(p=>!coastal(type)&&!land(g.region,p.i,p.j)||s.occ.has(signature(p))&&s.occ.get(signature(p))!==replaces)
  if(error);
  else if(!coastal(type)&&tiles.some(p=>!land(g.region,p.i,p.j)))error='Choose open land'
  else if(blocked.length)error='This space is occupied'
  else if(missing.length)error='Need more '+missing.map(r=>resourceNames[r].toLowerCase()).join(' and ')
  let connected=type==='park'||isDecor(type)
  // The proposal has the footprint of the building it would place.
  const shape={i,j,type,...(type==='theatre'||type==='warehouse'?{n:tool.n}:{}),...(god&&g.patron?{tier:Math.min(tier,2)}:{})}
  if(!isRoad)adjacent(shape,(a,b)=>{if(s.live.has(s.roads.get(key(a,b))))connected=true})
  const proposal={...shape,tiles,cost,error,blocked,detached:!isRoad&&!connected}
  if(god&&g.patron)proposal.replaces=replaces
  if(type==='house')proposal.level=s.housingAt(proposal,connected).level
  // Lay the cheapest road to the network. Existing roads cost nothing.
  if(options.autoRoad&&!isRoad&&!connected&&!roadless(type)&&(!error||error.startsWith('Need more'))){
    const route=connection(g,s,{i,j,n:tool.n})
    if(route===null)proposal.noRoute=true
    else if(route.length){
      proposal.route=route
      proposal.buildCost={...cost}
      proposal.cost={...cost,coins:(cost.coins||0)+roadPrice*route.length}
      proposal.detached=false
      const short=Object.keys(proposal.cost).filter(r=>proposal.cost[r]>g.stock[r])
      proposal.error=short.length?'Need '+short.map(r=>proposal.cost[r]-g.stock[r]+' more '+resourceNames[r].toLowerCase()).join(' and '):null
    }
  }
  return proposal
}
export function apply(g,p) {
  if(p.error)return
  if(p.type==='remove'){
    const idx=g.buildings.indexOf(p.target)
    if(idx<=0)return
    g.buildings.splice(idx,1)
    if(!p.target.burned)for(const [r,c] of Object.entries(costOf(p.target)))g.stock[r]+=Math.floor(c/2)
    reconcileCavalry(g)
  } else {
    if(gods[p.type])g.favour[p.type]??=60
    for(const [r,c] of Object.entries(p.cost))g.stock[r]-=c
    // The old sanctuary goes only once the new one is paid for and placed.
    // Favour and any festival belong to the god, so both carry over.
    if(p.replaces)g.buildings.splice(g.buildings.indexOf(p.replaces),1)
    if(p.type==='road')g.buildings.push(...p.tiles.map(({i,j})=>({type:'road',i,j})))
    else if(needsConstruction(p.type))g.buildings.push({type:p.type,i:p.i,j:p.j,...(p.n?{n:p.n}:{}),buildLeft:constructionDuration})
    else if(wonders[p.type])g.buildings.push({type:p.type,i:p.i,j:p.j,phase:0,delivered:{},work:0,started:g.turn})
    else if(p.tier!=null)g.buildings.push({type:p.type,i:p.i,j:p.j,tier:p.tier})
    else if(p.type==='warehouse')g.buildings.push({type:p.type,i:p.i,j:p.j,n:p.n})
    else g.buildings.push({type:p.type,i:p.i,j:p.j})
    if(p.route)g.buildings.push(...p.route.map(({i,j})=>({type:'road',i,j})))
  }
}
export function exchange(g,s,r,buy) {
  if(!s.n('market')||!prices[r])return false
  const amount=buy?10:-10,price=prices[r]*amount*(buy?1:.5)
  if(g.stock.coins<price||g.stock[r]+amount<0||(buy&&g.stock[r]+amount>s.capacityByResource[r]))return false
  g.stock[r]+=amount
  g.stock.coins-=price
  return true
}

export const bands={
  ionia:{name:'Maeander Reavers',image:'raider0',target:'coins',hoplite:6,peltast:3,melee:'sabre',ranged:'dart',share:.33},
  sicily:{name:'Etna Hill Clans',image:'raider1',target:'stone',hoplite:5,peltast:4,melee:'axe',ranged:'dart',share:.25},
  cyrene:{name:'Red Dune Raiders',image:'raider2',target:'food',hoplite:4,peltast:5,melee:'sabre',ranged:'dart',share:.5},
  cimmeria:{name:'Steppe Riders',image:'raider3',target:'wood',hoplite:4,peltast:6,melee:'sabre',ranged:'bow',share:.45},
  propontis:{name:'Thracian War Bands',image:'raider4',target:'food',hoplite:3,peltast:7,melee:'sabre',ranged:'dart',share:.4},
  liguria:{name:'Salyan Hill Tribes',image:'raider5',target:'coins',hoplite:5,peltast:5,melee:'axe',ranged:'dart',share:.3},
  iberia:{name:'Iberian Warriors',image:'raider6',target:'stone',hoplite:5,peltast:4,melee:'sabre',ranged:'dart',share:.35}
}
export const units={hoplite:{coins:65,wood:6,iron:5},peltast:{coins:45,wood:8},cavalry:{coins:400,iron:10}}
const unitKeys=Object.keys(units)
export const militiaSize=m=>m.hoplite+m.peltast+(m.cavalry||0)
export const unitPower=(band,key)=>key==='cavalry'?12:band[key]
export const fortuneLimit=10
const strength=(band,m)=>unitKeys.reduce((n,key)=>n+unitPower(band,key)*m[key],0)
export function newMilitia(turn=0){
  return {hoplite:0,peltast:0,cavalry:0,price:150,peace:0,next:turn+10,wave:0,attacking:false,last:''}
}
// Equal chances of a positive or negative swing, with no tie at parity.
// The roll is seeded by the raid itself, so reloading cannot change it.
export function raidFortune(region,turn,wave){
  const draw=random(turn*7919+wave*104729+Object.keys(regions).indexOf(region)*15485863)
  draw()
  const roll=Math.floor(draw()*2*fortuneLimit)-fortuneLimit
  return roll<0?roll:roll+1
}
export const raiderCount=force=>Math.max(1,Math.ceil(force/2))
export function raiderRoles(band,n){
  const ranged=n<2?0:clamp(Math.round(n*band.share),1,n-1)
  return {melee:n-ranged,ranged}
}
// Defence is scored on everyone who mustered. Casualties already shown in
// the field are absent from the live roster and still count in the report.
function muster(m){
  return Object.fromEntries(unitKeys.map(k=>[k,(m[k]||0)+(m.rangedLosses?.[k]||0)]))
}
export function defence(g,s=analyse(g)){
  const m=g.militia,band=bands[g.region],total=militiaSize(m)
  const places=s.n('barracks')*buildings.barracks.places+s.n('largeBarracks')*buildings.largeBarracks.places
  const cap=Math.max(4,Math.floor(g.pop/6)),limit=Math.min(places,cap)
  // Arms, stables, the fleet and the council's policy strengthen every soldier.
  const edge=s.edge||0
  const power=Math.round(strength(band,muster(m))*(100+edge)/100)
  const force=m.force??Math.min(4*cap,10+Math.floor(g.pop/23)+m.wave*3)
  const close=power*(100-fortuneLimit)<force*100&&power*(100+fortuneLimit)>=force*100
  const walls=fortified(g)
  const approach=raidApproach(g,s.wall)
  const side=s.wall?.sections.find(x=>x.id===approach)
  return {band,total,limit,cavalryLimit:s.nobles+riderPlaces*s.n('stables'),power,force,close,edge,raiders:raiderCount(force),
    remaining:walls&&!m.attacking?Infinity:m.next-g.turn,peace:Math.max(0,m.peace-g.turn),fortified:walls,approach,wallProtection:side?.len?side.protection:0}
}
// A pure forecast lets the renderer show the same losses as an unwatched
// raid. Late reinforcements can change the outcome, never undo a volley.
export function raidResult(g,force=g.militia.force??defence(g).force){
  const m=g.militia,band=bands[g.region],start=muster(m)
  const total=militiaSize(start),power=strength(band,start)*(100+(m.edge||0))/100
  const raiders=raiderCount(force),wave=m.wave
  // Old raids already in progress keep their original odds. Only the arrival
  // of a new band rolls fortune, never drawing a frame or opening a save.
  const fortune=m.fortune??0
  const effective=power*(100+fortune)/100
  const won=effective>=force
  const losses={hoplite:0,peltast:0,cavalry:0,raiders:0}
  if(total&&force>0){
    // Fortune can change which side prevails. Use the actual balance of
    // forces for the scale of losses within that outcome.
    const ratio=power/force
    const lost=won?Math.min(total-1,Math.round(total*.28/(ratio*ratio))):
      Math.max(1,Math.round(total*(.8-.4*ratio)))
    // Rotate fractional losses across raids. Start mixed cavalry forces
    // halfway through the rotation so a lone rider is not always lost first.
    const offset=(wave+(start.cavalry?Math.floor(total/2):0))%total
    let assigned=0,people=0
    for(const k of unitKeys){
      people+=start[k]
      const share=Math.floor((lost*people+offset)/total)
      losses[k]=share-assigned
      assigned=share
    }
    losses.raiders=won?Math.min(raiders,Math.ceil(raiders*(1-.5/ratio))):
      Math.min(raiders-1,Math.max(1,Math.round(raiders*.4*ratio)))
  }
  const roles=raiderRoles(band,raiders)
  const hits=Math.min(roles.ranged,Math.max(0,total-1),Math.ceil(militiaSize(losses)/2))
  const front=Math.min(hits,losses.hoplite)
  const light=Math.min(hits-front,losses.peltast)
  const volley=m.volley?{cavalry:0,...m.volley}:{
    hoplite:front,peltast:light,cavalry:hits-front-light,
    raiders:Math.min(start.peltast,roles.melee,Math.ceil(losses.raiders/2))
  }
  for(const k of Object.keys(losses))losses[k]=Math.max(losses[k],volley[k])
  return {kind:won?'victory':'loss',turn:g.turn,progress:0,gold:0,force,raiders,power,fortune,...start,losses,volley}
}

export const impacts=[.38,.51]
export function raidProgress(g){
  const offset=g.militia.raidOffset||0
  return offset+(1-offset)*g.progress/seasonLength
}
export function volleyLossesAt(volley,f){
  if(!volley||f<impacts[0])return {hoplite:0,peltast:0,cavalry:0,raiders:0}
  if(f>=impacts[1])return volley
  // The last peltast must finish the second throw before leaving the field.
  return {hoplite:Math.ceil(volley.hoplite/2),peltast:Math.floor(volley.peltast/2),cavalry:Math.floor((volley.cavalry||0)/2),raiders:Math.ceil(volley.raiders/2)}
}
export function advanceVolleys(g){
  const m=g.militia
  if(!m.attacking||m.rangedLosses?.complete)return false
  const f=raidProgress(g)
  if(f<impacts[0])return false
  if(m.rangedLosses&&f<impacts[1])return false
  m.volley??=raidResult(g).volley
  const loss=volleyLossesAt(m.volley,f)
  for(const k of unitKeys)m[k]=(m[k]||0)-(loss[k]||0)+(m.rangedLosses?.[k]||0)
  if(m.sponsors)m.sponsors.length=m.cavalry
  m.rangedLosses={...loss,complete:f>=impacts[1]}
  return true
}
function endAttack(m){
  m.attacking=false
  delete m.raidOffset
  delete m.force
  delete m.fortune
  delete m.volley
  delete m.rangedLosses
}
function purchase(g,cost){
  if(!Object.entries(cost).every(([r,v])=>g.stock[r]>=v))return false
  for(const [r,v] of Object.entries(cost))g.stock[r]-=v
  return true
}
// Each stables trains two citizen riders, paid in horses rather than by a villa.
export const riderPlaces=2,riderCost={coins:180,iron:5,horses:4}
function noblePlots(s){
  return [...s.homes].filter(([,home])=>home.level===4).map(([b])=>signature(b))
}
function stablePlaces(g,s){
  return g.buildings.filter(b=>b.type==='stables'&&s.live.has(b)).flatMap(b=>Array.from({length:riderPlaces},(_,k)=>'stables:'+signature(b)+':'+k))
}
// Riders share one battlefield unit but draw from separate recruitment pools.
function riderSponsor(g,s,unit){
  const m=g.militia,sponsors=m.sponsors??noblePlots(s).slice(0,m.cavalry||0)
  const plots=unit==='citizenRider'?stablePlaces(g,s):noblePlots(s)
  return plots.find(id=>!sponsors.includes(id))
}
export const recruits={...units,citizenRider:riderCost}
export function canRecruit(g,d,unit,s=analyse(g)){
  if(!Object.hasOwn(recruits,unit)||d.total>=d.limit||d.fortified)return false
  if(unit==='cavalry'&&!s.n('largeBarracks'))return false
  if(unit==='cavalry'||unit==='citizenRider'){
    if(!s.n('stables')||!riderSponsor(g,s,unit))return false
  }
  return Object.entries(recruits[unit]).every(([r,n])=>(g.stock[r]||0)>=n)
}
// A rider belongs to a specific villa. A vacant place at a different villa
// cannot keep that rider on duty when their own household downgrades.
export function reconcileCavalry(g){
  const m=g.militia
  if(!m.cavalry)return
  const sim=analyse(g),plots=[...noblePlots(sim),...stablePlaces(g,sim)]
  const previous=m.sponsors??plots.slice(0,m.cavalry)
  m.sponsors=previous.filter(id=>plots.includes(id))
  const released=m.cavalry-m.sponsors.length
  if(!released)return
  m.cavalry=m.sponsors.length
  // A rider who just stood down cannot be lost in a pending volley.
  if(m.volley)m.volley.cavalry=Math.min(m.volley.cavalry||0,m.cavalry+(m.rangedLosses?.cavalry||0))
  const message=released===1?'One cavalryman stood down after his villa lost noble status or his stables closed.':
    released+' cavalrymen stood down after their villas lost noble status or their stables closed.'
  record(g,message)
  return message
}
export function recruit(g,unit){
  const s=analyse(g),d=defence(g,s)
  if(!canRecruit(g,d,unit,s)||!purchase(g,recruits[unit]))return false
  if(unit==='cavalry'||unit==='citizenRider'){
    const sponsors=g.militia.sponsors??=noblePlots(s).slice(0,g.militia.cavalry||0)
    sponsors.push(riderSponsor(g,s,unit))
    unit='cavalry'
  }
  g.militia[unit]=(g.militia[unit]||0)+1
  if(g.militia.attacking)g.militia.edge=s.edge
  return true
}
export function tribute(g){
  const m=g.militia
  if(m.peace>g.turn||fortified(g)||!purchase(g,{coins:m.price}))return false
  m.last='Paid '+m.price+' drachmas to the '+bands[g.region].name+' for four years of peace.'
  record(g,m.last)
  if(m.attacking)m.outcome={kind:'tribute',turn:g.turn,progress:g.progress,gold:m.price,force:m.force,raiders:raiderCount(m.force),...muster(m),volley:m.rangedLosses}
  m.price=Math.ceil(m.price*1.5)
  endAttack(m)
  m.next=m.peace=g.turn+16
  return true
}
// The saved "burned" turn marks a repairable ruin, regardless of cause.
function ruin(b,turn,s){
  if(b.type==='house')b.oldLevel=s.homes.get(b).level
  b.burned=turn
}
function advanceRaid(g,s){
  const d=defence(g,s),m=g.militia
  let message
  if(m.attacking)m.edge=s.edge||0
  if(m.attacking){
    const result=m.outcome=raidResult(g,d.force)
    const losses=result.losses
    for(const k of unitKeys)m[k]=result[k]-losses[k]
    if(m.sponsors)m.sponsors.length=m.cavalry
    if(result.kind==='victory'){
      message='The militia repelled the '+d.band.name+'. The city is safe.'
    }else{
      // Keep the original losses available after repairs and later deliveries.
      const loot=[]
      result.stolen={}
      for(const r of stocks){
        const stolen=Math.ceil(g.stock[r]*(r===d.band.target?.43:.18))
        result.stolen[r]=stolen
        g.stock[r]-=stolen
        if(r==='coins')result.gold=stolen
        if(stolen)loot.push(stolen+' '+resourceNames[r].toLowerCase())
      }
      const exposed=Object.keys(g.luxuries||{}).slice(s.luxuryCapacity)
      result.luxuriesLost=exposed.length
      for(const id of exposed)delete g.luxuries[id]
      if(exposed.length)loot.push('unguarded luxury goods')
      const targets=g.buildings.filter(b=>!b.burned&&!wonders[b.type]&&!isDecor(b.type)&&!['road','hall','park','garden'].includes(b.type)&&!(b.type==='warehouse'&&s.live.has(b)))
      const count=Math.min(targets.length,Math.max(3,Math.ceil(targets.length*.36)))
      result.burned=count
      for(let k=0;k<count;k++){
        const idx=(g.turn*31+k*67)%targets.length
        ruin(targets.splice(idx,1)[0],g.turn,s)
      }
      message=d.band.name+' burned '+count+' buildings and fled'+(loot.length?' with '+loot.join(', '):'')+'. The Agora survived.'
      m.loss=g.turn
    }
    message+=' Casualties · Militia '+militiaSize(losses)+' · Raiders '+losses.raiders+'.'
    endAttack(m)
    m.last=message;m.next=g.turn+12;m.wave++
  }else if(d.fortified){
    // A finished wall turns every band away before it reaches the city.
    if(m.next<=g.turn)m.next=g.turn+12
  }else if(d.remaining<=0){
    const side=s.wall?.sections.find(x=>x.id===d.approach)
    const protection=side?.len?side.protection:0
    const roll=s.wall?wallRoll(g):100
    if(roll<protection){
      // Turned back at the wall: no battle, no losses, no tribute.
      m.repelled={turn:g.turn,approach:d.approach,protection,roll,band:d.band.name,stage:side.stage}
      message='The walls turned back the '+d.band.name+' at the '+sideNames[d.approach].toLowerCase()+' approach. The defences there gave '+protection+'% protection. No one was hurt.'
      m.last=message;m.next=g.turn+12;m.wave++
    }else{
      m.attacking=true;m.force=d.force;m.edge=s.edge||0
      m.fortune=raidFortune(g.region,g.turn,m.wave)
      if(s.wall)m.breach={turn:g.turn,approach:d.approach,protection,roll}
      message=d.band.name+' are here!'+(s.wall?' They broke through the '+sideNames[d.approach].toLowerCase()+' approach.':'')+' Recruit militia or pay tribute before next season.'
    }
  }else if(d.remaining===3){
    message=d.band.name+' approach'+(s.wall?' from the '+sideNames[d.approach].toLowerCase()+'. The defences there give '+d.wallProtection+'% protection':'')+'. Open Defence to prepare.'
  }
  if(message)record(g,message)
  return message
}
export function repairCost(list){
  const cost={}
  for(const b of list)if(b.burned)for(const [r,n] of Object.entries(costOf(b))){
    cost[r]=(cost[r]||0)+Math.ceil(n/2)
  }
  return cost
}
export function repair(g,list){
  if(!purchase(g,repairCost(list)))return false
  for(const b of list){delete b.burned;delete b.oldLevel;delete b.quake}
  return true
}
