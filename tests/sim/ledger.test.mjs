import test from 'node:test'
import assert from 'node:assert/strict'
import {analyse,createGame} from '../../src/game.js'
import {inventory} from '../../src/ledger.js'

test('each kind of stock appears once including imports that can also be made locally',()=>{
  const city=createGame('ionia',undefined,true)
  Object.assign(city.stock,{iron:9,copper:13,panes:22,coins:1121,wood:250})
  const s=analyse(city),book=inventory(city,s)
  const rows=[...book.supplies,...book.metals,...book.imports]
  assert.deepEqual(rows.map(r=>r.key).sort(),Object.keys(city.stock).sort())
  for(const row of rows){
    assert.equal(row.held,city.stock[row.key])
    assert.equal(row.change,s.storedDelta[row.key])
    assert.ok(row.name)
  }
  assert.equal(book.metals.find(r=>r.key==='copper').held,13)
  assert.equal(book.supplies.find(r=>r.key==='wood').limit,200)
  assert.equal(book.imports.find(r=>r.key==='panes').limit,100)
})

test('held but unguarded luxury goods and site deliveries remain visible without double counting',()=>{
  const city=createGame('sicily')
  city.luxuries={linen:3,mirror:2}
  const s=analyse(city)
  city.buildings.push({type:'library',phase:0,delivered:{stone:40,timber:0}})
  const before=structuredClone(city)
  const book=inventory(city,s)
  assert.equal(book.luxuries.length,2)
  assert.ok(book.luxuries.every(r=>!r.active))
  assert.equal(book.luxuries[0].seasons,3)
  assert.equal(book.supplies.find(r=>r.key==='stone').held,city.stock.stone)
  assert.deepEqual(book.dedicated,[['stone',40]])
  assert.deepEqual(city,before)
})
