import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {analyse,apply,createGame,levels,plan} from '../src/game.js'
import {homeSprite} from '../src/render.js'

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
    for(const name of names)assert.ok(existsSync(new URL('../assets/'+name+'.webp',import.meta.url)),name)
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
  check(1)
  build('market',-6,1)
  check(2)
  build('theatre',-7,-3)
  build('warehouse',0,-6)
  g.luxuries={linen:4,glass:1}
  check(3)
  build('physician',4,3)
  build('park',-2,6)
  check(4)
})
