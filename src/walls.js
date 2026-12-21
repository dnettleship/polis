// The Great City Wall. It runs along a rectangle around the built-up city,
// in four sides that each face one approach. The sea and the hills need no
// wall, roads become gatehouses, and buildings in the way leave gaps until
// they are cleared. The project is saved on the city as g.wall, apart from
// the buildings, so it can stand beside any other wonder.
import {land,clamp,random,regions,key} from './world.js'

export const wallSides=['nw','ne','se','sw']
export const sideNames={nw:'North-west',ne:'North-east',se:'South-east',sw:'South-west'}
// Raid prevention for a side once it has finished each number of stages.
export const wallProtection=[0,0,10,35,65,100]
export const wallUnlock=300,wallWorkers=30,wallPrestige=40,wallHappiness=4
export const wallImages=[null,'wallTrench','wallFoundations','wallMasonry','wallParapet','wall']
// Outer works stay outside the wall: mines, quarries, woods and the harbour.
const outer=new Set(['road','ironMine','copperMine','quarry','timber','harbour','fishery','shipyard','beacon'])
const limits={i:[-44,65],j:[-54,36]}
// Each region's raiders favour the approaches they know.
export const approaches={ionia:['se','sw'],sicily:['ne','nw'],cyrene:['sw','nw'],cimmeria:['nw','ne'],propontis:['nw','ne'],liguria:['ne','nw'],iberia:['sw','nw']}
export const approachText={
  ionia:'Red-sailed ships beach beside the city',
  sicily:'The clans come down from the slopes of Etna',
  cyrene:'Riders cross the dunes from the desert',
  cimmeria:'Horsemen ride in from the open steppe',
  propontis:'Thracian war bands march down from the hills of Thrace',
  liguria:'The Salyan tribes come down from the limestone hills',
  iberia:'Iberian warriors cross the plain from the interior'
}
// A region without its own entry may strike from any side.
export const knownApproaches=region=>approaches[region]??wallSides

// The outward direction of each side, in tile steps.
export const outward={nw:[-1,0],ne:[0,-1],se:[1,0],sw:[0,1]}
// The axis each side runs along.
export const along={nw:[0,1],ne:[1,0],se:[0,1],sw:[1,0]}

// The core of the city, without the outer works and decorations.
export function cityBounds(g,size){
  let i0=Infinity,j0=Infinity,i1=-Infinity,j1=-Infinity
  for(const b of g.buildings){
    if(outer.has(b.type)||b.type.startsWith('decor'))continue
    const n=size(b)
    i0=Math.min(i0,b.i);j0=Math.min(j0,b.j);i1=Math.max(i1,b.i+n-1);j1=Math.max(j1,b.j+n-1)
  }
  return {i0,j0,i1,j1}
}
export function routeBounds(g,size,margin){
  const c=cityBounds(g,size)
  return {i0:clamp(c.i0-margin,...limits.i),j0:clamp(c.j0-margin,...limits.j),
    i1:clamp(c.i1+margin,...limits.i),j1:clamp(c.j1+margin,...limits.j)}
}
// Every tile on the rectangle once, with its side and its place along it.
export function perimeter({i0,j0,i1,j1}){
  const tiles=[]
  for(let j=j0;j<=j1;j++)tiles.push({i:i0,j,side:'nw',t:j-j0})
  for(let i=i0+1;i<=i1;i++)tiles.push({i,j:j0,side:'ne',t:i-i0})
  for(let j=j0+1;j<=j1;j++)tiles.push({i:i1,j,side:'se',t:j-j0})
  for(let i=i0+1;i<i1;i++)tiles.push({i,j:j1,side:'sw',t:i-i0})
  return tiles
}
// open: sea or hill, no wall needed. gate: a road crosses. blocked: a building
// stands in the way. wall: a section to build.
export function classify(g,tile,occ){
  if(!land(g.region,tile.i,tile.j))return 'open'
  const b=occ.get(key(tile.i,tile.j))
  if(b?.type==='road')return 'gate'
  if(b&&b.type!=='wall')return 'blocked'
  return 'wall'
}
export function wallBills(total,gates){
  const r=x=>Math.max(1,Math.round(x))
  const scale=Math.max(1,total/80)
  return [
    {name:'Excavation and survey',seasons:4,cost:{coins:r(200+3*total),food:r(total),wood:r(total/2)}},
    {name:'Stone foundations',seasons:6,cost:{stone:r(2*total),wood:r(total/2),food:r(total)}},
    {name:'Defensive masonry',seasons:8,cost:{stone:r(3*total),iron:r(total/3),food:r(total),coins:r(2*total)}},
    {name:'Parapets and fortified approaches',seasons:6,cost:{stone:r(1.5*total),wood:r(total),iron:r(total/4),bronze:r(total/8)}},
    {name:'Completed walls and gatehouses',seasons:4,cost:{coins:r(500+3*total),stone:r(total),bronze:r(total/8+4*gates),wood:r(8*gates)}}
  ].map((p,k)=>({...p,image:wallImages[k+1],labour:Math.round(p.seasons*wallWorkers*scale)}))
}

// A proposed route with its tiles, sides and bill.
export function survey(g,occ,size,margin){
  const bounds=routeBounds(g,size,margin)
  const tiles=perimeter(bounds).map(t=>({...t,kind:classify(g,t,occ)}))
  const lengths=Object.fromEntries(wallSides.map(id=>[id,tiles.filter(t=>t.side===id&&t.kind!=='open').length]))
  const total=tiles.filter(t=>t.kind!=='open').length
  const gates=tiles.filter(t=>t.kind==='gate').length
  const blocked=tiles.filter(t=>t.kind==='blocked')
  return {...bounds,margin,tiles,lengths,total,gates,blocked,bills:wallBills(total,gates)}
}
// Choose the margin with the fewest buildings in the way.
export function bestMargin(g,occ,size){
  let best=3,fewest=Infinity
  for(let m=2;m<=6;m++){
    const n=survey(g,occ,size,m).blocked.length
    if(n<fewest){fewest=n;best=m}
  }
  return best
}
export const canSurvey=g=>!g.wall&&Math.max(g.best??0,g.pop)>=wallUnlock

export function commitWall(g,occ,size,margin){
  if(!canSurvey(g))return false
  const plan=survey(g,occ,size,margin)
  if(!plan.total)return false
  const {i0,j0,i1,j1,lengths,total,bills}=plan
  g.wall={i0,j0,i1,j1,margin,lengths,total,bills,phase:0,work:{nw:0,ne:0,se:0,sw:0},delivered:{},started:g.turn}
  return true
}

// The live state of each side, read from the saved project and the map.
export function wallState(g,occ,crew=0){
  const w=g.wall
  if(!w)return null
  const tiles=perimeter(w).map(t=>({...t,kind:classify(g,t,occ)}))
  const bill=w.bills[w.phase]
  const sections=wallSides.map(id=>{
    const list=tiles.filter(t=>t.side===id&&t.kind!=='open').sort((a,b)=>a.t-b.t)
    const len=list.length
    const need=bill&&w.lengths[id]?Math.max(1,Math.round(bill.labour*w.lengths[id]/w.total)):0
    const finished=w.phase>=5||!need||w.work[id]>=need
    const stage=Math.min(5,w.phase+(w.phase<5&&finished&&len?1:0))
    const fraction=w.phase>=5?1:need?clamp(w.work[id]/need,0,1):1
    const blocked=list.filter(t=>t.kind==='blocked').length
    const coverage=len?(len-blocked)/len:0
    const protection=len?Math.round(wallProtection[len?stage:0]*coverage):0
    return {id,name:sideNames[id],list,len,need,stage,fraction,blocked,coverage,protection,gates:list.filter(t=>t.kind==='gate').length}
  })
  // Each tile shows the stage its stretch of the side has reached.
  for(const s of sections){
    const built=Math.floor(s.fraction*s.len+1e-9)
    s.list.forEach((t,k)=>{t.stage=t.kind==='blocked'?0:w.phase>=5?5:w.phase+(k<built||s.fraction>=1?1:0)})
  }
  const active=sections.filter(s=>s.len)
  const labourDone=w.bills.slice(0,w.phase).reduce((n,p)=>n+p.labour,0)+(bill?Math.min(bill.labour,wallSides.reduce((n,id)=>n+w.work[id],0)):0)
  const labourTotal=w.bills.reduce((n,p)=>n+p.labour,0)
  const blocked=active.reduce((n,s)=>n+s.blocked,0)
  const complete=w.phase>=5
  const reason=complete?'Complete':g.militia.attacking?'Raid in progress':w.paused?'Construction paused':
    !crew?'No spare workers':w.phase===4&&blocked&&active.every(s=>s.fraction>=1)?'Clear the buildings in the way to finish':''
  const shortage=bill?Object.entries(bill.cost).filter(([k,n])=>(w.delivered[k]||0)+(g.stock[k]||0)<n).map(([k])=>k):[]
  const left=labourTotal-labourDone
  const seasons=crew?Math.ceil(left/crew):Infinity
  return {w,tiles,sections,active,bill,crew,reason,complete,blocked,shortage,seasons,
    percent:Math.floor(100*labourDone/labourTotal),
    protection:active.length?Math.min(...active.map(s=>s.protection)):0,
    covered:active.length?Math.round(100*active.reduce((n,s)=>n+s.fraction*(s.len-s.blocked)/Math.max(1,s.len),0)/active.length):0}
}

// Work this season. Deliveries are cumulative like a wonder's, and labour
// goes first to the chosen side and then around the city in order.
export function buildWall(g,state,rate=1){
  if(!state||state.reason)return
  const w=g.wall,bill=state.bill
  const order=[w.priority,...wallSides].filter((id,k,a)=>id&&a.indexOf(id)===k)
  const need=Object.fromEntries(state.sections.map(s=>[s.id,s.need]))
  const totalNeed=wallSides.reduce((n,id)=>n+need[id],0)
  let ceiling=totalNeed
  for(const [k,n] of Object.entries(bill.cost)){
    const held=w.delivered[k]||0
    const amount=Math.max(0,Math.min(g.stock[k]||0,n-held,w.rush?n:Math.ceil(n/bill.seasons)))
    w.delivered[k]=held+amount
    g.stock[k]-=amount
    ceiling=Math.min(ceiling,Math.floor(totalNeed*w.delivered[k]/n))
  }
  const done=wallSides.reduce((n,id)=>n+Math.min(w.work[id],need[id]),0)
  let labour=Math.min(Math.round(state.crew*rate),Math.max(0,ceiling-done))
  for(const id of order){
    const add=Math.max(0,Math.min(labour,need[id]-w.work[id]))
    w.work[id]+=add;labour-=add
  }
  if(wallSides.some(id=>w.work[id]<need[id]))return
  if(w.phase===4&&state.blocked)return
  w.phase++
  w.work={nw:0,ne:0,se:0,sw:0}
  w.delivered={}
  if(w.phase>=5){
    w.completed=g.turn
    g.prestige=(g.prestige||0)+wallPrestige
    return 'The Great City Wall is complete and dedicated! The city is safe from raids. +'+wallPrestige+' prestige.'
  }
  return 'Great City Wall · '+bill.name+' complete. Next up · '+w.bills[w.phase].name
}
export const fortified=g=>(g.wall?.phase??0)>=5

// The approach a band takes is fixed by its wave, so a warning and the
// arrival agree and reloading cannot change it.
export function raidApproach(g,state){
  const sides=state?.active.length?state.active.map(s=>s.id):wallSides
  const known=knownApproaches(g.region).filter(id=>sides.includes(id))
  const pool=known.length?known:sides
  const draw=random((g.militia.wave+1)*7349+Object.keys(regions).indexOf(g.region)*131+(g.wall?.started??0)*17)
  draw()
  return pool[Math.floor(draw()*pool.length)%pool.length]
}
// Roll once when the band arrives, seeded by the raid, never by the clock.
export function wallRoll(g){
  const draw=random(g.turn*104729+g.militia.wave*7919+Object.keys(regions).indexOf(g.region)*15485863+31)
  draw();draw()
  return Math.floor(draw()*100)
}
