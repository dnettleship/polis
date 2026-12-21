import test from 'node:test'
import assert from 'node:assert/strict'
import {analyse,createGame,seasonNotices,step} from '../../src/game.js'
import {newWorld,seasonReport} from '../../src/campaign.js'

// A hungry Sicilian city, one season before Etna erupts at the start of a
// year, whose temple of Athena is about to lose favour.
function crisis(){
  const g=createGame('sicily','Akrai')
  while(analyse(g).until!==1||(g.turn+1)%4)g.turn++
  g.militia.next=g.turn+10
  Object.assign(g,{pop:400});g.stock.food=0;g.favour.athena=36
  const s=analyse(g),n=s.n
  return {g,s:{...s,n:t=>t==='athena'?1:n(t)}}
}

test('one season can report a disaster, a famine and a god losing favour',()=>{
  const {g,s}=crisis()
  assert.equal(s.rations,false)
  const notices=seasonNotices(g,s)
  assert.equal(notices.length,3)
  assert.match(notices[0],/Eruption|Etna|Lost/)
  assert.match(notices[1],/Food shortage/)
  assert.match(notices[2],/Athena is losing favour/)
  // Every notice reaches the chronicle as well.
  const chronicle=g.events.map(e=>e.message).join('\n')
  for(const text of notices)assert.ok(chronicle.includes(text),text)
})

test('step still returns the most important notice',()=>{
  const {g,s}=crisis()
  assert.equal(step(g,s),seasonNotices(crisis().g,crisis().s)[0])
})

test('a quiet season has no notices',()=>{
  const world=newWorld('freeplay','ionia','Miletos')
  assert.deepEqual(seasonReport(world),[])
})
