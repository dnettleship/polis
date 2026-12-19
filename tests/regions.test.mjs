import {test} from 'node:test'
import assert from 'node:assert/strict'
import {analyse,apply,createGame,plan} from '../src/game.js'
import {regions,playable,lendArt,portSites} from '../src/world.js'
import {newWorld,nextColony,journey} from '../src/campaign.js'
import {portIssue} from '../src/trade.js'
import {approach,freePlots} from './road-access.mjs'

// The Propontis, Liguria and Iberia join the map after the first four coasts.
const later=['propontis','liguria','iberia']
function place(g,type,i,j,end){
  g.stock.coins+=400;g.stock.wood+=80;g.stock.stone+=80
  const p=plan(g,analyse(g),type,{i,j},end)
  assert.ok(!p.error,type+' · '+p.error)
  apply(g,p)
  return g.buildings.at(-1)
}
// Build on the nearest free plot and lay the road to it.
function build(g,type){
  const {site,path}=approach(g,type,freePlots(g,type))
  for(const p of path)place(g,'road',p.i,p.j)
  return place(g,type,site.i,site.j)
}
const atEvent=g=>{g.turn=regions[g.region].firstEvent;return analyse(g)}

test('later coasts keep the old seeds and share the outline of the painting they follow',()=>{
  assert.deepEqual(Object.keys(regions),['ionia','sicily','cyrene','cimmeria',...later])
  for(const id of later){
    const r=regions[id],like=regions[r.like]
    for(const k of ['land','coast','hills','ports'])assert.equal(r[k],like[k])
    assert.deepEqual(portSites(id),portSites(r.like))
    assert.ok(r.names.includes(r.city))
  }
})

test('a later coast is offered only once Codex has painted its terrain and card',t=>{
  t.after(()=>{delete globalThis.ART})
  globalThis.ART={ionia:1,'landscape-ionia':1}
  assert.ok(playable('sicily'))
  assert.ok(later.every(id=>!playable(id)))
  const world=newWorld('campaign')
  assert.deepEqual(journey(world).map(t=>t.region),['ionia','cyrene','cimmeria'])
  // A coast settled while its art was present stays in the journey.
  world.games.push(createGame('liguria'))
  assert.deepEqual(journey(world).map(t=>t.region),['ionia','cyrene','cimmeria','liguria'])
  ART.propontis=ART['landscape-propontis']=1
  assert.ok(playable('propontis'))
  delete globalThis.ART
  assert.ok(later.every(playable))
  assert.equal(nextColony(newWorld('campaign')).region,'ionia')
})

test('borrowed art fills only the gaps',()=>{
  const art={'raid-ionia':'a','raid-propontis':'own','field-sicily':'b',outpost:'c',raider1:'d'}
  lendArt(art)
  assert.equal(art['raid-propontis'],'own')
  assert.equal(art['field-liguria'],'b')
  assert.equal(art.lookout,'c')
  assert.equal(art.raider5,'d')
  assert.equal(art.propontis,undefined)
})

test('tuna shoals double the catch, the lookout pays per wharf and the autumn run feeds the city',()=>{
  const g=createGame('propontis'),[wharf]=portSites('propontis')
  g.pop=40
  const before=analyse(g)
  place(g,'road',wharf.i,3,{i:wharf.i,j:wharf.j-1})
  place(g,'fishery',wharf.i,wharf.j)
  const s=analyse(g)
  assert.equal(s.catchSize,32)
  assert.equal(s.delta.coins-before.delta.coins,10)
  place(g,'lookout',4,3)
  assert.equal(analyse(g).local.coins,16)
  g.turn=2
  assert.equal(analyse(g).local.food,16)
})

test('ship fever halves the workforce until two physicians stand',()=>{
  const g=createGame('propontis')
  g.pop=16
  place(g,'farm',4,3)
  const calm=analyse(g)
  const sick=atEvent(g)
  assert.ok(sick.danger)
  assert.equal(sick.staff,calm.staff/2)
  assert.equal(sick.delta.food,9)
  place(g,'physician',-6,-4)
  assert.ok(analyse(g).danger)
  place(g,'physician',4,-4)
  assert.equal(analyse(g).danger,false)
  assert.equal(analyse(g).staff,calm.staff)
})

test('Celtic buyers double jar and oil sales, the depot brings tin and the mistral flattens the fields',()=>{
  const g=createGame('liguria')
  g.pop=40
  const base=analyse(g).delta.coins
  place(g,'kiln',4,3)
  assert.equal(analyse(g).delta.coins-base,16)
  place(g,'depot',-6,1)
  assert.equal(analyse(g).storedDelta.tin,0) // Tin needs a warehouse to store it.
  build(g,'warehouse')
  assert.equal(analyse(g).storedDelta.tin,3)
  build(g,'orchard')
  const calm=analyse(g),storm=atEvent(g)
  assert.equal(storm.delta.olives,Math.floor(calm.delta.olives/2))
  for(let k=0;k<3;k++){
    assert.ok(analyse(g).danger)
    build(g,'garden')
  }
  assert.equal(analyse(g).danger,false)
})

test('Tartessian silver pays at each mine, and a Punic blockade closes the harbour and its trade',()=>{
  const g=createGame('iberia')
  g.pop=40
  const {site,path}=approach(g,'copperMine')
  for(const p of path)place(g,'road',p.i,p.j)
  const roads=analyse(g).delta.coins
  place(g,'copperMine',site.i,site.j)
  assert.equal(analyse(g).n('copperMine'),1)
  assert.equal(analyse(g).delta.coins-roads,12)
  place(g,'road',3,3,{i:3,j:10})
  place(g,'harbour',3,11)
  assert.ok(analyse(g).portProfit>0)
  const blocked=atEvent(g)
  assert.equal(blocked.portProfit,0)
  assert.match(portIssue({...g,sim:blocked},{name:'Carthage'}),/Punic blockade/)
  build(g,'barracks')
  build(g,'barracks')
  assert.ok(analyse(g).portProfit>0)
})

test('each later coast has its own raiders, visitors and colony milestone',async()=>{
  const {bands}=await import('../src/game.js')
  const world=newWorld('campaign')
  const order=journey(world).map(t=>[t.region,t.population])
  assert.deepEqual(order.slice(3),[['propontis',500],['liguria',600],['iberia',700]])
  assert.deepEqual(later.map(id=>bands[id].name),['Thracian War Bands','Salyan Hill Tribes','Iberian Warriors'])
})
