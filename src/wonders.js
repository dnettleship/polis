import {point,shore,land,cells} from './world.js'

// A project belongs to the map building, so saving a colony captures both the
// construction ledger and the footprint, even while the road is disconnected.
const phase=(name,seasons,cost,image)=>({name,seasons,cost,image})
const foot=()=>phase('Foundations',4,{stone:100,wood:60},'trench')
export const wonders={
  colossus:{name:'Colossus of Helios',patron:'Helios',n:6,coast:true,
    site:'On the coast',benefit:'Harbours earn 30% more. Civic pride adds 5 happiness.',
    story:'At sunrise, the first rays strike the torch. Sailors turn to see the bronze guardian of their new home.',
    phases:[foot(),phase('Marble pedestal',4,{stone:180,wood:40},'podium'),
      phase('Iron framework',8,{iron:100},'bronzeFeet'),phase('Bronze casting',8,{bronze:150},'bronzeBody'),
      phase('Gilded crown',4,{gold:10,coins:500},'colossus')]},
  olympion:{name:'Great Temple of Zeus',patron:'Zeus',n:7,
    site:'On open land',benefit:'All temples regain favour each season. Festivals cost half as much.',
    story:'The doors open to a chorus of voices. From every sanctuary in the city, the priests bring offerings to Zeus.',
    phases:[foot(),phase('Sacred steps',4,{stone:140,iron:30},'podium'),
      phase('Colonnade',8,{stone:220,wood:80},'columns'),phase('Roof and pediment',4,{iron:50,cedarwood:30,stone:80},'openTemple'),
      phase('Ivory and gold',4,{ivory:20,gold:20,coins:400},'olympion')]},
  pharos:{name:'Great Pharos',patron:'Poseidon',n:6,coast:true,
    site:'On the coast',benefit:'Harbours earn 50% more. Trade continues through sea storms.',
    story:'As dusk falls, a flame rises above the harbour. A ship on the horizon turns her sails towards the light.',
    phases:[foot(),phase('Breakwater',4,{stone:160,wood:40},'plinth'),
      phase('Lower tower',4,{limestone:60,iron:40},'towerBase'),phase('Lantern tower',8,{stone:100,limestone:40,iron:20},'towerTop'),
      phase('Beacon and mirrors',4,{panes:20,silver:10,coins:350},'pharos')]},
  library:{name:'Great Library',patron:'Athena',n:6,
    site:'On open land',benefit:'Lumber yards, quarries, mines and smelters produce 25% more.',
    story:'A scholar unrolls the first scroll beneath the colonnade. Outside, apprentices line up to learn their letters.',
    phases:[foot(),phase('Scholars’ court',4,{stone:100,wood:60},'plinth'),
      phase('Reading halls',4,{stone:120,iron:30,wood:80},'libraryBase'),phase('Cedar shelves',4,{cedarwood:50,silver:10},'libraryRoof'),
      phase('First collection',4,{papyrus:60,coins:450},'library')]}
}
export const project=g=>g.buildings.find(b=>wonders[b.type])
export const currentPhase=b=>b&&wonders[b.type]?.phases[b.phase??0]
export const totalTime=type=>wonders[type].phases.reduce((n,p)=>n+p.seasons,0)
export const festivalFood=100
export const requiredWorkers=30
export function remainingCosts(b){
  const costs={}
  for(const phase of wonders[b.type].phases.slice(b.phase??0)){
    for(const [key,n] of Object.entries(phase.cost))costs[key]=(costs[key]||0)+n
  }
  for(const [key,n] of Object.entries(b.delivered||{}))costs[key]-=n
  return costs
}
export function siteNearSea(region,i,j,n){
  const {x,y}=point(i+(n-1)/2,j+(n-1)/2)
  const gap=shore(region,x)-y
  return gap>0&&gap<=n*8.5+78
}
const plots=new Map()
export function possiblePlots(region,type){
  const {n,coast}=wonders[type],k=region+type
  if(!plots.has(k)){
    const sites=[]
    for(let i=-44;i<66;i++)for(let j=-54;j<=36;j++){
      if(!land(region,i,j)||coast&&!siteNearSea(region,i,j,n))continue
      if(cells(i,j,n).every(a=>land(region,a.i,a.j)))sites.push({i,j})
    }
    plots.set(k,sites)
  }
  return plots.get(k)
}
export function projectStatus(g,s){
  const b=project(g)
  if(!b)return
  const p=currentPhase(b),connected=s.live.has(b)
  const crew=Math.min(requiredWorkers,Math.max(0,g.pop-s.jobs))
  const finished=wonders[b.type].phases.slice(0,b.phase).reduce((v,a)=>v+a.seasons,0)
  const elapsed=finished+(b.work||0)/requiredWorkers
  const total=totalTime(b.type)
  const shortage=Object.entries(p?.cost||{}).filter(([k,n])=>(b.delivered[k]||0)+(g.stock[k]||0)<n).map(([k])=>k)
  const reason=b.dedicated?'Dedicated':!connected?'Connect a road to the Agora':g.militia.attacking?'Raid in progress':
    !p?'Ready for dedication':b.paused?'Construction paused':!crew?'No spare workers':''
  return {b,p,crew,connected,elapsed,total,shortage,reason,percent:Math.floor(elapsed*100/total)}
}
// Deliveries are cumulative. A short shipment never consumes supplies twice.
// Credit for labour is limited by the least complete part of the current bill.
export function buildSeason(g,s){
  const status=projectStatus(g,s)
  if(!status||status.reason)return
  const {b,p,crew}=status
  const full=p.seasons*requiredWorkers
  let ceiling=full
  for(const [k,need] of Object.entries(p.cost)){
    const held=b.delivered[k]||0
    const amount=Math.min(g.stock[k]||0,need-held,b.priority?need:Math.ceil(need/p.seasons))
    b.delivered[k]=held+amount
    g.stock[k]-=amount
    ceiling=Math.min(ceiling,Math.floor(full*b.delivered[k]/need))
  }
  // Public works speed up the crew.
  b.work=Math.min(ceiling,b.work+Math.round(crew*(s.policy==='works'?1.25:1)))
  if(b.work<full)return
  b.phase++
  b.work=0
  b.delivered={}
  const next=currentPhase(b)
  return wonders[b.type].name+' · '+p.name+' complete. '+(next?'Next up · '+next.name:'Prepare the dedication festival!')
}
export function dedicationGoals(g,s,partners){
  const b=project(g)
  return [['Complete construction',Number(!!b&&!currentPhase(b)),1],['Citizens',g.pop,500],
    ['Trading partners',partners,3],['Happiness',s.happiness,85],['Feast supplies',g.stock.food,festivalFood]]
}
export function dedicate(g,s,partners){
  const status=projectStatus(g,s)
  if(g.stage!==5||!status?.connected||status.b.dedicated||g.militia.attacking||
     dedicationGoals(g,s,partners).some(([,n,target])=>n<target))return false
  g.stock.food-=festivalFood
  status.b.dedicated=true
  status.b.completed=g.turn
  g.stage=6
  return true
}

