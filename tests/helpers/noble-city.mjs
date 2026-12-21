import assert from 'node:assert/strict'
import {advanceConstruction,constructionDuration,analyse,apply,createGame,plan} from '../../src/game.js'

export function build(g,type,i,j,end){
  const p=plan(g,analyse(g),type,{i,j},end)
  assert.ok(!p.error,p.error)
  apply(g,p)
}

export function addStables(g){
  g.best=Math.max(g.best??0,150)
  build(g,'stables',0,-6)
  assert.equal(analyse(g).n('stables'),1)
}

export function addCavalryBuildings(g){
  addStables(g)
  g.stock.wood+=50
  build(g,'road',3,4,{i:3,j:6})
  build(g,'largeBarracks',4,6)
  advanceConstruction(analyse(g),constructionDuration)
  assert.equal(analyse(g).n('largeBarracks'),1)
}

export function nobleCity(region='ionia'){
  const g=createGame(region)
  Object.assign(g.stock,{coins:3000,wood:200,stone:250,iron:30})
  for(const [type,i,j] of [['athena',-4,-7],['market',-6,1],['theatre',3,-9],['warehouse',-7,-3],
    ['physician',4,3],['park',-2,6],['barracks',4,-3]])build(g,type,i,j)
  g.buildings.find(b=>b.type==='theatre').buildLeft=0
  g.luxuries={linen:4,cups:4}
  assert.equal(analyse(g).nobles,1)
  return g
}
