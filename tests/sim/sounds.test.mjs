import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,analyse} from '../../src/game.js'
import {projection} from '../../src/view.js'
import {soundscape} from '../../src/sounds.js'

const view=projection(0)
const at=(i,j,radius=120)=>{const p=view.point(i,j);return {x:p.x,y:p.y,radius,point:view.point,unproject:view.unproject}}

test('the market is loudest near the Agora and quiet far away', () => {
  const g=createGame('ionia','Test',true),s=analyse(g)
  const near=soundscape(g,s,at(-1,2)),far=soundscape(g,s,at(-60,-60))
  assert.ok(near.market>.4,'market near the Agora')
  assert.ok(far.market<.05,'market far away')
})

test('the sea and gulls are heard by the harbour', () => {
  const g=createGame('ionia','Test',true),s=analyse(g)
  const shore=soundscape(g,s,at(1,15)),inland=soundscape(g,s,at(-2,-2,40))
  assert.ok(shore.sea>inland.sea,'more sea at the shore')
  assert.ok(shore.gulls>.4,'gulls at the harbour')
})

test('workshops fall silent when the game is paused', () => {
  const g=createGame('ionia','Test',true)
  g.buildings.push({type:'kiln',i:20,j:-2})
  const s=analyse(g)
  assert.ok(soundscape(g,s,at(21,-1)).crafts>.3)
  assert.equal(soundscape(g,s,at(21,-1),{speed:0}).crafts,0)
})

test('seasons change the wildlife', () => {
  const g=createGame('ionia','Test',true),s=analyse(g)
  g.turn=1
  const summer=soundscape(g,s,at(-2,-2))
  g.turn=3
  const winter=soundscape(g,s,at(-2,-2))
  assert.ok(summer.cicadas>0&&winter.cicadas===0,'cicadas only in summer')
  assert.ok(winter.wind>summer.wind,'winter is windier')
  assert.ok(summer.birds>winter.birds,'more birdsong in summer')
})

test('the soundscape pans toward its source', () => {
  const g=createGame('ionia','Test',true),s=analyse(g)
  const p=view.point(-1,2)
  const left=soundscape(g,s,{...at(0,0),x:p.x+60,y:p.y})
  assert.ok(left.marketPan<0,'the market is to the left')
})

test('quarries, mines and smelters each have their own sound', () => {
  const g=createGame('ionia','Test',true)
  g.buildings.push({type:'quarry',i:30,j:-30},{type:'ironMine',i:-30,j:30},{type:'smelter',i:30,j:30})
  const s=analyse(g)
  const quarry=soundscape(g,s,at(30.5,-29.5,80)),mine=soundscape(g,s,at(-29.5,30.5,80)),smelter=soundscape(g,s,at(30.5,30.5,80))
  assert.ok(quarry.quarry>.3&&!quarry.mine&&!quarry.smelter,'only the quarry by the quarry')
  assert.ok(mine.mine>.3&&!mine.quarry&&!mine.smelter,'only the mine by the mine')
  assert.ok(smelter.smelter>.3&&smelter.smiths>.3&&!smelter.mine,'the furnace and smiths by the smelter')
  const paused=soundscape(g,s,at(30.5,30.5,80),{speed:0})
  assert.ok(paused.smelter>0&&paused.smiths===0&&paused.quarry===0,'the furnace keeps burning while work stops')
})

test('the harbour and ships are heard as they come and go', () => {
  const g=createGame('ionia','Test',true),s=analyse(g)
  const p=view.point(1,13)
  const quay=soundscape(g,s,at(1,13))
  assert.ok(quay.quay>.3,'water lapping at the harbour')
  assert.ok(soundscape(g,s,at(-60,-60)).quay<.05,'no quay far away')
  const ship=stage=>soundscape(g,s,at(1,13),{vessels:[{trade:true,stage,x:p.x+40,y:p.y,alpha:1}]})
  const arriving=ship('Arriving'),moored=ship('Moored')
  assert.ok(arriving.sailing>.3&&!arriving.moored,'a ship under way')
  assert.ok(moored.moored>.3&&!moored.sailing,'a ship moored')
  assert.ok(moored.mooredPan>0,'the ship is to the right')
  assert.equal(moored.ship.stage,'Moored')
  const fishing=soundscape(g,s,at(1,13),{vessels:[{stage:'Fishing',x:p.x,y:p.y}]})
  assert.ok(fishing.nets>.3,'nets worked at sea')
  assert.equal(soundscape(g,s,at(1,13),{speed:0,vessels:[{stage:'Fishing',x:p.x,y:p.y}]}).nets,0,'paused fishermen are quiet')
})

test('farms and wildlife follow the land and the seasons', () => {
  const g=createGame('ionia','Test',true),s=analyse(g)
  const farm=at(8,-6,120)
  g.turn=0
  const spring=soundscape(g,s,farm)
  assert.ok(spring.livestock>.3,'livestock on the farm')
  assert.ok(spring.farmwork>.3,'ploughing in spring')
  assert.ok(spring.bees>0,'bees in the orchard in spring')
  g.turn=3
  const winter=soundscape(g,s,farm)
  assert.equal(winter.farmwork,0,'no fieldwork in winter')
  assert.equal(winter.bees,0,'no bees in winter')
  assert.ok(winter.livestock>.3,'the flock stays out in winter')
  assert.equal(soundscape(g,s,farm,{speed:0}).farmwork,0,'farmhands stop while paused')
  assert.ok(soundscape(g,s,at(-60,-60)).livestock<.05,'no livestock far from farms')
  g.turn=2
  assert.ok(soundscape(g,s,at(-2,-2)).crickets>0,'crickets in autumn')
  g.turn=0
  assert.ok(soundscape(g,s,at(-2,-2)).woods>0,'trees rustle in the woods')
  assert.equal(soundscape(g,s,at(-2,-2,40)).hawk,0,'no hawk when zoomed in close')
  assert.equal(soundscape(g,s,at(-2,-2)).region,'ionia')
})
