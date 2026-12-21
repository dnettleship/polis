import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advanceConstruction,constructionStage,constructionDuration,analyse,apply,createGame,plan,seasonLength,playUpkeep,playHappiness,playAudience,playsStaged,buildings,size} from '../../src/game.js'
import {advanceSeason,prepareWorld,selectCity} from '../../src/campaign.js'
import {performance,theatreMix,showPeriod,showTimes,audience} from '../../src/theatre.js'
import {residents,walk} from '../../src/people.js'
import {soundscape} from '../../src/sounds.js'
import {projection} from '../../src/view.js'

const view=projection(0)
const at=(i,j,radius=120)=>{const p=view.point(i,j);return {x:p.x,y:p.y,radius,point:view.point,unproject:view.unproject}}
function city(complete=true){
  const g=createGame('ionia','Test',true)
  Object.assign(g.stock,{coins:2000,wood:500,stone:500})
  const p=plan(g,analyse(g),'theatre',{i:10,j:-3})
  assert.ok(!p.error,p.error)
  apply(g,p)
  if(complete)g.buildings.at(-1).buildLeft=0
  return g
}
// Set the calendar to a time within the yearly show.
function when(g,t){g.turn=Math.floor(t/seasonLength);g.progress=t%seasonLength}

test('a connected theatre puts on a play once a year',()=>{
  const g=city(),s=analyse(g)
  assert.equal(showPeriod,4*seasonLength)
  when(g,2);assert.equal(performance(g,s).phase,'gathering')
  when(g,showTimes.play+3);assert.equal(performance(g,s).phase,'playing')
  when(g,showTimes.leave+1);assert.equal(performance(g,s).phase,'leaving')
  when(g,showTimes.clear+1);assert.equal(performance(g,s),null,'no play for the rest of the year')
  when(g,showPeriod+showTimes.play+3);assert.equal(performance(g,s).phase,'playing','the next year')
})

test('the seats fill as the audience arrives and empty as it leaves',()=>{
  const g=city(),s=analyse(g)
  const fill=t=>(when(g,t),performance(g,s).fill)
  assert.ok(fill(1)<fill(6),'filling')
  assert.equal(fill(showTimes.play+5),1)
  assert.ok(fill(showTimes.leave+6)<fill(showTimes.leave+1),'emptying')
  when(g,showTimes.play+5)
  assert.ok(performance(g,s).laughing,'a joke lands')
  when(g,showTimes.leave-1)
  assert.ok(performance(g,s).applause,'applause at the end')
})

test('a play needs a theatre and enough citizens',()=>{
  const g=createGame('ionia','Test',true)
  when(g,showTimes.play+3)
  assert.equal(performance(g,analyse(g)),null,'no theatre')
  const built=city()
  when(built,showTimes.play+3)
  built.pop=30
  assert.equal(performance(built,analyse(built)),null,'too few citizens')
  built.pop=600
  assert.equal(audience(built,analyse(built)),60,'at most 60 at a theatre')
})

test('theatregoers walk in before the play and home afterwards',()=>{
  const g=city(),s=analyse(g),locals=residents(s)
  const goers=locals.filter(p=>p.theatre)
  assert.equal(goers.length,10)
  const seen=t=>(when(g,t),walk(locals,g.pop,0,performance(g,s)).filter(p=>p.theatre))
  const arriving=seen(4)
  assert.ok(arriving.length>3,'walking in')
  assert.ok(arriving.every(p=>p.back&&p.activity&&p.job==='Theatregoer'))
  assert.equal(seen(showTimes.play+5).length,0,'seated during the play')
  const leaving=seen(showTimes.leave+3)
  assert.ok(leaving.length>3&&leaving.every(p=>!p.back),'walking home')
  assert.equal(seen(showTimes.clear+5).length,0,'gone home')
})

test('the play is heard near the theatre and stops when paused',()=>{
  const g=city(),s=analyse(g)
  when(g,showTimes.play+3)
  const near=soundscape(g,s,at(12.5,-0.5)),far=soundscape(g,s,at(-60,-60))
  assert.ok(near.stage>.3&&near.murmur>0,'actors and audience')
  assert.equal(far.stage,0)
  assert.equal(soundscape(g,s,at(12.5,-0.5),{speed:0}).stage,0,'paused')
  when(g,showTimes.play+5)
  assert.ok(soundscape(g,s,at(12.5,-0.5)).laughter>.3,'laughter')
  when(g,showTimes.leave+1)
  const end=soundscape(g,s,at(12.5,-0.5))
  assert.ok(end.applause>.3&&!end.stage,'applause')
  when(g,showTimes.clear+5)
  const quiet=theatreMix(performance(g,s),at(12.5,-0.5))
  assert.ok(!quiet.murmur&&!quiet.stage&&!quiet.applause,'silent between plays')
})

test('plays add a little happiness and cost drachmas each season',()=>{
  const g=city(),plays=analyse(g)
  assert.ok(plays.plays)
  assert.equal(plays.playCost,playUpkeep)
  // The same city with too few citizens for a play.
  const small=Object.assign(structuredClone(g),{pop:30}),none=analyse(small)
  assert.ok(!none.plays)
  assert.equal(none.playCost,0)
  assert.ok(plays.happiness<100,'happiness is not capped')
  assert.equal(plays.happiness-none.happiness,playHappiness)
})

test('a second theatre doubles the upkeep and needs twice the audience',()=>{
  const g=city()
  const p=plan(g,analyse(g),'theatre',{i:-11,j:-10})
  assert.ok(!p.error,p.error)
  apply(g,p)
  g.buildings.at(-1).buildLeft=0
  g.pop=84
  const both=analyse(g)
  assert.ok(both.plays,'84 citizens fill two theatres')
  assert.equal(both.playCost,2*playUpkeep)
  g.pop=70
  const neither=analyse(g)
  assert.ok(!neither.plays,'too few for two theatres')
  // Both cities fill every job, so apart from the plays only the
  // per-citizen income differs. The upkeep comes out of the treasury.
  assert.equal(both.staff,1);assert.equal(neither.staff,1)
  assert.equal(both.delta.coins-neither.delta.coins,Math.floor(84/6)-Math.floor(70/6)-2*playUpkeep)
  assert.equal(both.happiness-neither.happiness,playHappiness)
})

test('the Theatre description quotes the real play rules',()=>{
  const {info}=buildings.theatre,perTheatre=3*playAudience
  assert.ok(info.includes(perTheatre+' citizens for every theatre'))
  assert.ok(info.includes(playHappiness+' happiness'))
  assert.ok(info.includes('each theatre costs '+playUpkeep+' drachmas'))
  // The threshold is per theatre, not for the whole city.
  assert.ok(playsStaged(perTheatre,1)&&!playsStaged(perTheatre,2)&&playsStaged(2*perTheatre,2))
})

test('new theatres are 6 × 6, while saved 4 × 4 theatres keep their plots',()=>{
  const g=city(),built=g.buildings.at(-1)
  assert.deepEqual([built.n,size(built)],[6,6])
  assert.equal(analyse(g).occ.get('15,2'),built)
  // A theatre saved before the larger design has no size and stays 4 × 4.
  const old=createGame('ionia','Test',true)
  old.buildings.push({type:'theatre',i:10,j:-3})
  const saved=prepareWorld(JSON.parse(JSON.stringify({games:[old],current:0}))).games[0]
  const theatre=saved.buildings.at(-1)
  assert.equal(size(theatre),4)
  assert.ok(analyse(saved).live.has(theatre))
  assert.equal(analyse(saved).occ.get('14,1'),undefined)
  assert.ok(analyse(saved).plays)
  // The sound centres on each theatre's own footprint. A listener a tile
  // off-centre, beyond this small radius, hears nothing.
  const heard=(a,i,j)=>(when(a,showTimes.play+3),theatreMix(performance(a,analyse(a)),at(i,j,12)).stage)
  assert.ok(heard(g,12.5,-0.5)>.3)
  assert.equal(heard(g,11.5,-1.5),0)
  assert.ok(heard(saved,11.5,-1.5)>.3)
  assert.equal(heard(saved,12.5,-0.5),0)
})

test('a new theatre reserves its plot and takes two full connected seasons, including across saves',()=>{
  let g=city(false),site=g.buildings.at(-1)
  const reload=()=>{
    g=prepareWorld(JSON.parse(JSON.stringify({games:[g],current:0}))).games[0]
    site=g.buildings.at(-1)
  }
  const stock={...g.stock}
  assert.deepEqual([stock.coins,stock.wood,stock.stone],[1800,475,445])
  const baseline=structuredClone(g)
  baseline.buildings.pop()
  const before=analyse(baseline)
  const closed=()=>{
    const s=analyse(g)
    assert.equal(s.occ.get('15,2'),site)
    assert.ok(s.connected(site)&&!s.live.has(site))
    assert.equal(s.n('theatre'),0)
    assert.equal(s.jobs,before.jobs)
    assert.equal(s.happiness,before.happiness)
    assert.equal(s.playCost,0)
    assert.equal(performance(g,s),null)
    assert.ok(!residents(s).some(p=>p.theatre))
    assert.equal(soundscape(g,s,at(12.5,-.5)).stage,0)
  }
  when(g,seasonLength-.25)
  advanceConstruction(analyse(g),.25)
  when(g,seasonLength)
  reload()
  assert.equal(constructionStage(site),'Foundations')
  closed()
  advanceConstruction(analyse(g),seasonLength-.25)
  reload()
  assert.equal(constructionStage(site),'Scaffold')
  closed()
  const roads=g.buildings.filter(b=>b.type==='road')
  g.buildings=g.buildings.filter(b=>b.type!=='road')
  advanceConstruction(analyse(g),seasonLength)
  assert.equal(site.buildLeft,seasonLength)
  g.buildings.push(...roads)
  site.burned=true
  advanceConstruction(analyse(g),seasonLength)
  assert.equal(site.buildLeft,seasonLength)
  delete site.burned
  advanceConstruction(analyse(g),seasonLength)
  assert.ok(analyse(g).live.has(site))
  assert.deepEqual(g.stock,stock)
})

test('opening a second theatre leaves the current play and its audience alone',()=>{
  const g=city()
  when(g,showTimes.play+3)
  const original=g.buildings.at(-1)
  apply(g,plan(g,analyse(g),'theatre',{i:-11,j:-10}))
  const second=g.buildings.at(-1)
  advanceConstruction(analyse(g),constructionDuration)
  const s=analyse(g)
  assert.equal(s.n('theatre'),2)
  assert.deepEqual(performance(g,s).sites,[original])
  assert.equal(s.playCost,playUpkeep)
  assert.ok(!residents(s).some(p=>p.theatre&&p.site===second))
  when(g,showPeriod)
  assert.equal(performance(g,analyse(g)).sites.length,2)
  assert.equal(analyse(g).playCost,2*playUpkeep)
})

test('inactive cities pause theatre work and demolished sites stay gone',()=>{
  const g=city(false),site=g.buildings.at(-1)
  const world=prepareWorld({mode:'campaign',current:0,games:[createGame('sicily'),g]})
  advanceSeason(world)
  assert.equal(site.buildLeft,constructionDuration)
  selectCity(world,1)
  advanceSeason(world)
  assert.equal(site.buildLeft,seasonLength)
  apply(g,plan(g,analyse(g),'remove',site))
  advanceSeason(world)
  assert.ok(!analyse(g).occ.has('10,-3'))
  assert.equal(analyse(g).n('theatre'),0)
})
