import {test} from 'node:test'
import assert from 'node:assert/strict'
import {regions,cells} from '../../src/world.js'
import {createGame,plan,apply,analyse,sites,deposits,step,recruit,festivalPrice} from '../../src/game.js'
import {wonders,project,projectStatus,totalTime,buildSeason,remainingCosts,dedicate} from '../../src/wonders.js'
import {mines,capacity,materials} from '../../src/metals.js'
import {initTrade,trading,sail,toggleRoute,tradingPartners} from '../../src/trade.js'
import {approach,freePlots} from '../helpers/road-access.mjs'

function add(g,type,at){
  const p=plan(g,analyse(g),type,at)
  assert.ok(!p.error,JSON.stringify([type,at,p.error]))
  apply(g,p)
  return g.buildings.at(-1)
}
function connect(g,type,candidates){
  const {site,path}=approach(g,type,candidates)
  for(const p of path)add(g,'road',p)
  const b=add(g,type,site)
  assert.ok(analyse(g).live.has(b))
  return b
}
for(const region in regions)test(region+' has distinct, reachable outer deposits and no inland mining',()=>{
  const g=createGame(region),s=analyse(g)
  for(const t of mines){
    const choices=sites(g,s,t)
    const other=mines.find(x=>x!==t)
    const markers=deposits(region,t)
    assert.ok(markers.length>=2)
    assert.ok(markers.length<regions[region].hills.length)
    for(const [a,b] of markers){
      const nearby=choices.filter(p=>Math.hypot(a-p.i-1,b-p.j-1)<=4)
      const colony=structuredClone(g)
      connect(colony,t,nearby)
      const sim=analyse(colony)
      const rate=region==='cimmeria'&&t==='ironMine'||region==='sicily'&&t==='copperMine'?16:12
      assert.equal(sim.delta[t==='ironMine'?'ironOre':'copperOre'],rate)
    }
    for(const p of choices){
      assert.ok(Math.hypot(p.i+1,p.j+1)>22)
      assert.ok(!plan(g,s,t,p).error)
      assert.match(plan(g,s,other,p).error,/deposit/)
    }
    const marked=new Set(choices.map(p=>p.i+','+p.j))
    for(const p of cells(-44,-54,110)){
      assert.equal(!plan(g,s,t,p).error,marked.has(p.i+','+p.j))
    }
    const bad=plan(g,s,t,{i:8,j:1})
    assert.match(bad.error,/deposit/)
    const before=structuredClone(g)
    apply(g,bad)
    assert.deepEqual(g,before)
  }
})

test('the smelter observes inputs, selected output, storage, road access and recruiting costs',()=>{
  const g=createGame('ionia',undefined,true)
  const b=add(g,'smelter',{i:10,j:4})
  assert.equal(analyse(g).delta.iron,0)
  g.stock.ironOre=10
  step(g)
  assert.equal(g.stock.ironOre,0)
  assert.equal(g.stock.iron,35)
  b.mode='copper';g.stock.copperOre=10
  step(g)
  assert.equal(g.stock.copper,5)
  b.mode='bronze'
  assert.equal(analyse(g).delta.bronze,0)
  g.stock.tin=1
  step(g)
  assert.deepEqual([g.stock.bronze,g.stock.copper,g.stock.tin],[5,1,0])
  g.stock.bronze=100;g.stock.copper=4;g.stock.tin=1
  assert.equal(analyse(g).delta.tin,0)
  const yard=connect(g,'yard',freePlots(g,'yard'))
  assert.equal(capacity(analyse(g),'bronze'),200)
  assert.equal(analyse(g).delta.bronze,5)
  b.mode='idle';assert.equal(analyse(g).delta.bronze,0)
  b.mode='bronze';yard.burned=1
  assert.equal(analyse(g).delta.bronze,0)
  add(g,'barracks',{i:10,j:-3})
  g.stock.iron=4
  assert.ok(!recruit(g,'hoplite'))
  g.stock.iron=5
  assert.ok(recruit(g,'hoplite'))
  assert.equal(g.stock.iron,0)
  assert.ok(recruit(g,'peltast'))
})

test('older cities gain material stores and automatic imports stop at the outstanding bill',()=>{
  const g=createGame('ionia',undefined,true)
  for(const k in materials)delete g.stock[k]
  const data={games:[g],current:0}
  initTrade(data)
  assert.equal(g.stock.iron,30)
  const cargo=(from,good)=>({from,to:g.id,good})
  const copper=cargo('kition','copper'),gold=cargo('sardis','gold'),tin=cargo('caere','tin')
  const depot=g.buildings.find(b=>b.type==='warehouse')
  depot.burned=1
  assert.match(trading(data).ship(copper).error,/warehouse/)
  delete depot.burned
  for(const order of [copper,gold,tin])toggleRoute(data,order)
  assert.equal(tradingPartners(data),0)
  sail(data);sail(data)
  assert.equal(tradingPartners(data),3)
  assert.deepEqual([g.stock.copper,g.stock.gold,g.stock.tin],[10,10,10])
  g.stage=5
  connect(g,'colossus')
  sail(data);sail(data);sail(data)
  assert.deepEqual([g.stock.copper,g.stock.gold,g.stock.tin],[40,10,30])
  assert.deepEqual(data.routes.map(r=>r.deliveries),[4,1,3])
  toggleRoute(data,copper)
  assert.equal(tradingPartners(data),2)
  for(let i=0;i<6;i++)step(g)
  assert.equal(g.stock.tin,30)
})

test('a paused, disconnected, unstaffed or raided construction site consumes nothing',()=>{
  const g=createGame('ionia',undefined,true)
  g.stage=5
  const b=connect(g,'library')
  const s=analyse(g),before={...g.stock}
  b.paused=true;buildSeason(g,s)
  b.paused=false;g.militia.attacking=true;buildSeason(g,s)
  g.militia.attacking=false;buildSeason(g,{...s,live:new Set()})
  buildSeason(g,{...s,jobs:g.pop})
  assert.deepEqual(g.stock,before)
  assert.equal(b.work,0)
  g.stock.stone=0
  buildSeason(g,s)
  assert.equal(b.work,0)
  assert.equal(b.delivered.wood,15)
  b.priority=true;g.stock.stone=100
  buildSeason(g,{...s,jobs:g.pop-15})
  assert.equal(b.work,15)
  assert.deepEqual(b.delivered,{stone:100,wood:60})
  assert.equal(remainingCosts(b).wood,140)
  const copy=JSON.parse(JSON.stringify(g))
  for(let k=0;k<4;k++)buildSeason(copy,analyse(copy))
  assert.equal(project(copy).phase,1)
  assert.equal(copy.stock.wood,before.wood-60)
  assert.equal(copy.stock.stone,0)
})

for(const type in wonders)test(type+' follows its five-stage budget, dedication rules and permanent reward',()=>{
  const g=createGame('ionia',undefined,true)
  const {site}=approach(g,type)
  assert.match(plan(g,analyse(g),type,site).error,/five chapters/)
  g.stage=5
  if(wonders[type].coast)assert.match(plan(g,analyse(g),type,{i:0,j:-19}).error,/sea/)
  const b=connect(g,type)
  assert.match(plan(g,analyse(g),'library',site).error,/One wonder/)
  assert.ok(plan(g,analyse(g),'remove',b).error)
  const budget=remainingCosts(b)
  Object.assign(g.stock,budget)
  const s=analyse(g)
  for(let k=0;k<totalTime(type);k++){
    assert.ok(projectStatus(g,s).percent<100)
    buildSeason(g,s)
    g.turn++
  }
  for(const key in budget)assert.equal(g.stock[key],0)
  assert.equal(b.phase,5)
  assert.equal(projectStatus(g,s).percent,100)
  assert.equal(analyse(g).wonder,null)
  assert.ok(!dedicate(g,s,3))
  g.pop=500;g.stock.food=100
  const happy={...s,happiness:85}
  assert.ok(!dedicate(g,happy,2))
  assert.ok(!dedicate(g,{...s,happiness:84},3))
  assert.ok(!dedicate(g,{...happy,live:new Set()},3))
  g.militia.attacking=true
  assert.ok(!dedicate(g,happy,3))
  g.militia.attacking=false
  assert.ok(dedicate(g,happy,3))
  assert.equal(g.stock.food,0)
  assert.ok(!dedicate(g,happy,3))
  g.turn=12
  const next=analyse(g)
  assert.equal(next.wonder,type)
  if(type==='olympion')assert.deepEqual(festivalPrice(next),{coins:150,food:50})
  if(type==='pharos'){assert.ok(next.safe);assert.equal(next.portProfit,45)}
  if(type==='library')assert.equal(next.delta.wood,18+4*next.blessing('athena'))
  if(type==='colossus'){
    g.turn=15
    assert.equal(analyse(g).portProfit,39)
  }
})
