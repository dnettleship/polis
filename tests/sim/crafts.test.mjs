import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advanceConstruction,constructionDuration,analyse,createGame,step,crafts,initCrafts,recruit} from '../../src/game.js'
import {prepareWorld} from '../../src/campaign.js'
import {trading,toggleRoute,sail,merchants} from '../../src/trade.js'
import {inventory} from '../../src/ledger.js'
import {build,nobleCity,addCavalryBuildings} from '../helpers/noble-city.mjs'

// A noble city with a road to the north and three workshops beside it.
function workshopCity(){
  const g=nobleCity()
  build(g,'road',3,-4,{i:3,j:-14})
  const kilns=[[4,-12],[0,-12],[0,-9]].map(([i,j])=>{build(g,'kiln',i,j);return g.buildings.at(-1)})
  g.pop=60
  return {g,kilns}
}
const levels=g=>[...analyse(g).homes.values()].map(h=>h.level)

test('each craft has a sprite key, a buyer abroad and a seller abroad',()=>{
  assert.deepEqual(Object.keys(crafts),['cups','flasks','beads'])
  for(const [k,c] of Object.entries(crafts)){
    assert.equal(merchants[c.buy].offers[k],c.price)
    assert.equal(merchants[c.sell].buys[k],c.value)
    assert.notEqual(c.buy,c.sell)
  }
})

test('workshops make cups and flasks without a harbour and give up ordinary pottery',()=>{
  const {g,kilns}=workshopCity()
  const ordinary=analyse(g)
  assert.equal(ordinary.potters,3)
  kilns[0].craft='cups';kilns[1].craft='flasks'
  const s=analyse(g)
  assert.equal(s.potters,1)
  assert.equal(s.delta.pottery,5)
  // Two workshops stop selling pots: 16 drachmas each with a market.
  assert.equal(ordinary.delta.coins-s.delta.coins,32)
  Object.assign(g.stock,{pottery:20,olives:10})
  assert.match(s.crafting.get(kilns[0]),/^Making 4 shares of fine drinking cups/)
  step(g)
  assert.equal(g.luxuries.cups,4+4-1.5)
  assert.equal(g.luxuries.flasks,4)
  // 20 + 5 made, less 4 for cups and 2 for flasks.
  assert.equal(g.stock.pottery,19)
  assert.equal(g.stock.olives,7)
})

test('competing workshops share scarce pottery in building order and spend nothing when blocked',()=>{
  const {g,kilns}=workshopCity()
  for(const b of kilns)b.craft='cups'
  g.luxuries={linen:4}
  g.stock.pottery=0
  // The only pots are next season's 0 from ordinary work, so seed exactly one batch.
  const s=analyse(g)
  g.stock.pottery=4-s.delta.pottery
  const forecast=analyse(g).crafting
  assert.match(forecast.get(kilns[0]),/^Making/)
  assert.equal(forecast.get(kilns[1]),'Needs 4 pottery')
  step(g)
  assert.equal(g.stock.pottery,0)
  assert.equal(g.luxuries.cups,4)
  // Topped up only at four shares or fewer after this season's use.
  g.luxuries.cups=6;g.stock.pottery=40
  assert.match(analyse(g).crafting.get(kilns[0]),/^Stores full/)
  g.luxuries.cups=4
  step(g)
  assert.ok(g.luxuries.cups<=8)
})

test('a workshop needs a free warehouse slot and enough workers',()=>{
  const {g,kilns}=workshopCity()
  kilns[0].craft='beads'
  Object.assign(g.stock,{pottery:10,copper:5})
  g.luxuries={linen:4,glass:4,purple:4,jewels:4}
  assert.match(analyse(g).crafting.get(kilns[0]),/^Warehouse full/)
  g.luxuries={linen:4}
  g.pop=8
  assert.equal(analyse(g).crafting.get(kilns[0]),'Needs workers')
  g.pop=60;g.stock.copper=0
  assert.equal(analyse(g).crafting.get(kilns[0]),'Needs 1 copper')
})

test('noble villas need two kinds of luxury, at least one of them a craft',()=>{
  const g=nobleCity()
  g.luxuries={linen:4,glass:4}
  assert.deepEqual(levels(g),[3,3])
  assert.equal(analyse(g).nobles,0)
  g.luxuries={linen:4,flasks:4}
  assert.equal(analyse(g).nobles,1)
  // Two lots of one craft are still one kind.
  g.luxuries={cups:8}
  assert.equal(analyse(g).nobles,0)
  // A newer craft counts even behind two older imports.
  g.luxuries={linen:4,glass:4,beads:4}
  const s=analyse(g)
  assert.equal(s.nobles,1)
  assert.deepEqual(s.nobleGoods,['beads','linen'])
  assert.deepEqual(s.luxuryUse,{linen:1.75,glass:1,beads:1.5})
})

test('villas use luxuries too, and the ledger shows the same use as consumption',()=>{
  const g=nobleCity()
  build(g,'remove',-2,6)
  g.luxuries={linen:4}
  const s=analyse(g)
  assert.deepEqual([s.villas,s.nobles],[2,0])
  assert.equal(s.luxuryUse.linen,1.5)
  const row=inventory(g,s).luxuries[0]
  assert.deepEqual([row.held,row.use,row.seasons],[4,1.5,3])
  step(g)
  assert.equal(g.luxuries.linen,2.5)
})

test('older noble cities keep the old rule for four seasons, and reloading never restarts it',()=>{
  const g=nobleCity()
  g.luxuries={linen:20,glass:20}
  delete g.craftGrace
  const world=prepareWorld({games:[g],current:0})
  const city=world.games[0]
  assert.equal(city.craftGrace,city.turn+4)
  assert.equal(analyse(city).grace,4)
  addCavalryBuildings(city)
  assert.ok(recruit(city,'cavalry'))
  for(let k=0;k<3;k++){
    step(city)
    const reloaded=prepareWorld(JSON.parse(JSON.stringify(world))).games[0]
    assert.equal(reloaded.craftGrace,city.craftGrace)
    assert.equal(analyse(city).nobles,1)
  }
  step(city)
  assert.equal(analyse(city).nobles,0)
  assert.equal(city.militia.cavalry,0)
  // New cities and cities without noble villas get no grace period.
  assert.equal(createGame().craftGrace,0)
  const plain=createGame()
  delete plain.craftGrace
  initCrafts(plain)
  assert.equal(plain.craftGrace,0)
})

function tradingCity(){
  const g=nobleCity()
  build(g,'road',-3,3,{i:-3,j:11})
  build(g,'harbour',-3,12)
  advanceConstruction(analyse(g),constructionDuration)
  const other=createGame('ionia','Kallipolis',true)
  const world=prepareWorld({games:[g,other],current:0})
  return {g,other,world}
}

test('crafts sell abroad in four-share lots, and automatic sales keep a lot at home',()=>{
  const {g,world}=tradingCity()
  g.luxuries.cups=8
  const order={from:g.id,to:'kition',good:'cups'}
  const coins=g.stock.coins
  assert.ok(!trading(world).ship(order).error)
  assert.equal(g.luxuries.cups,4)
  assert.equal(g.stock.coins,coins+crafts.cups.value)
  toggleRoute(world,order)
  assert.equal(trading(world).quote(order,true).error,'Keep 4 shares in '+g.name)
  sail(world)
  assert.equal(g.luxuries.cups,4)
  g.luxuries.cups=12
  sail(world)
  assert.equal(g.luxuries.cups,8)
  // Corinth does not buy cups. Kition sells none.
  assert.ok(trading(world).quote({from:g.id,to:'corinth',good:'cups'}).error)
  assert.ok(trading(world).quote({from:'kition',to:g.id,good:'cups'}).error)
})

test('selling the last lot of a noble good stands the rider down at once',()=>{
  const {g,world}=tradingCity()
  addCavalryBuildings(g)
  assert.ok(recruit(g,'cavalry'))
  g.luxuries.cups=4
  assert.ok(!trading(world).ship({from:g.id,to:'kition',good:'cups'}).error)
  assert.equal(g.luxuries.cups,undefined)
  assert.equal(g.militia.cavalry,0)
})

test('colonies trade crafts at the seller’s export price',()=>{
  const {g,other,world}=tradingCity()
  g.luxuries.flasks=4
  const before=[g.stock.coins,other.stock.coins]
  assert.ok(!trading(world).ship({from:g.id,to:other.id,good:'flasks'}).error)
  assert.equal(g.stock.coins,before[0]+crafts.flasks.value)
  assert.equal(other.stock.coins,before[1]-crafts.flasks.value)
  assert.equal(other.luxuries.flasks,4)
  assert.equal(g.luxuries.flasks,undefined)
  other.stock.coins=10
  g.luxuries.flasks=4
  assert.match(trading(world).quote({from:g.id,to:other.id,good:'flasks'}).error,/Low funds/)
})
