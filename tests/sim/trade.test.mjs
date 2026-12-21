import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advanceConstruction,constructionDuration,createGame,analyse,step,apply,plan,exchange,crafts,size} from '../../src/game.js'
import {addColony,initTrade,removeColony,trading,merchants,toggleRoute,sail} from '../../src/trade.js'
import {residents,walk} from '../../src/people.js'

function empire(){
  const a=createGame('ionia','Kallipolis',true),b=createGame('sicily')
  openPort(b)
  const data={current:0,games:[a,b]}
  initTrade(data)
  return {data,a,b}
}
function openPort(b,finished=true){
  for(let j=4;j<=7;j++)build(b,'road',-3,j)
  build(b,'harbour',-3,8)
  if(finished)advanceConstruction(analyse(b),constructionDuration)
}
function build(g,type,i,j){
  const p=plan(g,analyse(g),type,{i,j})
  assert.ok(!p.error,p.error)
  apply(g,p)
}

test('a connected harbour earns income and opens trade without producing food',()=>{
  const a=createGame('ionia','Kallipolis',true),b=createGame('sicily')
  const data={current:0,games:[a,b]}
  initTrade(data)
  const order={from:a.id,to:b.id,good:'wood'}
  const blocked=()=>assert.match(trading(data).ship(order).error,/Syracuse needs a harbour connected to the Agora/)
  blocked()
  toggleRoute(data,order);assert.equal(data.routes.length,0)
  const before=analyse(b)
  openPort(b,false)
  assert.match(trading(data).ship(order).error,/under construction/)
  assert.equal(analyse(b).jobs,before.jobs)
  assert.equal(analyse(b).delta.coins,before.delta.coins)
  advanceConstruction(analyse(b),constructionDuration)
  const after=analyse(b)
  assert.deepEqual([b.stock.coins,b.stock.wood,b.stock.stone],[1050-8-120,150-35,90-16])
  assert.equal(after.n('harbour'),1)
  assert.equal(after.jobs-before.jobs,8)
  assert.equal(after.delta.coins-before.delta.coins,20)
  assert.equal(after.delta.food,before.delta.food)
  assert.match(plan(b,after,'harbour',{i:-3,j:8}).error,/occupied/)
  toggleRoute(data,order);sail(data)
  build(b,'remove',-3,7);blocked();sail(data)
  assert.equal(data.routes[0].deliveries,1)
  build(b,'road',-3,7);sail(data)
  assert.equal(data.routes[0].deliveries,2)
  b.buildings.find(b=>b.type==='harbour').burned=4
  blocked()
})

test('old ports convert in place in saved worlds and individual city copies',()=>{
  const {data,a,b}=empire()
  toggleRoute(data,{from:a.id,to:b.id,good:'wood'})
  sail(data)
  const saved=structuredClone(data)
  for(const city of saved.games)city.buildings.find(b=>b.type==='harbour').type='tradeHarbour'
  const copy=structuredClone(saved.games[1])
  copy.buildings.find(b=>b.type==='tradeHarbour').burned=4
  initTrade(saved)
  assert.deepEqual(saved,data)
  sail(saved)
  assert.equal(saved.routes[0].deliveries,2)
  addColony(saved,copy)
  assert.deepEqual(copy.buildings.find(b=>b.type==='harbour'),{type:'harbour',i:-3,j:8,burned:4,buildLeft:0})
  assert.equal(analyse(copy).n('harbour'),0)
})

test('trade-only cities have priced imports and accept their listed exports',()=>{
  for(const [id,city] of Object.entries(merchants)){
    const {a,data}=empire(),t=trading(data)
    const made=Object.values(crafts).filter(c=>c.buy===id).length
    assert.equal(Object.keys(city.offers).length,(['kition','sardis'].includes(id)?0:2)+made)
    for(const [good,price] of Object.entries(city.supplies||{})){
      const before=a.stock.coins
      assert.ok(!t.ship({from:id,to:a.id,good}).error)
      assert.equal(a.stock.coins,before-price)
      assert.equal(a.stock[good],10)
      assert.equal(a.luxuries[good],undefined)
    }
    for(const [good,price] of Object.entries(city.offers)){
      const order={from:id,to:a.id,good}
      const before=a.stock.coins
      assert.ok(!t.ship(order).error)
      assert.equal(a.stock.coins,before-price)
      assert.equal(a.luxuries[good],4)
      // A craft tops up once to eight shares. Other imports wait until empty.
      const lots=crafts[good]?2:1
      if(lots===2){assert.ok(!t.ship(order).error);assert.equal(a.luxuries[good],8)}
      assert.ok(t.ship(order).error)
      assert.equal(a.stock.coins,before-price*lots)
    }
    Object.assign(a.stock,{olives:10,pottery:10,wool:10,vintage:10,oliveOil:10,tools:10,horses:10})
    for(const good of city.wants){
      const before={...a.stock}
      assert.ok(!t.ship({from:a.id,to:id,good}).error)
      assert.equal(a.stock[good],before[good]-10)
      assert.ok(a.stock.coins>before.coins)
    }
    assert.equal(data.games.length,2)
  }
})

test('groves and workshops supply distinct market goods and respect storage and road access',()=>{
  const {a}=empire()
  build(a,'kiln',10,4)
  step(a)
  for(const good of ['pottery','olives']){
    assert.equal(a.stock[good],5)
    assert.equal(exchange(a,analyse(a),good,false),false)
  }
  step(a)
  for(const [good,price] of [['pottery',40],['olives',30]]){
    const before=a.stock.coins
    assert.ok(exchange(a,analyse(a),good,false))
    assert.equal(a.stock[good],0)
    assert.equal(a.stock.coins,before+price/2)
    assert.ok(exchange(a,analyse(a),good,true))
    assert.equal(a.stock[good],10)
    assert.equal(a.stock.coins,before-price/2)
    a.stock[good]=99
    assert.equal(exchange(a,analyse(a),good,true),false)
  }
  step(a)
  assert.deepEqual([a.stock.pottery,a.stock.olives],[100,100])
  build(a,'yard',10,7)
  // Only a connected yard adds capacity.
  assert.equal(analyse(a).capacityByResource.pottery,100)
  build(a,'road',9,5);build(a,'road',9,6);build(a,'road',9,7)
  step(a)
  assert.deepEqual([a.stock.pottery,a.stock.olives],[105,105])
  build(a,'remove',9,7)
  step(a)
  assert.deepEqual([a.stock.pottery,a.stock.olives],[105,105])
  build(a,'remove',10,4);build(a,'remove',4,-7)
  assert.deepEqual([analyse(a).delta.pottery,analyse(a).delta.olives],[0,0])
})

test('old saves start with empty trade goods and auto routes ship the first complete lot',()=>{
  const {data,a,b}=empire()
  delete a.stock.pottery
  delete a.stock.olives
  initTrade(data)
  assert.deepEqual([a.stock.pottery,a.stock.olives],[0,0])
  build(a,'kiln',10,4)
  const pots={from:a.id,to:'carthage',good:'pottery'}
  const olives={from:a.id,to:b.id,good:'olives'}
  assert.equal(trading(data).quote({...pots,to:'sardis'}).error,'Invalid trade.')
  toggleRoute(data,pots);toggleRoute(data,olives)
  step(a);sail(data)
  assert.deepEqual([a.stock.pottery,a.stock.olives],[5,5])
  step(a)
  const reloaded=JSON.parse(JSON.stringify(data))
  initTrade(reloaded)
  const [seller,buyer]=reloaded.games
  const coins=seller.stock.coins
  buyer.stock.olives=91
  sail(reloaded)
  assert.equal(seller.stock.coins,coins+32)
  assert.deepEqual([seller.stock.pottery,seller.stock.olives,buyer.stock.olives],[0,10,91])
  buyer.stock.olives=90
  sail(reloaded)
  assert.deepEqual([seller.stock.olives,buyer.stock.olives],[0,100])
  assert.equal(seller.stock.coins,coins+32+23)
  assert.equal(buyer.stock.coins,b.stock.coins-23)
  assert.deepEqual(reloaded.routes.map(r=>r.deliveries),[1,1])
  assert.deepEqual(buyer.luxuries,{})
})

test('real colony balances, storage, payment and cargo move together or stay unchanged',()=>{
  const {a,b,data}=empire()
  const order={from:a.id,to:b.id,good:'wood'}
  assert.ok(!trading(data).ship(order).error)
  assert.deepEqual([a.stock.wood,b.stock.wood,a.stock.coins,b.stock.coins],[170,125,1273,899])
  assert.ok(a.events[0].message.includes(b.name)&&b.events[0].message.includes(a.name))
  function blocked(o){
    const before=structuredClone(data)
    assert.ok(trading(data).ship(o).error)
    assert.deepEqual(data,before)
  }
  blocked({...order,to:a.id})
  blocked({...order,to:'tyre'})
  blocked({...order,from:'memphis'})
  blocked({...order,good:'coins'})
  blocked({...order,to:'missing'})
  b.stock.wood=191;blocked(order)
  b.stock.wood=0;b.stock.coins=22;blocked(order)
  b.stock.coins=100;a.stock.wood=9;blocked(order)
  a.stock.wood=10;build(a,'remove',1,13);blocked(order)
})

test('seasonal routes run once from either end, keep reserves and wait for capacity',()=>{
  const {a,b,data}=empire()
  const order={from:a.id,to:b.id,good:'food'}
  toggleRoute(data,order)
  toggleRoute(data,{from:b.id,to:a.id,good:'food'})
  assert.equal(data.routes.length,1)
  const c=createGame('cyrene')
  addColony(data,c)
  data.current=2;sail(data)
  assert.equal(b.stock.food,150)
  data.current=1;sail(data)
  assert.equal(b.stock.food,160);assert.equal(a.stock.food,230)
  assert.equal(a.turn,0)
  a.stock.food=analyse(a).meals+9
  data.current=0;sail(data)
  assert.equal(b.stock.food,160)
  a.stock.food++;b.stock.food=300;sail(data)
  assert.equal(data.routes[0].deliveries,1)
  b.stock.food=290;sail(data)
  assert.equal(b.stock.food,300);assert.equal(a.stock.food,analyse(a).meals)
  toggleRoute(data,order)
  assert.equal(data.routes.length,0)
})

test('luxury supply renews after four seasons, pauses in a storm and needs an open harbour',()=>{
  const {a,data}=empire(),order={from:'memphis',to:a.id,good:'linen'}
  toggleRoute(data,order)
  sail(data)
  for(let i=1;i<=3;i++){
    step(a);sail(data)
    assert.equal(a.luxuries.linen,4-i)
    assert.equal(data.routes[0].deliveries,1)
  }
  step(a);sail(data)
  assert.equal(data.routes[0].deliveries,2)
  assert.equal(a.luxuries.linen,4)
  a.turn=12;a.luxuries={}
  sail(data);assert.deepEqual(a.luxuries,{})
  build(a,'beacon',10,4)
  sail(data);assert.equal(a.luxuries.linen,4)
  a.luxuries={};a.stock.coins=54;sail(data);assert.deepEqual(a.luxuries,{})
  a.stock.coins=55;build(a,'remove',1,13);sail(data);assert.deepEqual(a.luxuries,{})
})

test('warehouse capacity, dedicated guard pairs, service and raid protection track connected buildings',()=>{
  const {a,data}=empire()
  const guards=()=>walk(residents(analyse(a)),1,0).filter(p=>p.guard)
  assert.equal(guards().length,2)
  a.luxuries={perfume:4,glass:4,purple:4,jewels:4}
  const order={from:'memphis',to:a.id,good:'linen'}
  assert.match(trading(data).ship(order).error,/full/)
  build(a,'warehouse',10,4)
  const warehouse=a.buildings.at(-1)
  assert.equal(size(warehouse),4)
  assert.equal(size({type:'warehouse'}),3)
  assert.equal(plan(a,analyse(a),'remove',{i:13,j:7}).target,warehouse)
  assert.equal(guards().length,4)
  assert.ok(!trading(data).ship(order).error)
  assert.equal(analyse(a).luxuryBonus,12)
  build(a,'remove',10,4)
  a.militia.attacking=true;a.militia.force=100
  step(a)
  assert.equal(guards().length,2)
  assert.ok(!a.buildings.find(b=>b.type==='warehouse').burned)
  assert.deepEqual(a.luxuries,{perfume:3,glass:3,purple:3,jewels:3})
  build(a,'remove',10,11)
  assert.equal(guards().length,0)
  assert.equal(analyse(a).luxuryBonus,0)
  assert.ok(trading(data).ship(order).error)
})

test('old saves, duplicate names, restored snapshots and deletions preserve route identity',()=>{
  const g=createGame('ionia','Same',true)
  delete g.luxuries
  const data={current:1,games:[createGame('sicily','Same'),g]}
  openPort(data.games[0])
  initTrade(data)
  assert.deepEqual(g.luxuries,{})
  const order={from:g.id,to:data.games[0].id,good:'stone'}
  toggleRoute(data,order)
  addColony(data,structuredClone(g))
  assert.notEqual(g.id,data.games[2].id)
  const copy=JSON.parse(JSON.stringify(data))
  initTrade(copy);sail(copy)
  assert.deepEqual(copy.games.map(c=>c.stock.stone),[84,85,95])
  removeColony(copy,0)
  assert.equal(copy.current,0)
  assert.equal(copy.routes.length,0)
  assert.equal(copy.games[0].id,g.id)
})
