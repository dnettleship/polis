import {center,seasonLength,signature} from './game.js'
import {point,clamp} from './world.js'
import {goods,visitingPorts} from './trade.js'
import {harbourRoad} from './people.js'

// One call per half-year. Keep a berth and cargo manifest for this voyage
// even when a second order is filled while the trader is ashore.
const period=2*seasonLength,landAt=6,leaveAt=28,clearAt=34
const clock=g=>g.turn*seasonLength+g.progress
export const nextVisitDue=g=>g.voyage&&clock(g)>=g.voyage.at+period

const traders={
  athens:['Philon','Greek'],sparta:['Dorieus','Greek'],thebes:['Pammenes','Greek'],corinth:['Glaukos','Greek'],
  memphis:['Hori','Egyptian'],caere:['Venel','Etruscan'],carthage:['Hanno','Punic'],
  tyre:['Abibaal','Punic'],kition:['Pnytagoras','Greek'],sardis:['Gyges','Greek']
}

export function scheduleVisit(data,sim){
  const city=data.games[data.current],now=clock(city),last=city.voyage
  const sites=[...sim.live].filter(b=>b.type==='harbour')
  const ports=sites.length?visitingPorts(data,sim):[]
  if(!ports.length){delete city.voyage;return}
  const index=ports.findIndex(p=>p.id===last?.id)
  const berth=sites.findIndex(b=>signature(b)===last?.berth)
  const cycles=last?Math.floor((now-last.at)/period):0
  if(index<0||berth<0||cycles!==0){
    const continuing=index>=0&&berth>=0&&cycles>0
    const order=ports[continuing?(index+cycles)%ports.length:0]
    const site=sites[continuing?(berth+cycles)%sites.length:0]
    city.voyage={...order,at:continuing?last.at+cycles*period:now,berth:signature(site)}
  }
  const {id,good,inbound,at}=city.voyage
  const origin=ports.find(p=>p.id===id).origin
  const site=sites.find(b=>signature(b)===city.voyage.berth)
  const [name,style]=traders[id]||['Alexias','Greek']
  const cargo=goods[good].toLowerCase(),{i,j}=center(site)
  const seed=[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))%1000000,0)
  const person={k:-200000-seed,name,image:'trader'+style,site,origin,place:'Harbour',
    job:'Trader from '+origin,tongue:style,activity:inbound?'Showing samples of '+cargo+' to local buyers':'Looking for a supplier of '+cargo,
    returning:'Heading back to the ship for the voyage home',
    opinion:inbound?'I brought '+cargo+' across the sea. Let’s see what price it fetches here.':'My crew left room in the hold for your '+cargo+'. We sail on the next tide.'}
  return {at,site,origin,person,centre:point(i,j),road:harbourRoad(site,sim,seed),ship:'ship'+style,
    manifest:(inbound?'Bringing ':'Seeking ')+cargo}
}

// Project the end of the jetty and the harbour door on the two paintings.
// The trader crosses the jetty, passes through the customs house and joins
// the connected street. Retrace the same path before casting off.
function ashore(visit,view,elapsed){
  const {person,centre,road}=visit
  const back=elapsed>(landAt+leaveAt)/2
  const time=Math.min(elapsed-landAt,leaveAt-elapsed)
  const rear=view.turn===1||view.turn===2,side=view.turn>1?1:-1
  let a,b,u
  if(time<3){
    const {x,y}=view.project(centre)
    a={x:x+side*72,y:y+(rear?-76:16)}
    b={x:x+side*12,y:y+(rear?-45:-14)}
    u=time/3
  }else{
    const step=Math.min(1,(time-3)/7)*(road.length-1)
    const n=Math.min(Math.floor(step),road.length-2)
    a=view.project(road[n]);b=view.project(road[n+1]);u=step-n
  }
  return {...person,back,flip:back?b.x>a.x:b.x<a.x,onPier:time<3,
    opacity:Math.min(1,time*4,Math.abs(time-3)*4),x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u}
}

export function visitFrame(g,visit,view){
  if(!visit)return
  const elapsed=clock(g)-visit.at
  if(elapsed<0||elapsed>=clearAt)return
  const arriving=elapsed<landAt,leaving=elapsed>=leaveAt
  const stage=arriving?'Arriving':leaving?'Departing':'Moored'
  const u=arriving?(elapsed-landAt)/landAt:leaving?(elapsed-leaveAt)/(clearAt-leaveAt):0
  // Slow into the berth and accelerate away. The outgoing leg turns
  // further offshore so the boat clears the next headland.
  const d=u*Math.abs(u),rear=view.turn===1||view.turn===2
  const {x,y}=view.project({x:visit.centre.x-(rear?112:98)+d*(arriving?235:136),
    y:visit.centre.y+(rear?61:52)+d*(arriving?46:155)+d*d*54})
  return {stage,x,y,name:visit.ship,w:88,flip:view.turn%2===1,alpha:clamp(Math.min(elapsed,clearAt-elapsed),0,1),
    wake:Math.abs(u),trader:stage==='Moored'?ashore(visit,view,elapsed):null}
}
