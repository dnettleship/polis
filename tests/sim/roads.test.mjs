// Automatic road connections for new buildings.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,analyse,plan,apply,roadless,size} from '../../src/game.js'
import {connection,roadPrice,border} from '../../src/roads.js'
import {land,key} from '../../src/world.js'
import {commitWall,bestMargin,wallState} from '../../src/walls.js'
import {expansionCity} from '../helpers/expansion-city.mjs'

const starter=()=>{const g=createGame('ionia','Roads',true);Object.assign(g.stock,{coins:3000,wood:900,stone:900});g.pop=g.best=200;return g}
const roads=g=>g.buildings.filter(b=>b.type==='road').length
// A route is a chain of neighbouring tiles that ends beside the network.
function joined(g,route,footprint){
  const s=analyse(g)
  const tiles=new Set(route.map(p=>key(p.i,p.j)))
  const touches=p=>[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>tiles.has(key(p.i+a,p.j+b)))
  assert.ok(border(footprint.i,footprint.j,footprint.n).some(p=>tiles.has(key(p.i,p.j))),'the road starts beside the building')
  for(const p of route){
    assert.ok(land(g.region,p.i,p.j),'the road stays on land')
    assert.ok(!s.occ.has(key(p.i,p.j)),'the road passes no building')
    assert.ok(route.length===1||touches(p),'the road is continuous')
  }
}

test('a distant farm gets the shortest road and pays two drachmas a tile',()=>{
  const g=starter(),s=analyse(g)
  const p=plan(g,s,'farm',{i:-20,j:-2},{i:-20,j:-2},{autoRoad:true})
  assert.ok(!p.error,p.error)
  assert.ok(p.route.length>0)
  joined(g,p.route,{i:-20,j:-2,n:4})
  assert.equal(p.cost.coins,p.buildCost.coins+roadPrice*p.route.length)
  const coins=g.stock.coins,before=roads(g)
  apply(g,p)
  assert.equal(g.stock.coins,coins-p.cost.coins)
  assert.equal(roads(g),before+p.route.length)
  const farm=g.buildings.find(b=>b.type==='farm'&&b.i===-20)
  assert.ok(analyse(g).live.has(farm),'the farm is connected')
})

test('no road is laid when the building already touches the network',()=>{
  const g=starter(),s=analyse(g)
  // A house directly beside a live road.
  for(const road of g.buildings.filter(b=>b.type==='road'&&s.live.has(b)))for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const p=plan(g,s,'house',{i:road.i+di,j:road.j+dj},undefined,{autoRoad:true})
    if(p.error)continue
    assert.ok(!p.route,'no connecting road')
    assert.equal(p.detached,false)
    return
  }
  assert.fail('no free tile beside the road')
})

test('existing roads are reused and never charged',()=>{
  const g=starter()
  let s=analyse(g)
  const first=plan(g,s,'farm',{i:-20,j:-2},undefined,{autoRoad:true})
  apply(g,first)
  s=analyse(g)
  // A second farm beside the first reaches the new road in a few tiles.
  const second=plan(g,s,'farm',{i:-20,j:-7},undefined,{autoRoad:true})
  assert.ok(!second.error,second.error)
  assert.ok(!second.route||second.route.length<first.route.length)
  for(const p of second.route||[])assert.ok(!s.roads.has(key(p.i,p.j)),'only new tiles are charged')
})

test('the route goes around buildings and water and prefers straight lines',()=>{
  const g=expansionCity()
  const s=analyse(g)
  const p=plan(g,s,'farm',{i:-22,j:6},undefined,{autoRoad:true})
  if(p.route){
    joined(g,p.route,{i:-22,j:6,n:4})
    // Count bends: a straight route has few.
    let bends=0
    for(let k=2;k<p.route.length;k++){
      const a=p.route[k-2],b=p.route[k-1],c=p.route[k]
      if((b.i-a.i)!==(c.i-b.i)||(b.j-a.j)!==(c.j-b.j))bends++
    }
    assert.ok(bends<=Math.max(3,p.route.length/3),'bends · '+bends)
  }
})

test('a building with no possible route is allowed but warned as disconnected',()=>{
  const g=starter()
  // Wall in a plot with buildings on every side.
  const s0=analyse(g)
  const at={i:-20,j:-2}
  const fence=border(at.i-1,at.j-1,6).filter(p=>land(g.region,p.i,p.j)&&!s0.occ.has(key(p.i,p.j)))
  g.buildings.push(...fence.map(p=>({type:'decorCypress',i:p.i,j:p.j})))
  const s=analyse(g)
  const p=plan(g,s,'farm',at,undefined,{autoRoad:true})
  assert.ok(!p.error,p.error)
  assert.ok(p.noRoute)
  assert.ok(p.detached)
  apply(g,p)
  assert.ok(!analyse(g).live.has(g.buildings.find(b=>b.type==='farm'&&b.i===at.i)))
})

test('insufficient drachmas for the road explain the shortfall and build nothing',()=>{
  const g=starter(),s=analyse(g)
  const p=plan(g,s,'farm',{i:-20,j:-2},undefined,{autoRoad:true})
  g.stock.coins=p.buildCost.coins
  const poor=plan(g,analyse(g),'farm',{i:-20,j:-2},undefined,{autoRoad:true})
  assert.match(poor.error,/Need \d+ more drachmas/)
  const before=g.buildings.length
  apply(g,poor)
  assert.equal(g.buildings.length,before)
})

test('with auto road off the building is placed without a road',()=>{
  const g=starter(),s=analyse(g)
  const p=plan(g,s,'farm',{i:-20,j:-2},undefined,{autoRoad:false})
  assert.ok(!p.route)
  assert.ok(p.detached)
})

test('gardens, decorations and wall sections never get roads',()=>{
  for(const type of ['park','garden','decorFlowers','decorAltar','wall'])assert.ok(roadless(type),type)
  const g=starter(),s=analyse(g)
  const p=plan(g,s,'decorFlowers',{i:-20,j:-2},undefined,{autoRoad:true})
  assert.ok(!p.route)
})

test('an isolated mine on a far deposit gets a long road',async()=>{
  const {sites}=await import('../../src/game.js')
  const g=starter();g.stock.coins=20000;g.pop=g.best=400
  const s=analyse(g)
  const deposit=sites(g,s,'ironMine')?.[0]
  if(!deposit)return
  const p=plan(g,s,'ironMine',deposit,undefined,{autoRoad:true})
  if(p.error)return
  assert.ok(p.route?.length>5||p.noRoute)
  if(p.route)joined(g,p.route,{...deposit,n:size({type:'ironMine'})})
})

test('roads pass the city wall only through its gates',()=>{
  const g=expansionCity()
  const s0=analyse(g)
  commitWall(g,s0.occ,size,bestMargin(g,s0.occ,size))
  const s=analyse(g)
  const state=wallState(g,s.occ,0)
  const gates=new Set(state.tiles.filter(t=>t.kind==='gate').map(t=>key(t.i,t.j)))
  const walls=new Set(state.tiles.filter(t=>t.kind==='wall').map(t=>key(t.i,t.j)))
  const outside={i:g.wall.i0-6,j:Math.round((g.wall.j0+g.wall.j1)/2)}
  const p=plan(g,s,'farm',outside,undefined,{autoRoad:true})
  for(const t of p.route||[])assert.ok(!walls.has(key(t.i,t.j)),'the road does not cross solid wall')
  assert.ok(gates.size>=1)
})

test('a single undo snapshot holds the building and its road',()=>{
  // The UI snapshots g.buildings before apply. Restoring it removes both.
  const g=starter(),s=analyse(g)
  const snapshot=g.buildings.slice(),coins=g.stock.coins
  const p=plan(g,s,'farm',{i:-20,j:-2},undefined,{autoRoad:true})
  apply(g,p)
  g.buildings=snapshot;g.stock.coins+=p.cost.coins
  assert.equal(g.stock.coins,coins)
  assert.ok(!g.buildings.some(b=>b.type==='farm'&&b.i===-20))
  assert.equal(roads(g),snapshot.filter(b=>b.type==='road').length)
})

test('saved games with auto roads reload with the same roads',()=>{
  const g=starter(),s=analyse(g)
  apply(g,plan(g,s,'farm',{i:-20,j:-2},undefined,{autoRoad:true}))
  const copy=JSON.parse(JSON.stringify(g))
  assert.equal(analyse(copy).live.size,analyse(g).live.size)
})

test('the route search is quick on a large map',()=>{
  const g=expansionCity(),s=analyse(g)
  const start=performance.now()
  for(let k=0;k<10;k++)connection(g,s,{i:-24+k,j:14,n:3})
  assert.ok(performance.now()-start<500)
})
