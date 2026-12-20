import test from 'node:test'
import assert from 'node:assert/strict'
import {readSaves} from '../../src/storage.js'
import {createGame} from '../../src/game.js'

const world=(current=0,...games)=>JSON.stringify({mode:'freeplay',current,saves:[{label:'Kept'}],archives:[],games})

test('a first visit has nothing to read and nothing to report',()=>{
  assert.deepEqual(readSaves(null),{data:null})
})

test('a sound save loads unchanged',()=>{
  const {data,problem}=readSaves(world(0,createGame('ionia')))
  assert.equal(problem,undefined)
  assert.equal(data.current,0)
})

test('an unplayable current city falls back to another city and keeps the saves',()=>{
  const {data,problem}=readSaves(world(5,{name:'Ruin',buildings:[]},createGame('sicily')))
  assert.equal(problem,'recovered')
  assert.equal(data.current,1)
  assert.equal(data.saves[0].label,'Kept')
})

test('unreadable text and worlds without a playable city are reported as broken',()=>{
  for(const raw of ['{"games":[',  '"text"','{"current":0}',world(0,{buildings:[]},null)]){
    assert.deepEqual(readSaves(raw),{data:null,problem:'broken'},raw)
  }
})
