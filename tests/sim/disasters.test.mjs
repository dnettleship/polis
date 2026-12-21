import test from 'node:test'
import assert from 'node:assert/strict'
import {analyse,apply,createGame,plan,repair,repairCost,step} from '../../src/game.js'
import {regions} from '../../src/world.js'
import {ignite} from '../../src/battle.js'
import {quakeRuins} from '../../src/disaster-ui.js'

function add(g,type,i,j){
  const p=plan(g,analyse(g),type,{i,j})
  assert.ok(!p.error,p.error)
  apply(g,p)
}

for(const region in regions){
  test(region+' takes one loss every four years and recovers after two seasons',()=>{
    const r=regions[region],first=r.firstEvent??12
    const resource=r.loss??(region==='ionia'?'coins':'food')
    // Physicians and barracks are larger, so they stand either side of the Agora.
    const spots=['physician','barracks'].includes(r.guard)?[[-6,-4],[4,-4]]:[[-2,-5],[0,-5],[-4,-5]]
    for(const protectedCity of [false,true]){
      const g=createGame(region)
      g.militia.next=1000
      add(g,'house',4,3)
      if(protectedCity){
        g.stock.coins+=300;g.stock.wood+=50;g.stock.stone+=50
        for(const [i,j] of spots.slice(0,r.needed||1))add(g,r.guard,i,j)
      }
      for(const turn of [first,first+16,first+32]){
        while(g.turn<turn-1){
          assert.equal(analyse(g).weather,false)
          step(g)
        }
        g.pop=12
        g.stock.food=150
        const prior=analyse(g)
        assert.equal(prior.until,1)
        assert.equal(prior.safe,protectedCity)
        const available=g.stock[resource]+prior.storedDelta[resource]
        step(g,prior)
        const lost=Math.ceil(available*(protectedCity?10:30)/100)
        assert.equal(g.lastDisaster.turn,turn)
        assert.equal(g.lastDisaster.lost,lost)
        assert.equal(g.stock[resource],available-lost)
        const s=analyse(g)
        assert.equal(s.until,16)
        assert.equal(s.weatherLeft,2)
        assert.equal(s.happiness,prior.happiness-(protectedCity?5:20))
        if(!protectedCity)assert.equal(s.growth,0)
        const after=g.stock[resource]+s.storedDelta[resource]
        step(g,s)
        assert.equal(g.stock[resource],after)
        assert.equal(analyse(g).weatherLeft,1)
        step(g)
        assert.equal(analyse(g).weather,false)
        assert.equal(analyse(g).until,14)
      }
    }
  })
}

test('a lighthouse restores fishing and shipping mid-storm without refunding the treasury',()=>{
  const g=createGame('ionia',undefined,true)
  g.turn=11
  g.militia.next=50
  step(g)
  assert.equal(regions.ionia.event,'Sea storm')
  const storm=analyse(g),loss=g.lastDisaster.lost
  assert.equal(storm.portProfit,0)
  assert.equal(storm.catchSize,0)
  add(g,'beacon',10,4)
  const safe=analyse(g)
  assert.ok(safe.portProfit>0&&safe.catchSize>0)
  assert.equal(g.lastDisaster.lost,loss)
  assert.equal(safe.happiness-storm.happiness,15)
})

test('earthquakes recur at 20-year intervals, persist and allow repairs independent of raid losses',()=>{
  const g=createGame('ionia',undefined,true)
  g.militia.next=1000
  g.turn=78
  const old=g.buildings.find(b=>b.type==='house')
  old.burned=66
  step(g)
  assert.equal(g.lastQuake,undefined)
  const copy=structuredClone(g)
  step(g);step(copy)
  assert.deepEqual(g.lastQuake,copy.lastQuake)
  assert.deepEqual(g.buildings,copy.buildings)
  const ruins=quakeRuins(g)
  assert.equal(g.lastQuake.turn,80)
  assert.equal(ruins.length,Math.ceil(0.15*g.buildings.filter(b=>!['road','garden','hall'].includes(b.type)&&b!==old).length))
  assert.equal(g.lastQuake.types.length,ruins.length)
  const s=analyse(g)
  assert.ok(ruins.every(b=>!s.live.has(b)&&b.burned===80&&ignite(b,{...g,progress:16})===0))
  assert.ok(g.buildings.every(b=>!['hall','road','garden'].includes(b.type)||!b.burned))
  assert.ok(repairCost(ruins).coins>0)
  assert.ok(repair(g,ruins))
  assert.equal(old.burned,66)
  assert.equal(quakeRuins(g).length,0)
  assert.ok(ruins.every(b=>!b.burned&&!b.quake))
  for(;g.turn<159;){
    step(g)
    assert.equal(g.lastQuake.turn,80)
  }
  step(g)
  assert.equal(g.lastQuake.turn,160)
  assert.ok(quakeRuins(g).length>0)
})

test('earthquakes spare wonders, the Agora and roads even with no targets',()=>{
  const g=createGame()
  g.turn=79
  g.militia.next=100
  g.buildings=g.buildings.filter(b=>['hall','road'].includes(b.type))
  g.buildings.push({type:'pharos',i:4,j:3,dedicated:true,phase:5,delivered:{}})
  step(g)
  assert.deepEqual(g.lastQuake.types,[])
  assert.ok(!g.buildings.some(b=>b.burned))
})
