import test from 'node:test'
import assert from 'node:assert/strict'
import {analyse,createGame,date} from '../../src/game.js'
import {newWorld,prepareWorld,eclipseDue,resolveEclipse} from '../../src/campaign.js'

for(const offer of [true,false])test('Eclipse with offering '+offer,()=>{
  const world=newWorld('campaign'),g=world.games[0]
  g.turn=7
  assert.equal(eclipseDue(world),false)
  g.turn++
  assert.equal(date(g),'Spring, 648 BC')
  g.stock.coins=49
  assert.equal(resolveEclipse(world,true),false)
  g.stock.coins=50
  assert.ok(resolveEclipse(world,offer))
  assert.equal(g.stock.coins,offer?0:50)
  assert.equal(resolveEclipse(world,false),false)
  for(const turn of [8,11,12]){
    g.turn=turn
    assert.equal(analyse(g).happiness-analyse({...g,eclipse:0}).happiness,turn===12?0:offer?5:-5)
  }
  g.turn=8
  world.games.push(createGame('ionia','Miletus',false,8))
  world.current=1
  assert.equal(eclipseDue(prepareWorld(structuredClone(world))),false)
})
test('Old Classic cities keep independent calendars',()=>{
  const city=createGame()
  delete city.eclipse
  const world=prepareWorld({current:0,games:[city,createGame()]})
  city.turn=9
  assert.equal(eclipseDue(world),false)
  city.turn=8
  assert.ok(resolveEclipse(world,false))
  world.current=1
  world.games[1].turn=8
  assert.ok(eclipseDue(world))
})
