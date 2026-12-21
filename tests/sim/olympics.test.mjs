import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advanceConstruction,constructionDuration,createGame,analyse,apply,plan,step,gods,repair,date,sendAthletes,olympicTeam,nextGames} from '../../src/game.js'
import {newWorld,advanceSeason,settle,selectCity,prepareWorld,snapshot,restoreSave} from '../../src/campaign.js'
import {regions} from '../../src/world.js'
import {residents,thoughts} from '../../src/people.js'

const both=['runner','discus']
function build(city,type='gymnasium',i=4,j=2){
  const p=plan(city,analyse(city),type,{i,j})
  assert.ok(!p.error,p.error)
  apply(city,p)
  if(type==='gymnasium')advanceConstruction(analyse(city),constructionDuration)
  return city.buildings.at(-1)
}
const enter=(city,team=both)=>sendAthletes(city,analyse(city),team)
function playUntil(city,turn){
  while(city.turn<turn)step(city)
}
function start(region='ionia',turn=0){
  const city=createGame(region,undefined,false,turn)
  city.militia.next=100
  build(city)
  return city
}

test('one delegation per city requires a working gymnasium, an event and supplies',()=>{
  const g=createGame()
  assert.equal(enter(g),false)
  const gym=build(g,'gymnasium',5,3)
  assert.equal(enter(g),false)
  build(g,'road',4,3)
  assert.equal(enter(g),false)
  advanceConstruction(analyse(g),constructionDuration)
  assert.equal(analyse(g).n('gymnasium'),1)
  gym.burned=1
  assert.equal(enter(g),false)
  assert.ok(repair(g,[gym]))
  const stock={...g.stock}
  for(const team of [[],['runner','runner'],['unknown']])assert.equal(enter(g,team),false)
  assert.deepEqual(g.stock,stock)
  g.stock.food=19
  assert.equal(enter(g),false)
  assert.equal(g.stock.coins,stock.coins)
  g.stock.coins=39
  assert.equal(enter(g,['runner']),false)
  g.stock.coins=40
  assert.ok(enter(g,['runner']))
  assert.deepEqual([g.stock.coins,g.stock.food],[0,9])
  g.stock=stock
  assert.equal(enter(g,['discus']),false)
  assert.equal(g.delegation.team.length,1)
  build(g,'remove',5,3)
  assert.equal(analyse(g).n('gymnasium'),0)
  playUntil(g,16)
  assert.equal(g.lastGames.wins,1)
})

test('four-year cycle, precise rewards, four seasons of happiness and cumulative prestige',()=>{
  const g=start()
  const player=()=>residents(analyse(g)).find(p=>p.job==='Athlete')
  assert.equal(date({turn:nextGames(g)}),'Spring, 646 BC')
  assert.ok(enter(g))
  assert.match(thoughts(g,analyse(g),player()).opinion,/training at Olympia/)
  playUntil(g,15)
  assert.equal(g.prestige,0)
  assert.equal(g.lastGames,undefined)
  assert.equal(analyse(g).olympicBonus,0)
  const control=structuredClone(g)
  delete control.delegation
  for(let turn=16;turn<=20;turn++){
    step(g);step(control)
    assert.equal(control.prestige,0)
    assert.equal(control.lastGames,undefined)
    assert.equal(g.prestige,10)
    assert.equal(analyse(g).happiness-analyse(control).happiness,turn===20?0:5)
    if(turn===16)assert.equal(thoughts(g,analyse(g),player()).feeling,'Proud')
  }
  assert.equal(g.delegation,undefined)
  assert.equal(g.events.filter(e=>e.message.includes('Olympic victory')).length,1)
  assert.ok(Object.keys(gods).every(id=>g.favour[id]===75))
  assert.equal(nextGames(g),32)
  assert.ok(enter(g))
  playUntil(g,32)
  assert.equal(g.lastGames.wins,2)
  assert.equal(g.prestige,30)
  assert.equal(analyse(g).olympicBonus,10)
  assert.ok(Object.keys(gods).every(id=>g.favour[id]===100))
  playUntil(g,48)
  assert.equal(g.prestige,30)
  assert.equal(g.lastGames.turn,32)
  assert.equal(analyse(g).olympicBonus,0)
})

test('favour applies after temple drift, survives dedication and respects the cap',()=>{
  const city=start('cyrene',5)
  assert.ok(enter(city))
  playUntil(city,15)
  build(city,'athena',-7,-1)
  city.favour.athena=55
  city.favour.apollo=95
  step(city)
  assert.equal(city.lastGames.wins,2)
  assert.equal(city.favour.athena,82)
  assert.equal(analyse(city).blessing('athena'),2)
  assert.equal(city.favour.apollo,100)
  assert.equal(analyse(city).blessing('apollo'),0)
  build(city,'apollo',-1,-7)
  assert.equal(analyse(city).blessing('apollo'),2)
  step(city)
  assert.equal(city.favour.apollo,97)
})

test('late entries risk returning empty-handed and reloading cannot reroll results',()=>{
  const city=start('ionia',15)
  assert.ok(olympicTeam(city).every(a=>a.chance<50))
  assert.ok(enter(city))
  const copy=JSON.parse(JSON.stringify(city))
  step(city);step(copy)
  assert.deepEqual(copy.lastGames,city.lastGames)
  assert.equal(city.lastGames.wins,0)
  assert.equal(city.prestige,0)
  assert.equal(analyse(city).olympicBonus,0)
  assert.deepEqual(city.favour,{})
  assert.match(city.events[0].message,/without a wreath/)
})

test('all coasts share the same dates, with an advantage for early entry',()=>{
  for(const region in regions){
    const g=start(region,17)
    assert.equal(nextGames(g),32)
    const early=olympicTeam(g)
    assert.ok(enter(g))
    playUntil(g,31)
    const late=olympicTeam(g)
    assert.ok(early.every((a,index)=>a.chance>late[index].chance))
    assert.deepEqual(g.delegation.team,early)
    step(g)
    assert.ok(g.lastGames.wins>=1)
    assert.equal(nextGames(g),48)
  }
})

test('campaign delegations compete together across a save, even in inactive colonies',()=>{
  const world={...newWorld('campaign'),archives:[],saves:[]}
  const capital=world.games[0]
  capital.turn=6;capital.militia.next=40
  world.peak=150
  assert.ok(settle(world,'ionia','Ephesus'))
  for(const city of world.games){build(city);assert.ok(enter(city))}
  selectCity(world,1).militia.next=40
  world.saves.push(snapshot(world,'On the road'))
  const restored=restoreSave(JSON.parse(JSON.stringify(world)),0)
  const [first,second]=restored.games,stock={...first.stock}
  for(let i=0;i<10;i++)advanceSeason(restored)
  for(const city of restored.games){
    assert.equal(city.lastGames.turn,16)
    assert.ok(city.prestige>0)
    assert.equal(city.delegation,undefined)
    assert.ok(city.events.some(e=>e.message.startsWith('Olympic victory')))
  }
  assert.deepEqual(first.stock,stock)
  assert.notDeepEqual(first.lastGames.team,second.lastGames.team)
  assert.ok(restored.saves[0].world.games.every(g=>g.delegation&&!g.prestige))
  for(let i=0;i<4;i++)advanceSeason(restored)
  assert.equal(analyse(selectCity(restored,0)).olympicBonus,0)
})

test('classic saves without prestige can join the next Games on their original calendar',()=>{
  const city=start('ionia',8)
  delete city.prestige
  const data=prepareWorld({current:0,games:[city],archives:[],saves:[{game:structuredClone(city)}]})
  assert.equal(city.prestige,0)
  const restored=restoreSave(data,0),copy=restored.games[1]
  assert.equal(copy.prestige,0)
  assert.ok(enter(copy))
  for(let i=0;i<8;i++)advanceSeason(restored)
  assert.equal(copy.prestige,10)
  assert.equal(city.turn,8)
  assert.equal(city.prestige,0)
})
