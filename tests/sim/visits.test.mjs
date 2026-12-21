import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {advanceConstruction,constructionDuration,createGame,analyse,seasonLength,apply,plan} from '../../src/game.js'
import {point,regions,portSites,shore} from '../../src/world.js'
import {projection} from '../../src/view.js'
import {trading,initTrade,addColony,removeColony,toggleRoute,sail,tradingPartners,visitingPorts} from '../../src/trade.js'
import {scheduleVisit,visitFrame,nextVisitDue} from '../../src/visits.js'
import {speak} from '../../src/voices.js'
import {foreignLines,traderLines,voices,clipId} from '../../src/voice-lines.js'

function city(){
  const g=createGame('ionia','Port',true),data={games:[g],current:0}
  initTrade(data)
  return {g,data,call:()=>scheduleVisit(data,analyse(data.games[data.current]))}
}

test('only completed trades invite ships, without extra charges or route credit',()=>{
  const {g,data,call}=city(),order={from:g.id,to:'athens',good:'olives'}
  toggleRoute(data,order)
  sail(data)
  assert.ok(trading(data).ship(order).error)
  assert.equal(call(),undefined)
  g.stock.olives=10
  sail(data)
  const before=structuredClone(g.stock)
  const visit=call()
  assert.equal(visit.origin,'Athens')
  assert.equal(visit.manifest,'Seeking olives')
  assert.equal(tradingPartners(data),1)
  const saved=structuredClone(data)
  delete saved.games[0].voyage // A pre-visit save with a delivered route.
  initTrade(saved)
  assert.equal(scheduleVisit(saved,analyse(saved.games[0])).origin,'Athens')
  toggleRoute(data,order)
  assert.equal(call(),undefined)
  assert.deepEqual(g.stock,before)
  assert.ok(!trading(data).ship({from:'memphis',to:g.id,good:'linen'}).error)
  assert.equal(call().manifest,'Bringing linen')
  assert.equal(tradingPartners(data),0)
  g.turn=12
  assert.equal(call(),undefined)
  g.turn=14
  assert.equal(call().origin,'Memphis')
})

test('a berth stays reserved during a visit, survives reload and rotates between harbours and trade partners',()=>{
  const {g,data,call}=city()
  apply(g,plan(g,analyse(g),'harbour',{i:-1,j:12}))
  assert.equal(analyse(g).n('harbour'),1)
  advanceConstruction(analyse(g),constructionDuration)
  assert.equal(analyse(g).n('harbour'),2)
  g.progress=3.25
  trading(data).ship({from:'carthage',to:g.id,good:'glass'})
  const a=call(),view=projection(0)
  assert.equal(visitFrame(g,a,view).stage,'Arriving')
  g.progress+=7
  const docked=visitFrame(g,a,view)
  assert.ok(docked.trader.onPier)
  assert.equal(docked.trader.k,a.person.k)
  trading(data).ship({from:'memphis',to:g.id,good:'linen'})
  trading(data).ship({from:'carthage',to:g.id,good:'purple'})
  const saved=JSON.parse(JSON.stringify(data))
  initTrade(saved)
  const copy=saved.games[0]
  assert.deepEqual(visitFrame(copy,scheduleVisit(saved,analyse(copy)),view),docked)
  g.progress+=5
  assert.ok(!visitFrame(g,a,view).trader.onPier)
  g.turn=1;g.progress=12.25
  const back=visitFrame(g,a,view).trader
  assert.ok(back.back&&back.onPier)
  assert.equal(back.x,docked.trader.x)
  g.progress=14
  const outbound=visitFrame(g,a,view)
  assert.equal(outbound.stage,'Departing')
  assert.equal(outbound.trader,null)
  g.turn=2;g.progress=2.25
  assert.equal(visitFrame(g,a,view),undefined)
  assert.ok(!nextVisitDue(g))
  g.progress=3.25
  assert.ok(nextVisitDue(g))
  const b=call()
  assert.equal(b.origin,'Memphis')
  assert.notEqual(b.site,a.site)
  g.turn+=2
  assert.equal(call().manifest,'Bringing purple cloth')
  assert.equal(call().site,a.site)
})

test('one-off colony trades invite reciprocal visitors only while both ends are open',()=>{
  const {g,data,call}=city(),other=createGame('ionia','Second',true)
  addColony(data,other)
  assert.ok(!trading(data).ship({from:g.id,to:other.id,good:'wood'}).error)
  assert.equal(call().origin,'Second')
  assert.equal(call().person.tongue,'Greek')
  data.current=1
  assert.equal(call().origin,'Port')
  const site=g.buildings.find(b=>b.type==='harbour')
  site.burned=1
  assert.ok(!call())
  delete site.burned
  assert.equal(call().origin,'Port')
  const copy=structuredClone(other)
  addColony(data,copy)
  assert.deepEqual(visitingPorts({...data,current:2},analyse(copy)),[])
  removeColony(data,0)
  assert.ok(!call())
})

test('visiting traders use city-specific speech and every line has an embedded clip',()=>{
  for(const [id,good,lang] of [['memphis','linen','Egyptian'],['caere','mirror','Etruscan'],['carthage','glass','Punic'],
    ['athens','vases','Greek'],['thebes','honey','Greek'],['corinth','oil','Greek'],['sparta','cloak','Greek'],['tyre','cedar','Punic']]){
    const {g,data,call}=city()
    trading(data).ship({from:id,to:g.id,good})
    const {person,ship}=call()
    assert.equal(person.tongue,lang)
    for(const image of [person.image,ship])assert.ok(existsSync('assets/'+image+'.webp'))
    const pool=traderLines(lang,person.name)
    assert.ok(pool.length>=(foreignLines[lang]?4:3))
    assert.ok(pool.every(line=>!line[3]||line[3]===person.name))
    for(const line of pool){
      assert.equal(speak(person,false,false),line)
      for(const voice of lang==='Greek'?Object.keys(voices):['trader'])
        assert.ok(existsSync('assets/voices/'+clipId(line[0])+'-'+voice+'.m4a'))
    }
  }
})

test('the shipping lane clears the coast at every eligible berth and camera angle',()=>{
  for(const region of Object.keys(regions))for(const {i,j} of portSites(region)){
    const centre=point(i+.5,j+.5)
    for(let angle=0;angle<4;angle++){
      const view=projection(angle)
      for(let t=0;t<seasonLength*2;t+=.25){
        if(t>6&&t<28)continue
        const frame=visitFrame({turn:0,progress:t},{at:0,centre,road:[centre,centre]},view)
        if(!frame)continue
        for(const d of [-35,0,35]){
          const p=view.unproject(frame.x+d,frame.y+d*(frame.flip?-.32:.32))
          assert.ok(p.y>shore(region,p.x),region+' '+i+','+j+' at '+t+'s angle '+angle)
        }
      }
    }
  }
})
