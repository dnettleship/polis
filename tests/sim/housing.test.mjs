import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {advanceConstruction,constructionDuration,analyse,apply,createGame,levels,plan,step} from '../../src/game.js'
import {build,nobleCity} from '../helpers/noble-city.mjs'
import {homeSprite} from '../../src/render.js'

test('every housing level has distinct designs along both street directions',()=>{
  for(const level of levels.keys()){
    const names=new Set()
    for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
      const {name}=homeSprite({i,j},level)
      names.add(name)
      assert.notEqual(name,homeSprite({i:i+2,j},level).name)
      assert.notEqual(name,homeSprite({i,j:j+2},level).name)
    }
    assert.ok(names.size>=4,levels[level])
    for(const name of names)assert.ok(existsSync(new URL('../../assets/'+name+'.webp',import.meta.url)),name)
  }
})

test('a housing preview matches the finished home after a save and reload at every level',()=>{
  const g=createGame(),plot={i:-2,j:4}
  Object.assign(g.stock,{coins:1200,wood:1200,stone:1200})
  function build(type,i,j){
    const p=plan(g,analyse(g),type,{i,j})
    assert.ok(!p.error,p.error)
    apply(g,p)
  }
  function check(level){
    const p=plan(g,analyse(g),'house',plot)
    assert.ok(!p.error,p.error)
    assert.equal(p.level,level)
    const city=structuredClone(g)
    apply(city,p)
    const saved=JSON.parse(JSON.stringify(city))
    const b=saved.buildings.at(-1),home=analyse(saved).homes.get(b)
    assert.equal(home.level,level)
    assert.deepEqual(homeSprite(b,home.level),homeSprite(p,p.level))
  }
  build('remove',-2,4)
  build('remove',4,0)
  check(0)
  build('fountain',4,0)
  check(0)
  build('athena',-4,-7)
  check(1)
  build('market',-6,1)
  check(2)
  build('theatre',3,-9)
  build('warehouse',-7,-3)
  g.luxuries={linen:4,cups:1}
  check(2)
  advanceConstruction(analyse(g),constructionDuration)
  check(3)
  build('physician',4,3)
  build('park',-2,6)
  check(4)
})

test('only a working temple unlocks housing, regardless of the god or favour',()=>{
  const g=createGame()
  const levels=()=>[...analyse(g).homes.values()].map(h=>h.level)
  assert.equal(analyse(g).capacity,g.pop)
  build(g,'apollo',10,4)
  assert.deepEqual(levels(),[0,0])
  build(g,'road',3,3,{i:10,j:3})
  g.favour.apollo=10
  assert.deepEqual(levels(),[1,1])
  build(g,'remove',8,3)
  assert.deepEqual(levels(),[0,0])
  build(g,'demeter',-4,-7)
  assert.deepEqual(levels(),[1,1])
  g.buildings.at(-1).burned=true
  assert.deepEqual(levels(),[0,0])
})

test('villas draw on the oldest luxury and noble villas on a craft and one other, including after reload',()=>{
  const g=nobleCity()
  g.luxuries.wine=4
  const s=analyse(g)
  // One noble villa and one villa. The villa takes a quarter share of linen.
  assert.deepEqual([s.nobles,s.villas,s.nobleGoods],[1,1,['cups','linen']])
  assert.deepEqual(s.luxuryUse,{linen:1.75,cups:1.5,wine:1})
  assert.equal(s.luxurySeasons('linen'),3)
  step(g)
  assert.deepEqual(g.luxuries,{linen:2.25,cups:2.5,wine:3})
  const saved=JSON.parse(JSON.stringify(g))
  build(saved,'park',0,6)
  assert.equal(analyse(saved).nobles,2)
  step(saved)
  assert.deepEqual(saved.luxuries,{linen:0.25,cups:0.5,wine:2})
  step(saved)
  assert.deepEqual(saved.luxuries,{wine:1})
  assert.equal(analyse(saved).nobles,0)
  assert.ok([...analyse(saved).homes.values()].every(h=>h.level===3))
})
