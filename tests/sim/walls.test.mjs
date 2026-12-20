// The Great City Wall: survey, stages, protection, raids and compatibility.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {analyse,step,size,defence,tribute,recruit,plan,apply} from '../../src/game.js'
import {survey,bestMargin,commitWall,wallState,buildWall,wallProtection,perimeter,wallBills,
  fortified,raidApproach,wallRoll,approaches,canSurvey,wallSides,wallPrestige} from '../../src/walls.js'
import {project} from '../../src/wonders.js'
import {expansionCity} from '../helpers/expansion-city.mjs'
import {regions} from '../../src/world.js'

const stocked=g=>{Object.assign(g.stock,{coins:90000,wood:20000,stone:20000,food:20000,iron:5000,bronze:5000});return g}
// Run seasons until the wall reaches a phase, keeping the stores full.
function buildTo(g,phase,limit=400){
  for(let k=0;k<limit&&g.wall.phase<phase;k++){
    stocked(g)
    g.militia.next=g.turn+50
    step(g,analyse(g))
  }
  return g
}

test('the wall can be surveyed and begun in every region, and the sea needs no wall',()=>{
  for(const region of Object.keys(regions)){
    const g=expansionCity({region})
    const s=analyse(g)
    assert.ok(canSurvey(g),region)
    const margin=bestMargin(g,s.occ,size)
    const route=survey(g,s.occ,size,margin)
    assert.ok(route.total>20,region+' has a wall to build')
    const before=g.buildings.length
    assert.ok(commitWall(g,s.occ,size,margin),region)
    assert.equal(g.buildings.length,before,'no building is destroyed')
    const state=wallState(g,analyse(g).occ,30)
    assert.ok(state.active.length>=2,region)
    // Every surveyed side can be reached by raiders from somewhere.
    assert.ok(approaches[region].length)
  }
  const ionia=expansionCity()
  const s=analyse(ionia)
  commitWall(ionia,s.occ,size,bestMargin(ionia,s.occ,size))
  assert.equal(ionia.wall.lengths.sw,0,'the Ionian shore needs no wall')
})

test('a small city cannot survey the wall yet',()=>{
  const g=expansionCity()
  g.pop=g.best=120
  assert.ok(!canSurvey(g))
  assert.ok(!commitWall(g,analyse(g).occ,size,3))
})

test('roads crossing the line become gates and buildings on it leave gaps',()=>{
  const g=expansionCity()
  const s=analyse(g)
  const route=survey(g,s.occ,size,bestMargin(g,s.occ,size))
  assert.ok(route.gates>=1,'at least one road leaves the city')
  const tiles=perimeter(route)
  assert.ok(tiles.length>=route.total)
  // Narrowing the wall onto the buildings blocks some tiles.
  const tight=survey(g,s.occ,size,0)
  assert.ok(tight.blocked>=route.blocked)
})

test('five stages give 0, 10, 35, 65 and 100 per cent protection',()=>{
  assert.deepEqual(wallProtection.slice(1),[0,10,35,65,100])
  const bills=wallBills(80,2)
  assert.equal(bills.length,5)
  assert.deepEqual(bills.map(b=>b.name),['Excavation and survey','Stone foundations','Defensive masonry','Parapets and fortified approaches','Completed walls and gatehouses'])
  // The costs are huge and span marble, timber, iron, bronze, food and drachmas.
  const total={}
  for(const b of bills)for(const [k,n] of Object.entries(b.cost))total[k]=(total[k]||0)+n
  for(const k of ['coins','stone','wood','iron','bronze','food'])assert.ok(total[k]>0,k)
  assert.ok(total.stone>=400)
  for(const phase of [0,1,2,3,4,5]){
    const g=expansionCity({wallPhase:phase})
    const state=wallState(g,analyse(g).occ,30)
    const expected=phase>=5?100:wallProtection[phase]
    for(const side of state.active)assert.equal(side.protection,Math.round(expected*side.coverage),phase+' '+side.id)
  }
})

test('a finished side protects more than an unfinished one, and blocked tiles weaken it',()=>{
  const g=expansionCity({wallPhase:3,progress:0})
  const id=wallState(g,analyse(g).occ,30).active[0].id
  g.wall.work[id]=g.wall.bills[3].labour
  const state=wallState(g,analyse(g).occ,30)
  const done=state.sections.find(s=>s.id===id),other=state.active.find(s=>s.id!==id)
  assert.ok(done.protection>other.protection)
  assert.equal(state.protection,Math.min(...state.active.map(s=>s.protection)))
  // A house on the line leaves a gap.
  const tile=done.list.find(t=>t.kind==='wall')
  g.buildings.push({type:'decorCypress',i:tile.i,j:tile.j})
  const gap=wallState(g,analyse(g).occ,30).sections.find(s=>s.id===id)
  assert.equal(gap.blocked,1)
  assert.ok(gap.protection<=done.protection)
})

test('the wall advances stage by stage with deliveries and labour',()=>{
  const g=stocked(expansionCity({wallPhase:0}))
  const stone=g.stock.stone
  buildTo(g,1)
  assert.equal(g.wall.phase,1)
  buildTo(g,3)
  assert.equal(g.wall.phase,3)
  assert.ok(g.stock.stone<stone+20000)
  const prestige=g.prestige||0
  buildTo(g,5)
  assert.ok(fortified(g))
  assert.equal(g.wall.completed>0,true)
  assert.equal(g.prestige-prestige>=wallPrestige,true)
})

test('without supplies or workers the wall waits and explains why',()=>{
  const g=expansionCity({wallPhase:1})
  let state=wallState(g,analyse(g).occ,0)
  assert.equal(state.reason,'No spare workers')
  g.wall.paused=true
  state=wallState(g,analyse(g).occ,30)
  assert.equal(state.reason,'Construction paused')
  g.wall.paused=false
  for(const k of Object.keys(g.stock))g.stock[k]=0
  state=wallState(g,analyse(g).occ,30)
  assert.ok(state.shortage.length)
  const work={...g.wall.work}
  buildWall(g,state)
  assert.deepEqual(g.wall.work,work,'no labour without materials')
})

test('labour goes to the chosen side first',()=>{
  const g=stocked(expansionCity({wallPhase:1}))
  g.wall.priority='se'
  const state=wallState(g,analyse(g).occ,30)
  buildWall(g,state)
  assert.ok(g.wall.work.se>0)
  assert.equal(g.wall.work.nw,0)
})

test('the last stage waits until the buildings in the way are cleared',()=>{
  const g=stocked(expansionCity({wallPhase:4,progress:1}))
  const state=wallState(g,analyse(g).occ,30)
  const tile=state.active[0].list.find(t=>t.kind==='wall')
  g.buildings.push({type:'decorCypress',i:tile.i,j:tile.j})
  for(const id of wallSides)g.wall.work[id]=999
  const blocked=wallState(g,analyse(g).occ,30)
  assert.equal(blocked.reason,'Clear the buildings in the way to finish')
  buildWall(g,blocked)
  assert.equal(g.wall.phase,4)
  g.buildings.pop()
  const clear=wallState(g,analyse(g).occ,30)
  for(const k of Object.keys(g.wall.bills[4].cost))g.wall.delivered[k]=g.wall.bills[4].cost[k]
  buildWall(g,clear)
  assert.equal(g.wall.phase,5)
})

test('the raid approach and wall roll are fixed by the raid, not by reloading',()=>{
  const g=expansionCity({wallPhase:3})
  const state=wallState(g,analyse(g).occ,30)
  const a=raidApproach(g,state),b=raidApproach(structuredClone(g),state)
  assert.equal(a,b)
  assert.ok(approaches.ionia.includes(a)||!state.active.some(s=>approaches.ionia.includes(s.id)))
  assert.equal(wallRoll(g),wallRoll(JSON.parse(JSON.stringify(g))))
})

test('a band turned back at the wall causes no casualties, theft or tribute',()=>{
  // Find a raid the wall stops.
  let repelled
  for(let wave=0;wave<40&&!repelled;wave++){
    const g=expansionCity({wallPhase:4,progress:1})
    for(const id of wallSides)g.wall.work[id]=0
    g.militia.wave=wave;g.militia.next=g.turn+1
    const stock={...g.stock}
    stocked(g)
    Object.assign(g.stock,stock)
    step(g,analyse(g))
    if(g.militia.repelled){repelled=g}
  }
  assert.ok(repelled,'the wall stops at least one band')
  const m=repelled.militia
  assert.ok(!m.attacking)
  assert.ok(!m.outcome,'there was no battle')
  assert.ok(!repelled.buildings.some(b=>b.burned))
  assert.equal(m.peace,0,'no tribute was paid')
  assert.ok(m.repelled.roll<m.repelled.protection)
  assert.match(m.last,/walls turned back/)
})

test('a band that breaks through attacks as before and the breach is recorded',()=>{
  const g=expansionCity({wallPhase:1,progress:0})
  g.militia.next=g.turn+1
  step(g,analyse(g))
  assert.ok(g.militia.attacking,'no protection at the trench stage')
  assert.ok(g.militia.breach)
})

test('a complete wall stops every raid, by land and sea, and tribute is not needed',()=>{
  const g=expansionCity({wallPhase:5})
  const d=defence(g)
  assert.ok(d.fortified)
  assert.equal(d.remaining,Infinity)
  assert.ok(!tribute(g),'no tribute to pay')
  for(let k=0;k<40;k++){g.stock.food=2000;step(g,analyse(g))}
  assert.ok(!g.militia.attacking)
  assert.ok(!g.buildings.some(b=>b.burned))
  assert.equal(g.militia.wave,0)
})

test('the wall coexists with a wonder under construction',()=>{
  const g=stocked(expansionCity())
  g.stage=5
  assert.ok(placeWonder(g,'olympion'),'the wonder was placed')
  const occ=analyse(g).occ
  assert.ok(commitWall(g,occ,size,bestMargin(g,occ,size)),'the wall was begun')
  g.wall.phase=1
  const s=analyse(g)
  assert.ok(project(g))
  assert.ok(s.wall,'the wall keeps working beside the wonder')
  const work=Object.values(g.wall.work).reduce((a,b)=>a+b,0)
  step(g,s)
  assert.ok(project(g),'the wonder is still under way')
  assert.ok(Object.values(g.wall.work).reduce((a,b)=>a+b,0)>work||g.wall.phase>1,'the wall advanced too')
})
// The nearest free plot for a wonder.
function placeWonder(g,type){
  const s=analyse(g)
  for(let i=-22;i<22;i++)for(let j=-22;j<22;j++){
    const p=plan(g,s,type,{i,j},{i,j},{autoRoad:true})
    if(!p.error){apply(g,p);return true}
  }
}

test('earthquakes and demolition leave the wall standing',()=>{
  const g=expansionCity({wallPhase:5})
  const wall=structuredClone(g.wall)
  g.turn=79
  g.stock.food=2000
  step(g,analyse(g))
  assert.deepEqual(g.wall.lengths,wall.lengths)
  assert.equal(g.wall.phase,5)
  const state=wallState(g,analyse(g).occ,0)
  const tile=state.active[0].list.find(t=>t.kind==='wall')
  const p=plan(g,analyse(g),'remove',{i:tile.i,j:tile.j})
  assert.ok(p.error,'wall sections cannot be demolished')
})

test('wall tiles occupy the map so nothing is built on them',()=>{
  const g=expansionCity({wallPhase:2})
  const s=analyse(g)
  const tile=wallState(g,s.occ,0).active[0].list.find(t=>t.kind==='wall')
  assert.ok(s.occ.get(tile.i+','+tile.j)?.wall)
  assert.ok(plan(g,s,'decorFlowers',{i:tile.i,j:tile.j}).error)
})

test('a saved wall reloads unchanged',()=>{
  const g=expansionCity({wallPhase:2,progress:.5})
  const copy=JSON.parse(JSON.stringify(g))
  const a=wallState(g,analyse(g).occ,30),b=wallState(copy,analyse(copy).occ,30)
  assert.deepEqual(a.sections.map(s=>[s.id,s.stage,s.protection]),b.sections.map(s=>[s.id,s.stage,s.protection]))
})
