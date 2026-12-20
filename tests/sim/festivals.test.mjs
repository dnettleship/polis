import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {analyse,apply,canHoldFestival,createGame,festival,gods,plan,step} from '../../src/game.js'
import {advanceSeason,prepareWorld} from '../../src/campaign.js'
import {residents,thoughts,walk} from '../../src/people.js'
import {festivals} from '../../src/festivals.js'
import {clipId,festivalLines,voices} from '../../src/voice-lines.js'
import {speak} from '../../src/voices.js'

function build(g,type,i,j){
  const p=plan(g,analyse(g),type,{i,j})
  assert.ok(!p.error,p.error)
  apply(g,p)
}

test('a festival requires a connected temple and the full offering',()=>{
  const g=createGame()
  function refused(id){
    const s=analyse(g),before=structuredClone(g)
    assert.equal(canHoldFestival(g,s,id),false)
    assert.equal(festival(g,s,id),false)
    assert.deepEqual(g,before)
  }
  refused('athena')
  refused('hall')
  build(g,'demeter',10,4)
  refused('demeter')
  build(g,'athena',4,3)
  g.stock.coins=299
  refused('athena')
  g.stock.coins=300
  g.stock.food=99
  refused('athena')
  g.stock.food=100
  g.favour.athena=100
  assert.ok(festival(g,analyse(g),'athena'))
  assert.equal(g.stock.coins,0)
  assert.equal(g.stock.food,0)
})

test('a year of celebration restores favour, triples only the patron’s blessing and prevents overlapping festivals',()=>{
  const g=createGame()
  build(g,'athena',4,3)
  build(g,'demeter',-7,-3)
  g.stock.food=250
  g.favour.athena=10
  const before=analyse(g)
  assert.equal(before.blessing('athena'),-1)
  assert.ok(festival(g,before,'athena'))
  assert.equal(g.favour.athena,100)
  const paid={...g.stock}
  assert.equal(festival(g,before,'athena'),false)
  assert.equal(festival(g,before,'demeter'),false)
  assert.deepEqual(g.stock,paid)
  const temple=g.buildings.find(b=>b.type==='athena')
  temple.burned=true
  assert.equal(analyse(g).blessing('athena'),0)
  delete temple.burned
  for(let left=4;left>0;left--){
    const s=analyse(g)
    assert.equal(s.festival.left,left)
    assert.equal(s.blessing('athena'),3)
    assert.equal(s.blessing('demeter'),1)
    assert.equal(s.happiness,before.happiness+10)
    assert.equal(canHoldFestival(g,s,'demeter'),false)
    step(g,s)
  }
  const after=analyse(g)
  assert.equal(after.festival,undefined)
  assert.equal(g.favour.athena,88)
  assert.equal(after.blessing('athena'),2)
  assert.equal(after.happiness,before.happiness)
  assert.ok(!residents(after).some(p=>p.festival))
  assert.ok(festival(g,after,'demeter'))
})

test('an inactive colony’s festival ends on the shared campaign calendar',()=>{
  const g=createGame()
  build(g,'athena',4,3)
  assert.ok(festival(g,analyse(g),'athena'))
  const world=prepareWorld({mode:'campaign',current:0,games:[createGame('sicily'),g]})
  for(let i=0;i<4;i++)advanceSeason(world,analyse(world.games[0]))
  assert.equal(analyse(g).festival,undefined)
})

test('each celebration brings more people to the Agora with its own remarks and recorded greetings',()=>{
  for(const id of Object.keys(gods)){
    // Quick start honours Athena. Give the other gods a shrine of their own.
    const g=createGame('ionia',undefined,true)
    if(id!=='athena'){
      g.patron=id
      g.buildings=g.buildings.filter(b=>b.type!=='athena')
      build(g,id,-4,-10)
    }
    const citizens=()=>walk(residents(analyse(g)),g.pop,1)
    const regular=citizens().map(p=>p.k)
    assert.ok(festival(g,analyse(g),id))
    const people=citizens(),guests=people.filter(p=>p.festival)
    assert.equal(guests.length,40)
    assert.equal(new Set(people.map(p=>p.k)).size,people.length)
    assert.deepEqual(people.filter(p=>!p.festival).map(p=>p.k),regular)
    const s=analyse(g)
    for(const p of guests){
      assert.equal(p.site.type,'hall')
      assert.equal(p.festival,id)
      assert.ok(festivals[id].voices.some(([call,line])=>p.call===call&&thoughts(g,s,p).opinion===line))
      assert.ok(festivalLines[id].includes(speak(p,false,false)))
    }
    assert.equal(new Set(guests.map(p=>p.call)).size,festivals[id].voices.length)
    assert.ok(existsSync('assets/festival-'+id+'.webp'))
    for(const [line] of festivalLines[id])for(const voice of Object.keys(voices))
      assert.ok(existsSync('assets/voices/'+clipId(line)+'-'+voice+'.m4a'))
    g.pop=12
    assert.equal(citizens().filter(p=>p.festival).length,12)
  }
})
