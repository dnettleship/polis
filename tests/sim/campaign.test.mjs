import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advanceSeason,newWorld,nextColony,prepareWorld,restoreSave,selectCity,settle,snapshot,switchWorld} from '../../src/campaign.js'
import {analyse,createGame,date,defence} from '../../src/game.js'
import {regions} from '../../src/world.js'

test('Syracuse opens the six coasts in order at permanent population milestones',()=>{
  const world=newWorld('campaign')
  const [capital]=world.games
  assert.deepEqual([capital.region,capital.name,capital.pop,date(capital)],['sicily','Syracuse',8,'Spring, 650 BC'])
  for(const [region,pop] of [['ionia',150],['cyrene',250],['cimmeria',400],['propontis',500],['liguria',600],['iberia',700]]){
    capital.pop=pop-1
    assert.equal(nextColony(world).ready,false)
    assert.equal(settle(world,region),false)
    assert.match(advanceSeason(world,{...analyse(capital),growth:1}),/can now found/)
    assert.equal(nextColony(world).ready,true)
    capital.pop-=10
    for(const other of Object.keys(regions))if(other!==region)assert.equal(settle(world,other),false)
    assert.equal(settle(world,region),true)
    assert.equal(settle(world,region),false)
  }
  assert.deepEqual(world.games.map(c=>c.region),['sicily','ionia','cyrene','cimmeria','propontis','liguria','iberia'])
  assert.equal(nextColony(world),undefined)
})

test('campaign time runs from Syracuse through the 600 BC founding and every switch',()=>{
  const world=newWorld('campaign')
  const [capital]=world.games
  for(let i=0;i<200;i++)advanceSeason(world)
  assert.equal(date(capital),'Spring, 600 BC')
  assert.equal(settle(world,'ionia'),false)
  capital.pop=150
  capital.progress=11
  assert.ok(settle(world,'ionia','Ephesus'))
  const colony=selectCity(world,1)
  assert.deepEqual([colony.pop,colony.progress,colony.founded],[8,11,200])
  assert.equal(colony.events[0].date,'Spring, 600 BC')
  assert.equal(defence(colony).remaining,10)
  const stock={...capital.stock},remaining=defence(capital).remaining
  colony.pop=500
  advanceSeason(world)
  assert.equal(nextColony(world).ready,false)
  assert.deepEqual(capital.stock,stock)
  assert.equal(defence(capital).remaining,remaining)
  assert.equal(date(capital),'Summer, 600 BC')
  assert.equal(date(colony),date(capital))
  assert.equal(capital.pop,150)
  colony.progress=8
  assert.equal(selectCity(world,0).progress,8)
  capital.pop=250
  assert.ok(settle(world,'cyrene'))
  const third=selectCity(world,2)
  assert.equal(third.events[0].date,'Summer, 600 BC')
  assert.equal(analyse(third).local.fair,false)
  for(let i=0;i<3;i++)advanceSeason(world)
  assert.ok(world.games.every(c=>date(c)==='Spring, 599 BC'))
  assert.equal(prepareWorld(JSON.parse(JSON.stringify(world))).games[2].founded,201)
})

test('freeplay starts in 650 BC in any region and cannot expand',()=>{
  for(const region in regions){
    const world=newWorld('freeplay',region,'My polis')
    const [city]=world.games
    assert.equal(city.name,'My polis')
    assert.equal(city.region,region)
    assert.equal(date(city),'Spring, 650 BC')
    city.pop=500
    for(const r in regions)assert.equal(settle(world,r),false)
    assert.equal(world.games.length,1)
    assert.equal(nextColony(world),undefined)
  }
})

test('saves contain exactly one world, preserving campaign colonies, calendar, orders and progress',()=>{
  const data={...newWorld('campaign'),archives:[],saves:[]}
  data.games[0].turn=202
  data.peak=255
  settle(data,'ionia','Miletus')
  selectCity(data,1)
  data.routes.push({from:data.games[0].id,to:data.games[1].id,good:'food'})
  data.saves.push(snapshot(data,'Autumn'))
  const solo=switchWorld(data,newWorld('freeplay','sicily'))
  assert.equal(solo.games.length,1)
  assert.deepEqual(solo.routes,[])
  assert.equal(solo.archives.length,1)
  const copy=restoreSave(JSON.parse(JSON.stringify(solo)),0)
  assert.equal(copy.mode,'campaign')
  assert.equal(copy.archives.length,2)
  assert.equal(copy.games[copy.current].name,'Miletus')
  assert.equal(date(copy.games[1]),'Autumn, 600 BC')
  assert.deepEqual(copy.routes,data.routes)
  assert.ok(settle(copy,'cyrene'))
  assert.equal(copy.saves[0].world.games.length,2)
  assert.equal(copy.archives[1].games.length,2)
  copy.saves.push(snapshot(copy,'Three cities'))
  for(const w of [...copy.archives,...copy.saves.map(s=>s.world)]){
    assert.equal(w.archives,undefined)
    assert.equal(w.saves,undefined)
  }
})

test('legacy snapshots stay in their own classic game and never join a new campaign',()=>{
  let data=prepareWorld({games:[createGame('sicily','Akragas')],current:0,archives:[],saves:[]})
  data.saves.push(snapshot(data,'Old city'))
  data=switchWorld(data,newWorld('campaign'))
  data=restoreSave(data,0)
  assert.equal(data.mode,'classic')
  assert.equal(data.games.length,2)
  assert.equal(data.games[1].name,'Akragas')
  assert.notEqual(data.games[0].id,data.games[1].id)
  assert.equal(data.archives[0].games.length,1)
  assert.equal(data.archives[0].games[0].name,'Syracuse')
  assert.ok(settle(data,'sicily','Naxos'))
})
