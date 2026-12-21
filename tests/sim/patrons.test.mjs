import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {analyse,apply,plan,createGame,gods,legacyGods,sanctuaries,sanctuary,size,festival,seasonNotices,disasterImpact,buildings,sanctuaryArt,unlockedTier} from '../../src/game.js'
import {newWorld,nextColony,settle,selectCity,prepareWorld} from '../../src/campaign.js'
import {trading} from '../../src/trade.js'
import {industry} from '../../src/metals.js'

const place=(g,type,i,j,end)=>plan(g,analyse(g),type,{i,j},end)
function build(g,type,i,j,end){
  const p=place(g,type,i,j,end)
  assert.ok(!p.error,p.error)
  apply(g,p)
  return p
}
const levels=g=>[...analyse(g).homes.values()].map(h=>h.level)
const rich=g=>Object.assign(g.stock,{coins:5000,wood:1000,stone:1000})
// Positions beside the road ring around the Agora in a new city.
const shrine=[-5,-1],temple=[-7,-2],great=[-11,-4]

test('each of the eight patrons founds a city with one affordable shrine and its own art',()=>{
  assert.equal(Object.keys(gods).length,8)
  for(const id of Object.keys(gods)){
    const world=newWorld('freeplay','ionia','Thera',id),g=world.games[0]
    assert.equal(g.patron,id)
    assert.equal(sanctuary(g),undefined)
    // The first shrine, harbour and granary fit the starting treasury together.
    for(const r of ['coins','wood','stone'])
      assert.ok(sanctuaries[0].cost[r]+buildings.harbour.cost[r]+buildings.granary.cost[r]<=g.stock[r],r)
    const p=build(g,id,...shrine)
    assert.equal(p.tier,0)
    assert.equal(size(sanctuary(g)),2)
    assert.ok(!p.detached)
    for(const tier of [0,1,2])for(const name of [sanctuaryArt(id,tier),'back-'+sanctuaryArt(id,tier)])
      assert.ok(existsSync('assets/'+name+'.webp'),name)
    assert.ok(existsSync('assets/patron-'+id+'.webp'))
    for(const other of Object.keys(gods))if(other!==id)
      assert.match(place(g,other,6,-6).error,/patron of this city/)
  }
})

test('a connected shrine lets homes grow, and losing its road reverts them until it is reconnected',()=>{
  const g=createGame('ionia','Thera',false,0,'hera')
  assert.deepEqual(levels(g),[0,0])
  build(g,'hera',...shrine)
  assert.deepEqual(levels(g),[1,1])
  assert.ok(analyse(g).temple)
  build(g,'remove',-3,-1);build(g,'remove',-3,0)
  assert.deepEqual(levels(g),[0,0])
  assert.equal(analyse(g).blessing('hera'),0)
  build(g,'road',-3,-1,{i:-3,j:0})
  assert.deepEqual(levels(g),[1,1])
})

test('each stage unlocks for good at its milestone and replaces the old sanctuary only when placed',()=>{
  const g=createGame('ionia','Thera',false,0,'athena')
  rich(g)
  build(g,'athena',...shrine)
  assert.match(place(g,'athena',...temple).error,/Reach 150 citizens/)
  g.pop=150
  const notices=seasonNotices(g)
  assert.ok(notices.some(n=>/raise a temple to Athena/.test(n)))
  g.pop=60
  assert.equal(unlockedTier(g),1)
  // A failed upgrade leaves the shrine, its stock and the roads untouched.
  const before=JSON.stringify(g)
  const blocked=place(g,'athena',-6,-5)
  assert.match(blocked.error,/occupied/)
  assert.ok(blocked.blocked.length>0&&blocked.blocked.length<16)
  const poor=structuredClone(g);poor.stock.stone=5
  assert.match(place(poor,'athena',...temple).error,/marble/)
  apply(g,blocked)
  assert.equal(JSON.stringify(g),before)
  // The temple may cover the shrine. Favour and a running festival carry over.
  g.favour.athena=42
  assert.ok(festival(g,analyse(g),'athena'))
  const old=sanctuary(g)
  build(g,'athena',...temple)
  const site=sanctuary(g)
  assert.notEqual(site,old)
  assert.deepEqual([site.tier,size(site)],[1,4])
  assert.equal(g.buildings.filter(b=>b.type==='athena').length,1)
  assert.equal(g.favour.athena,100)
  assert.equal(analyse(g).festival.id,'athena')
  assert.equal(analyse(g).n('athena'),1)
  assert.match(place(g,'athena',...great).error,/Reach 400 citizens/)
  g.best=400
  build(g,'athena',...great)
  assert.deepEqual([sanctuary(g).tier,size(sanctuary(g))],[2,8])
  assert.match(place(g,'athena',20,20).error,/already built/)
})

test('a ruined sanctuary must be repaired before it can be upgraded',()=>{
  const g=createGame('ionia','Thera',false,0,'zeus')
  rich(g);g.best=150
  build(g,'zeus',...shrine)
  sanctuary(g).burned=3
  assert.match(place(g,'zeus',...temple).error,/Repair the shrine of zeus/i)
  assert.deepEqual(levels(g),[0,0])
})

test('the blessing scales with the stage and is counted once',()=>{
  const g=createGame('ionia','Thera',false,0,'athena')
  rich(g)
  const base=analyse(g).delta.wood
  const gain=()=>analyse(g).delta.wood-base
  build(g,'athena',...shrine)
  assert.equal(gain(),2)
  g.best=400
  build(g,'athena',...temple)
  assert.equal(gain(),4)
  build(g,'athena',...great)
  assert.equal(gain(),6)
  g.favour.athena=90
  assert.equal(gain(),12)
  assert.ok(festival(g,analyse(g),'athena'))
  assert.equal(gain(),18)
  assert.equal(gods.athena.text(4.5),'+18 timber and +14 marble per season')
})

test('Zeus shields stores from disasters but a disaster never becomes a windfall',()=>{
  const g=createGame('cyrene','Euesperides',false,0,'zeus')
  rich(g)
  assert.deepEqual(disasterImpact(g,false,0),{resource:'food',percent:30,happiness:20})
  build(g,'zeus',...shrine)
  assert.equal(analyse(g).shield,.5)
  assert.equal(disasterImpact(g,false,analyse(g).shield).percent,25)
  assert.deepEqual(disasterImpact(g,true,4.5),{resource:'food',percent:0,happiness:0})
  assert.equal(disasterImpact(g,false,-1.5).percent,45)
  g.turn=11;g.stock.food=200
  const s=analyse(g)
  assert.equal(s.until,1)
  seasonNotices(g,s)
  assert.equal(g.lastDisaster.percent,25)
  assert.ok(g.stock.food>=0)
})

test('Hades adds ore at staffed mines, limited by storage',()=>{
  const mine=(ore,staff)=>{
    const delta={}
    industry({region:'ionia',stock:{}},{n:t=>t==='ironMine'?1:0,staff,delta,live:new Set(),ore},1)
    return delta.ironOre
  }
  assert.deepEqual([mine(0,1),mine(2,1),mine(4,1),mine(4,.5),mine(-2,1)],[12,14,16,8,10])
  const g=createGame('ionia','Thera',false,0,'hades')
  rich(g)
  build(g,'hades',...shrine)
  assert.equal(analyse(g).boon('hades'),.5)
  // A full yard takes no more ore, whatever the blessing.
  g.stock.ironOre=100
  assert.equal(analyse(g).storedDelta.ironOre,0)
})

test('Hera brings extra families only while the city can grow',()=>{
  const g=createGame('ionia','Thera',false,0,'hera')
  rich(g)
  build(g,'hera',...shrine)
  g.favour.hera=90
  const s=analyse(g)
  assert.equal(s.boon('hera'),1)
  assert.equal(s.growth,Math.min(s.capacity-g.pop,(s.happiness>=80?6:s.happiness>=65?4:2)+2))
  g.pop=s.capacity
  assert.equal(analyse(g).growth,0)
  g.pop=8;g.favour.hera=10
  assert.ok(analyse(g).growth>=0)
})

test('Hermes adds drachmas to foreign sales, not to transfers between colonies',()=>{
  const world=newWorld('campaign',undefined,undefined,'hermes'),capital=world.games[0]
  rich(capital)
  const price=()=>trading(world).quote({from:capital.id,to:'carthage',good:'wood'}).price
  const plain=price()
  build(capital,'hermes',...shrine)
  assert.equal(price(),plain+3)
  capital.favour.hermes=90
  assert.equal(price(),plain+6)
  capital.pop=150;capital.progress=0
  assert.ok(settle(world,'ionia','Miletus','poseidon'))
  const colony=world.games[1]
  const transfer=trading(world).quote({from:capital.id,to:colony.id,good:'wood'}).price
  assert.equal(transfer,Math.round(3*7.5))
})

test('each colony keeps its own patron through switching and a save',()=>{
  const world=newWorld('campaign',undefined,undefined,'demeter')
  world.games[0].pop=150
  assert.ok(nextColony(world).ready)
  assert.ok(settle(world,'ionia','Ephesus','apollo'))
  build(world.games[1],'apollo',...shrine)
  const saved=prepareWorld(JSON.parse(JSON.stringify(world)))
  assert.deepEqual(saved.games.map(g=>g.patron),['demeter','apollo'])
  assert.equal(selectCity(saved,1).patron,'apollo')
  assert.deepEqual([sanctuary(saved.games[1]).tier,size(sanctuary(saved.games[1]))],[0,2])
  assert.equal(selectCity(saved,0).patron,'demeter')
})

test('older cities keep their four temples and gain no patron',()=>{
  const g=createGame('ionia','Old Town')
  rich(g)
  delete g.best
  const old=prepareWorld({games:[g],current:0})
  const city=old.games[0]
  assert.equal(city.patron,undefined)
  assert.equal(city.best,city.pop)
  for(const [id,i,j] of [['athena',-7,-2],['poseidon',4,3]])build(city,id,i,j)
  assert.equal(size(sanctuary(city,'athena')),4)
  assert.equal(sanctuary(city,'athena').tier,undefined)
  assert.match(place(city,'athena',8,-8).error,/already has a temple/)
  for(const id of Object.keys(gods))if(!legacyGods.includes(id))
    assert.match(place(city,id,8,-8).error,/no temple in this older city/)
  // Quick start honours Athena with a temple from the outset.
  const quick=createGame('ionia','Kallipolis',true)
  assert.equal(quick.patron,'athena')
  assert.deepEqual([sanctuary(quick).tier,analyse(quick).n('athena')],[1,1])
})
