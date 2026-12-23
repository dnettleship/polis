import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync} from 'node:fs'
import {analyse,plan,constructionStage,constructionDuration,advanceConstruction,advanceVolleys,createGame,defence,raidResult,raidFortune,fortuneLimit,recruit,seasonLength,step,tribute} from '../../src/game.js'
import {battleFrame} from '../../src/battle.js'
import {advanceSeason,prepareWorld,selectCity} from '../../src/campaign.js'
import {toggleRoute} from '../../src/trade.js'
import {cavalryModel,poseFor,spriteFor} from '../../src/battle-art.js'
import {regions} from '../../src/world.js'
import {build,nobleCity,addStables,addCavalryBuildings} from '../helpers/noble-city.mjs'

function start(region,hoplite,peltast,force){
  const city=createGame(region)
  Object.assign(city.militia,{hoplite,peltast,force,attacking:true})
  return city
}
function frame(city,fraction){
  city.progress=seasonLength*fraction
  return battleFrame(city)
}
for(const region of Object.keys(regions)){
  test(region+' has its own animated raiders and both militia roles',()=>{
    const city=start(region,4,2,16)
    const early=frame(city,.33)
    const allies=early.actors.filter(a=>a.local)
    const enemies=early.actors.filter(a=>!a.local)
    assert.equal(enemies.length,8)
    const ranged=enemies.filter(a=>a.ranged),melee=enemies.filter(a=>!a.ranged)
    assert.ok(ranged.length&&melee.length)
    assert.ok(ranged.every(a=>a.kit===(region==='cimmeria'?'bow':'dart')))
    assert.ok(melee.every(a=>a.kit===(region==='sicily'||region==='liguria'?'axe':'sabre')))
    assert.ok(new Set(enemies.map(a=>a.unit)).size===2)
    assert.equal(allies.filter(a=>a.kit==='dart').length,2)
    assert.equal(early.shots.filter(a=>a.local).length,2)
    assert.ok(allies.filter(a=>a.unit===1).every(a=>poseFor(a,early.t)===1))
    assert.equal(early.shots.filter(a=>!a.local).length,ranged.length)
    assert.deepEqual(battleFrame(JSON.parse(JSON.stringify(city))),early)
    const later=frame(city,.77)
    assert.equal(later.shots.length,0)
    assert.equal(later.actors.filter(a=>a.local&&a.kit==='sword').length,2-later.losses.peltast)
    assert.ok(later.actors.every(a=>poseFor(a,later.t)>=2))
    const line=later.actors.filter(a=>a.kit==='spear')
    assert.equal(line.length,4-later.losses.hoplite)
    assert.equal(new Set(line.map(a=>a.col)).size,1)
    assert.ok(line.every(a=>a.engaged))
  })
}

test('fourteen raider models have independent artwork and keep their costume across all four poses',()=>{
  const models=new Set(),art=new Set()
  for(const region in regions){
    const city=start(region,3,1,12)
    const rows=new Map()
    for(let tick=0;tick<100;tick++){
      const {actors,t}=frame(city,tick/100)
      for(const a of actors){
        if(a.local)continue
        const {sheet,left,top,w,h,anchor,foot}=spriteFor(a,t)
        assert.ok(anchor>=left&&anchor<left+w&&foot>=top&&foot<top+h)
        assert.ok(existsSync(new URL('../../assets/'+sheet+'.webp',import.meta.url)),sheet)
        const row=sheet+'/'+top
        if(!rows.has(a.ranged)){
          assert.ok(!models.has(row),region+' shares a sprite row')
          models.add(row)
          rows.set(a.ranged,row)
        }
        assert.equal(row,rows.get(a.ranged))
        art.add(row+'/'+left)
      }
    }
    assert.equal(rows.size,2)
  }
  assert.equal(models.size,14)
  assert.equal(art.size,56)
})

test('both volleys visibly remove casualties before contact, including across a reload',()=>{
  let city=start('sicily',2,2,18)
  const skip=structuredClone(city)
  const opening=frame(city,.32)
  const fallen=new Set()
  for(const t of [.39,.52]){
    city.progress=t*seasonLength
    assert.ok(advanceVolleys(city))
    const hit=battleFrame(city)
    assert.ok(hit.actors.some(a=>a.fall>0))
    for(const a of hit.actors)if(a.fall)fallen.add(a.k)
    city=JSON.parse(JSON.stringify(city))
    assert.equal(advanceVolleys(city),false)
    assert.deepEqual(battleFrame(city),hit)
    const survivors=frame(city,t+.04)
    assert.ok(survivors.actors.every(a=>!fallen.has(a.k)))
    assert.equal(survivors.actors.length+fallen.size,opening.actors.length)
  }
  const melee=frame(city,.75)
  assert.ok(melee.losses.raiders>0)
  assert.ok(melee.losses.hoplite+melee.losses.peltast>0)
  assert.equal(melee.actors.filter(a=>!a.local).length,9-melee.losses.raiders)
  assert.equal(melee.actors.filter(a=>a.local).length,defence(city).total)
  assert.ok(melee.actors.every(a=>!fallen.has(a.k)))
  step(city);step(skip)
  assert.deepEqual(city.militia,skip.militia)
  assert.deepEqual(city.militia.outcome.volley,melee.losses)
  assert.ok(frame(city,.03).actors.every(a=>!fallen.has(a.k)))
})

test('returning to an earlier point on the campaign clock cannot resurrect volley casualties',()=>{
  const city=start('ionia',2,2,20),other=createGame('sicily')
  city.progress=.7*seasonLength
  advanceVolleys(city)
  const before=battleFrame(city)
  other.progress=.1*seasonLength
  selectCity({mode:'campaign',current:1,games:[city,other]},0)
  assert.equal(city.progress,other.progress)
  const after=battleFrame(city)
  assert.deepEqual(after.losses,before.losses)
  assert.equal(after.actors.length,before.actors.length)
  assert.ok(after.actors.some(a=>a.engaged))
  step(city)
  assert.equal(city.militia.raidOffset,undefined)
})

test('ranged losses require opposing ranged units and persist through late tribute or recruitment',()=>{
  const city=start('ionia',4,0,28)
  city.progress=.66*seasonLength
  advanceVolleys(city)
  const live=city.militia.hoplite
  assert.ok(live<4)
  assert.equal(city.militia.rangedLosses.raiders,0)
  const paid=structuredClone(city)
  assert.ok(tribute(paid))
  assert.equal(paid.militia.hoplite,live)
  assert.equal(paid.militia.rangedLosses,undefined)
  city.militia.peltast+=12
  const contact=battleFrame(city)
  assert.equal(contact.losses.raiders,0)
  step(city)
  assert.equal(city.militia.outcome.kind,'victory')
  assert.ok(city.militia.hoplite<=live)
})

// The first season, from turn 10 on, whose first raid rolls this fortune.
const turnFor=fortune=>{
  for(let t=10;;t++)if(raidFortune('sicily',t+1,0)===fortune)return t
}
test('one roll per raid can turn a close battle either way and survives a save and both volleys',t=>{
  const random=t.mock.method(Math,'random')
  for(const [fortune,kind] of [[-10,'loss'],[10,'victory']]){
    const turn=turnFor(fortune)
    const city=createGame('sicily','Syracuse',false,turn)
    Object.assign(city.militia,{hoplite:2,next:turn+1})
    const before=random.mock.callCount()
    step(city)
    assert.equal(city.militia.fortune,fortune)
    assert.ok(defence(city).close)
    assert.equal(raidResult(city).kind,kind)
    const stronger=structuredClone(city)
    stronger.militia.hoplite=4
    assert.equal(raidResult(stronger,fortune>0?21:19).kind,kind)
    assert.equal(raidResult(city,8).kind,'victory')
    assert.equal(raidResult(city,12).kind,'loss')
    const early=frame(city,.31)
    city.progress=seasonLength*.55
    advanceVolleys(city)
    const restored=JSON.parse(JSON.stringify(city))
    assert.deepEqual(battleFrame(restored).roster,early.roster)
    step(restored)
    assert.equal(restored.militia.fortune,undefined)
    assert.equal(restored.militia.outcome.kind,kind)
    assert.equal(restored.militia.outcome.fortune,fortune)
    assert.deepEqual(restored.militia.outcome.losses,early.roster.losses)
    assert.equal(random.mock.callCount(),before)
    assert.ok(tribute(city))
    assert.equal(city.militia.fortune,undefined)
  }
})

test('only a connected Large Barracks builds over two seasons and contributes to the blockade guard',()=>{
  const g=nobleCity('iberia')
  assert.match(plan(g,analyse(g),'largeBarracks',{i:4,j:6}).error,/150 citizens/)
  g.pop=g.best=150
  g.stock.wood+=50
  build(g,'largeBarracks',4,6)
  const site=g.buildings.at(-1)
  assert.equal(site.buildLeft,2*seasonLength)
  assert.equal(analyse(g).n('theatre'),1)
  step(g)
  assert.equal(constructionStage(site),'Foundations')
  assert.equal(site.buildLeft,2*seasonLength)
  build(g,'road',3,4,{i:3,j:6})
  step(g)
  assert.equal(constructionStage(site),'Scaffold')
  assert.equal(defence(g).limit,6)
  assert.equal(analyse(g).safe,false)
  const world=prepareWorld(JSON.parse(JSON.stringify({games:[g],current:0})))
  const loaded=world.games[0]
  assert.equal(analyse(loaded).constructionSites[0].buildLeft,seasonLength)
  advanceSeason(world)
  assert.equal(analyse(loaded).safe,true)
  loaded.pop=150
  assert.equal(defence(loaded).limit,24)
  build(loaded,'remove',3,5)
  assert.equal(defence(loaded).limit,6)
})

test('citizens use either barracks while nobles require a finished Large Barracks',()=>{
  const g=nobleCity()
  addStables(g)
  g.stock.horses=12
  g.stock.wood+=50
  build(g,'road',3,4,{i:3,j:6})
  build(g,'largeBarracks',4,6)
  const before={...g.stock}
  assert.equal(recruit(g,'cavalry'),false)
  assert.deepEqual(g.stock,before)
  assert.ok(recruit(g,'citizenRider'))
  assert.equal(g.stock.horses,8)
  build(g,'remove',4,-3)
  assert.equal(recruit(g,'citizenRider'),false)
  advanceConstruction(analyse(g),2*seasonLength)
  assert.ok(recruit(g,'citizenRider'))
  assert.equal(recruit(g,'citizenRider'),false)
  assert.ok(recruit(g,'cavalry'))
  assert.equal(g.stock.horses,4)
  build(g,'remove',4,6)
  assert.equal(g.militia.cavalry,3)
  const legacy=prepareWorld({games:[g],current:0})
  assert.equal(legacy.mode,'classic')
  assert.equal(g.militia.cavalry,3)
})

test('noble riders need connected stables to enlist but keep serving without them',()=>{
  const g=nobleCity()
  const stock={...g.stock}
  assert.equal(recruit(g,'cavalry'),false)
  assert.deepEqual(g.stock,stock)
  addCavalryBuildings(g)
  const stable=g.buildings.find(b=>b.type==='stables')
  stable.j=-12
  assert.equal(recruit(g,'cavalry'),false)
  stable.j=-6
  assert.ok(recruit(g,'cavalry'))
  build(g,'remove',0,-6)
  assert.equal(g.militia.cavalry,1)
})

test('noble cavalry requires a noble sponsor, an open militia place and the full cost',()=>{
  const g=nobleCity()
  addCavalryBuildings(g)
  const initial={...g.stock}
  for(const [key,n] of [['coins',399],['iron',9]]){
    g.stock[key]=n
    const before={...g.stock}
    assert.equal(recruit(g,'cavalry'),false)
    assert.deepEqual(g.stock,before)
    g.stock[key]=initial[key]
  }
  for(const type of ['largeBarracks','park']){
    const blocked=structuredClone(g)
    const b=blocked.buildings.find(b=>b.type===type)
    build(blocked,'remove',b.i,b.j)
    assert.equal(recruit(blocked,'cavalry'),false)
  }
  const full=structuredClone(g)
  full.militia.hoplite=defence(full).limit
  assert.equal(recruit(full,'cavalry'),false)
  assert.ok(recruit(g,'cavalry'))
  assert.equal(recruit(g,'cavalry'),false)
  assert.deepEqual(g.stock,{...initial,coins:initial.coins-400,iron:initial.iron-10})
  const d=defence(g)
  assert.deepEqual([d.cavalryLimit,d.total,d.power],[3,1,13])
})

test('a downgraded household releases its own rider even when a different villa has a vacancy',()=>{
  const g=nobleCity()
  addCavalryBuildings(g)
  assert.ok(recruit(g,'cavalry'))
  build(g,'park',0,6)
  const {games:[loaded]}=prepareWorld(JSON.parse(JSON.stringify({games:[g],current:0})))
  assert.deepEqual(loaded.militia.sponsors,['-2,4'])
  assert.equal(defence(loaded).cavalryLimit,4)
  build(loaded,'remove',-2,6)
  assert.equal(defence(loaded).cavalryLimit,3)
  assert.equal(loaded.militia.cavalry,0)
  assert.match(loaded.events[0].message,/stood down/)
  assert.ok(recruit(loaded,'cavalry'))
  assert.deepEqual(loaded.militia.sponsors,['0,4'])
  build(loaded,'remove',0,4)
  assert.equal(loaded.militia.cavalry,0)
  const old=createGame()
  delete old.militia.cavalry
  prepareWorld({games:[old]})
  assert.equal(old.militia.cavalry,0)
})

test('a same-season shipment keeps a villa noble, a failed renewal permanently removes the rider',()=>{
  const g=nobleCity()
  addCavalryBuildings(g)
  build(g,'road',-3,3,{i:-3,j:11})
  build(g,'harbour',-3,12)
  advanceConstruction(analyse(g),constructionDuration)
  const world=prepareWorld({games:[g],current:0})
  const order={from:'corinth',to:g.id,good:'cups'}
  toggleRoute(world,order)
  assert.ok(recruit(g,'cavalry'))
  g.luxuries.cups=1
  advanceSeason(world)
  assert.equal(g.luxuries.cups,4)
  assert.equal(g.militia.cavalry,1)
  toggleRoute(world,order)
  g.luxuries.cups=1
  advanceSeason(world)
  assert.equal(g.militia.cavalry,0)
  assert.equal(defence(g).power,0)
  g.luxuries.cups=4
  step(g)
  assert.equal(g.militia.cavalry,0)
})

test('a mounted force uses six poses and accounts for cavalry casualties once across both phases',()=>{
  const g=nobleCity()
  addCavalryBuildings(g)
  assert.ok(recruit(g,'cavalry'))
  Object.assign(g.militia,{attacking:true,force:10})
  const poses=new Set()
  for(let tick=0;tick<100;tick++){
    const {actors,t}=frame(g,tick/100)
    const rider=actors.find(a=>a.local)
    assert.equal(rider.unit,cavalryModel)
    assert.equal(spriteFor(rider,t).sheet,'nobleCavalry')
    poses.add(poseFor(rider,t))
  }
  assert.equal(poses.size,6)
  build(g,'park',0,6)
  assert.ok(recruit(g,'cavalry'))
  g.militia.force=80
  const skip=structuredClone(g)
  g.progress=seasonLength*.54
  assert.ok(advanceVolleys(g))
  assert.equal(g.militia.rangedLosses.cavalry,1)
  assert.equal(g.militia.cavalry,1)
  assert.equal(g.militia.sponsors.length,1)
  assert.equal(frame(g,.83).actors.filter(a=>a.local).length,1)
  step(g);step(skip)
  assert.deepEqual(g.militia,skip.militia)
  const result=g.militia.outcome
  assert.equal(result.losses.cavalry,1)
  assert.equal(result.cavalry,2)
})

test('a rider who survives a raid but loses his villa stands down separately from battle casualties',()=>{
  const g=nobleCity()
  addCavalryBuildings(g)
  assert.ok(recruit(g,'cavalry'))
  Object.assign(g.militia,{attacking:true,force:10})
  g.luxuries.linen=1
  step(g)
  const report=g.militia.outcome
  assert.equal(report.kind,'victory')
  assert.equal(report.losses.cavalry,0)
  assert.match(report.dismissal,/stood down/)
  assert.equal(g.militia.cavalry,0)
})

test('large formations keep a mounted figure alongside both kinds of infantry',()=>{
  for(const [h,p,c] of [[1,1,40],[18,15,1],[7,9,2]]){
    const city=start('sicily',h,p,42)
    city.militia.cavalry=c
    const {actors,allies}=frame(city,.31)
    const locals=actors.filter(a=>a.local)
    assert.equal(allies,h+p+c)
    assert.equal(locals.length,18)
    assert.deepEqual(new Set(locals.map(a=>a.unit)),new Set([0,1,cavalryModel]))
    assert.equal(new Set(locals.map(a=>a.col+','+a.row)).size,18)
    assert.ok(locals.every(a=>a.x>0&&a.y<160))
  }
})

test('a close victory costs militia, keeps the city intact and records both original forces',()=>{
  const city=start('sicily',2,2,18)
  assert.equal(defence(city).power,18)
  const copy=structuredClone(city)
  step(city);step(copy)
  assert.deepEqual(copy.militia,city.militia)
  const {outcome:r}=city.militia
  assert.equal(r.kind,'victory')
  assert.deepEqual([r.hoplite,r.peltast,r.raiders],[2,2,9])
  assert.ok(r.losses.hoplite+r.losses.peltast>0&&r.losses.raiders>0)
  assert.equal(city.buildings.filter(b=>b.burned).length,0)
  assert.match(city.events[0].message,/Casualties/)
  assert.ok(frame(city,.09).actors.some(a=>a.fall>0))
  const survivors=frame(city,.28).actors
  for(const [key,unit] of [['hoplite',0],['peltast',1]]){
    assert.equal(city.militia[key],r[key]-r.losses[key])
    assert.equal(survivors.filter(a=>a.unit===unit).length,city.militia[key])
  }
  assert.equal(survivors.filter(a=>!a.local).length,r.raiders-r.losses.raiders)
  const left=defence(city).total
  step(city)
  assert.equal(defence(city).total,left)
})

test('pre-update raids play through even without loss counts in the old outcome',()=>{
  const city=createGame('ionia')
  city.militia.outcome={kind:'victory',turn:0,progress:0,force:16,hoplite:3,peltast:2,gold:0}
  const saved=structuredClone(city.militia)
  const figures=frame(city,.25).actors
  assert.equal(figures.length,13)
  assert.ok(figures.every(a=>!a.fallen))
  assert.deepEqual(city.militia,saved)
})

test('only surviving raiders plunder, and a tribute or an empty defence cannot cause casualties',()=>{
  const city=start('cyrene',1,1,16)
  step(city)
  const r=city.militia.outcome
  assert.equal(r.kind,'loss')
  assert.ok(r.losses.raiders>0&&r.losses.raiders<r.raiders)
  const survivors=frame(city,.4).actors.filter(a=>!a.local)
  assert.equal(survivors.length,r.raiders-r.losses.raiders)
  assert.ok(survivors.every(a=>!a.fallen))
  const undefended=start('ionia',0,0,19)
  step(undefended)
  assert.deepEqual(undefended.militia.outcome.losses,{hoplite:0,peltast:0,cavalry:0,raiders:0})
  const truce=start('ionia',2,1,25)
  assert.ok(tribute(truce))
  assert.equal(truce.militia.outcome.kind,'tribute')
  assert.equal(frame(truce,.15).actors.some(a=>a.fallen),false)
  step(truce)
  assert.equal(defence(truce).total,3)
})

test('mixed, single-unit and large forces never lose more people than present',()=>{
  for(const [h,p] of [[1,0],[0,1],[0,4],[5,1],[1,30],[20,25]])for(const force of [1,7,32,200]){
    const city=start('cimmeria',h,p,force)
    city.militia.wave=7
    step(city)
    const r=city.militia.outcome
    for(const key of Object.keys(r.losses))assert.ok(r.losses[key]>=0&&r.losses[key]<=r[key])
    if(r.kind==='victory')assert.ok(defence(city).total>0)
    else assert.ok(r.raiders>r.losses.raiders)
    assert.ok(frame(city,.23).actors.every(a=>Number.isFinite(a.x)&&Number.isFinite(a.y)))
  }
})

test('raid fortune is seeded by the raid, so reloading cannot change it',()=>{
  const city=createGame('ionia','Miletos',false,30)
  Object.assign(city.militia,{hoplite:3,next:31})
  const copy=structuredClone(city)
  step(city);step(copy)
  assert.ok(city.militia.attacking)
  assert.equal(city.militia.fortune,copy.militia.fortune)
  // Over many raids the swing covers the full range, both ways, with no zero.
  const rolls=new Set()
  for(let wave=0;wave<400;wave++)rolls.add(raidFortune('ionia',30+wave*12,wave))
  assert.equal(rolls.size,2*fortuneLimit)
  assert.ok(!rolls.has(0)&&Math.min(...rolls)===-fortuneLimit&&Math.max(...rolls)===fortuneLimit)
  // Neighbouring colonies raided in the same season roll separately.
  const colonies=Object.keys(regions).map(r=>raidFortune(r,60,2))
  assert.ok(new Set(colonies).size>1)
})
