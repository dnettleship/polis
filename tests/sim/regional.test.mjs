import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {advanceConstruction,constructionDuration,analyse,apply,createGame,plan,repair,step} from '../../src/game.js'
import {residents,walk} from '../../src/people.js'
import {localLife,specialties} from '../../src/regional.js'
import {regions} from '../../src/world.js'

function place(g,type,i,j,end){
  const p=plan(g,analyse(g),type,{i,j},end)
  assert.ok(!p.error,type+' · '+p.error)
  apply(g,p)
  return g.buildings.at(-1)
}
const bonuses={ionia:[8,0,0],sicily:[0,8,12],cyrene:[0,0,24],cimmeria:[0,0,8],propontis:[0,0,10],liguria:[0,0,8],iberia:[0,0,12]}
for(const region in regions)test(region+' has an exclusive regional building with working roads and repairs',()=>{
  const g=createGame(region),base=analyse(g),{type}=specialties[region]
  assert.ok(existsSync('assets/'+type+'.webp')&&existsSync('assets/back-'+type+'.webp'))
  for(const other of Object.values(specialties))if(other.type!==type){
    const p=plan(g,base,other.type,{i:4,j:3})
    assert.match(p.error,/Only available/)
    const before=structuredClone(g)
    apply(g,p)
    assert.deepEqual(g,before)
  }
  const site=place(g,type,4,3)
  const check=on=>{
    const s=analyse(g)
    assert.equal(s.live.has(site),on)
    assert.equal(residents(s).some(p=>p.site===site),on)
    assert.deepEqual([s.happiness-base.happiness,s.delta.food-base.delta.food,s.delta.coins-base.delta.coins],
      on?bonuses[region]:[0,0,0])
    assert.deepEqual(analyse(JSON.parse(JSON.stringify(g))).local,s.local)
  }
  check(true)
  place(g,'remove',3,3)
  check(false)
  place(g,'road',3,3)
  check(true)
  site.burned=1
  check(false)
  assert.ok(repair(g,[site]))
  check(true)
  place(g,'remove',4,3)
  check(false)
  assert.ok(!plan(g,analyse(g),type,{i:4,j:3}).error)
})

const guests=g=>walk(residents(analyse(g)),g.pop,0).filter(p=>p.visitor)
test('the spring fair arrives and leaves without using population or changing resident identities',()=>{
  const g=createGame('cyrene')
  const names=()=>residents(analyse(g)).filter(p=>!p.visitor).map(p=>p.name)
  const citizens=names()
  assert.deepEqual(guests(g).map(p=>p.image),['breeder','dealer'])
  for(let i=0;i<3;i++){
    step(g)
    assert.equal(guests(g).length,0)
    assert.deepEqual(names(),citizens)
  }
  assert.match(step(g),/Libyan horse fair/)
  assert.equal(guests(g).length,2)
  assert.equal(new Set(residents(analyse(g)).map(p=>p.k)).size,residents(analyse(g)).length)
  place(g,'silphium',-6,1)
  place(g,'road',3,3,{i:3,j:10})
  place(g,'harbour',3,11)
  advanceConstruction(analyse(g),constructionDuration)
  assert.equal(analyse(g).local.coins,40)
  g.pop=4
  assert.equal(analyse(g).delta.coins,12+Math.floor(4/13*(40+20)))
})
test('regional buildings are not limited to one per colony and each one adds its yield',()=>{
  const g=createGame('cyrene')
  place(g,'silphium',-6,1)
  assert.equal(analyse(g).local.coins,24)
  const second=place(g,'silphium',4,3)
  assert.equal(analyse(g).local.count,2)
  assert.equal(analyse(g).local.coins,48)
  place(g,'remove',3,3)
  assert.equal(analyse(g).local.coins,24,'an unconnected field earns nothing')
  place(g,'road',3,3)
  second.burned=1
  assert.equal(analyse(g).local.coins,24)
  const sicily=createGame('sicily')
  place(sicily,'vineyard',-6,1);place(sicily,'vineyard',4,3)
  assert.deepEqual([analyse(sicily).local.food,analyse(sicily).local.coins],[16,24])
})
test('extra stoas add half the first one’s happiness, up to four',()=>{
  const g=createGame('ionia')
  place(g,'stoa',-6,1)
  assert.equal(analyse(g).local.happiness,8)
  place(g,'stoa',4,3)
  assert.equal(analyse(g).local.happiness,12)
  const life=count=>localLife({region:'ionia',turn:0},t=>t==='stoa'?count:0).happiness
  assert.deepEqual([1,2,3,4,6].map(life),[8,12,16,20,20])
})
test('Scythian traders only visit working Cimmerian markets and the post rewards market access',()=>{
  const g=createGame('cimmeria')
  place(g,'outpost',-6,1)
  const market=place(g,'market',5,3)
  assert.equal(guests(g).length,0)
  assert.equal(analyse(g).local.coins,8)
  place(g,'road',4,3)
  const [trader]=guests(g)
  assert.equal(trader.job,'Scythian trader')
  assert.equal(trader.site,market)
  assert.equal(analyse(g).delta.coins,13+24+16)
  market.burned=1
  assert.equal(guests(g).length,0)
  assert.ok(repair(g,[market]))
  assert.equal(guests(g)[0].k,trader.k)
  place(g,'remove',4,3)
  assert.equal(guests(g).length,0)
})
test('the Ionian poet has four seasonal verses and a theatre lifts the stoa bonus',()=>{
  const g=createGame('ionia'),verses=new Set()
  for(let i=0;i<4;i++){
    assert.equal(guests(g)[0].job,'Ionian poet')
    verses.add(analyse(g).local.verse)
    step(g)
  }
  assert.equal(verses.size,4)
  place(g,'stoa',4,3)
  place(g,'theatre',3,-9)
  assert.equal(analyse(g).local.happiness,8)
  advanceConstruction(analyse(g),constructionDuration)
  assert.equal(analyse(g).local.happiness,12)
})
test('the autumn vintage pays once, and Etna signals ash one season ahead',()=>{
  const g=createGame('sicily')
  place(g,'vineyard',4,3)
  const coins=g.stock.coins
  for(const income of [12,12,36,12]){
    assert.equal(analyse(g).local.coins,income)
    step(g)
  }
  assert.equal(g.stock.coins,coins+4*13+72)
  assert.equal(guests(g).length,0)
  g.turn=11
  assert.match(analyse(g).local.story,/next season/)
  step(g)
  assert.match(analyse(g).local.story,/Ash drifts/)
})
