import {needsConstruction,eclipseTurn,offeringCost,createGame,newMilitia,record,seasonNotices,resolveGames,raidProgress,seasonLength,reconcileCavalry} from './game.js'
import {regions} from './world.js'
import {initTrade,addColony,sail} from './trade.js'

export const modes={campaign:'Campaign',freeplay:'Freeplay',classic:'Classic'}
export const expansion=[
  {region:'ionia',population:150},
  {region:'cyrene',population:250},
  {region:'cimmeria',population:400},
  {region:'propontis',population:500},
  {region:'liguria',population:600},
  {region:'iberia',population:700}
]

// Old saves retain their original, independently dated cities. Only the
// active world is passed to the trade map, so routes never cross games.
export function prepareWorld(world){
  world.mode??='classic'
  for(const city of world.games){
    city.militia??=newMilitia(city.turn)
    city.militia.cavalry??=0
    for(const b of city.buildings){
      if(needsConstruction(b.type))b.buildLeft??=0
      if(b.type==='theatre')b.firstShowTurn??=0
    }
    city.favour??={}
    city.eclipse??=0
    city.prestige??=0
    // A city without a patron predates them and keeps its original temples.
    city.best??=city.pop
    // Cities from before the expansion have no fleet, policy or wall yet.
    city.fleet??=0
    city.policy??=null
    city.wall??=null
  }
  initTrade(world)
  for(const city of world.games)reconcileCavalry(city)
  if(world.mode==='campaign')world.peak=Math.max(world.peak||0,world.games[0].pop)
  return world
}

export function eclipseDue(world){
  const city=world.games[world.current]
  return city.turn===eclipseTurn&&!city.eclipse&&
    (world.mode!=='campaign'||!world.games.some(other=>other.eclipse))
}

export function resolveEclipse(world,offer){
  const city=world.games[world.current]
  if(!eclipseDue(world)||offer&&city.stock.coins<offeringCost)return false
  if(offer)city.stock.coins-=offeringCost
  city.eclipse=offer?5:-5
  record(city,'The sun vanished. '+(offer?'You made an offering to Helios. Happiness rose by 5':'You reassured your citizens. Happiness fell by 5')+' for a year.')
  return true
}

export function newWorld(mode,region,name,patron){
  const city=mode==='campaign'?createGame('sicily','Syracuse',false,0,patron):createGame(region,name,false,0,patron)
  return prepareWorld({mode,current:0,games:[city]})
}

export function nextColony(world){
  if(world.mode!=='campaign')return
  const target=expansion[world.games.length-1]
  if(target)return {...target,ready:Math.max(world.peak,world.games[0].pop)>=target.population}
}

export function selectCity(world,index){
  const city=world.games[index]
  if(!city)return
  // A switch must never reset the time remaining in the current season.
  if(world.mode==='campaign'){
    const progress=world.games[world.current].progress
    // A different colony may have rolled the shared calendar into a new
    // season. Fit the remaining battle into it without replaying casualties.
    if(city.militia.attacking&&progress<city.progress){
      const f=progress/seasonLength
      city.militia.raidOffset=(raidProgress(city)-f)/(1-f)
    }
    city.progress=progress
  }
  world.current=index
  return city
}

export function settle(world,region,name,patron){
  if(!Object.hasOwn(regions,region))return false
  const target=nextColony(world)
  if(world.mode!=='classic'&&(!target?.ready||region!==target.region))return false
  const capital=world.games[0]
  const city=createGame(region,name,false,target?capital.turn:0,patron)
  addColony(world,city)
  if(target)record(capital,city.name+' was founded in '+regions[region].name+'.')
  return true
}

// Every notice of the season, most important first.
export function seasonReport(world,sim,elapsed){
  const city=world.games[world.current]
  const previous=nextColony(world)
  const notices=seasonNotices(city,sim,()=>sail(world),elapsed)
  if(world.mode==='campaign'){
    // The calendar and weather are shared. Inactive cities keep their
    // population, production and remaining time to prepare for a raid.
    for(const other of world.games){
      if(other===city)continue
      const elapsed=city.turn-other.turn
      other.militia.next+=elapsed
      if(other.militia.peace>other.turn)other.militia.peace+=elapsed
      other.turn=city.turn
      resolveGames(other)
    }
    world.peak=Math.max(world.peak,world.games[0].pop)
  }
  const next=nextColony(world)
  if(next?.ready&&!previous.ready){
    const unlocked='Syracuse can now found a colony in '+regions[next.region].name+'.'
    record(city,unlocked)
    // A raid stays first. Otherwise the new colony leads the news.
    notices.splice(city.militia.attacking||city.militia.outcome?.turn===city.turn?1:0,0,unlocked)
  }
  return notices
}
export function advanceSeason(world,sim){return seasonReport(world,sim)[0]}

// Keep the original top-level save format. Library entries store only the
// world, never other saves or archives, even after repeated loads.
function currentWorld({saves,archives,...world}){return world}
export function snapshot(data,label){
  if(data.mode==='classic')return {label,game:structuredClone(data.games[data.current])}
  return {label,world:structuredClone(currentWorld(data))}
}

export function switchWorld(data,world){
  const {archives=[],saves=[]}=data
  if(!data.quick)archives.unshift(currentWorld(data))
  return {...prepareWorld(world),archives,saves}
}

export function restoreSave(data,index){
  const entry=data.saves[index]
  if(entry.world)return switchWorld(data,structuredClone(entry.world))
  // A pre-campaign snapshot represents just one city in the classic world.
  if(data.mode!=='classic'){
    const i=data.archives.findIndex(w=>w.mode==='classic')
    data=switchWorld(data,i<0?{mode:'classic',current:0,games:[]}:data.archives.splice(i,1)[0])
  }
  const city=structuredClone(entry.game)
  city.militia??=newMilitia(city.turn)
  city.militia.cavalry??=0
  city.favour??={}
  city.eclipse??=0
  city.prestige??=0
  city.best??=city.pop
  city.fleet??=0
  city.policy??=null
  city.wall??=null
  addColony(data,city)
  reconcileCavalry(city)
  data.current=data.games.length-1
  return data
}
