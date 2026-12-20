import test from 'node:test'
import assert from 'node:assert/strict'
import {savedGames,savesTab} from '../../src/saves-ui.js'
import {newWorld,snapshot} from '../../src/campaign.js'
import {createGame} from '../../src/game.js'

// A freeplay game in Sicily, with archived games in other modes and regions.
function library(){
  const data={...newWorld('freeplay','sicily','Akrai'),saves:[],archives:[]}
  data.saves.push(snapshot(data,'Akrai at founding'))
  data.archives.push(newWorld('campaign'),newWorld('freeplay','cimmeria','Tanais'),newWorld('freeplay','cimmeria','Gorgippia'))
  data.saves.push({label:'Old Cyrene',game:createGame('cyrene','Barke')})
  return data
}
const sections=html=>[...html.matchAll(/data-region="(\w+)"( open)?/g)].map(m=>m[1]+(m[2]?'*':''))
const tabs=html=>[...html.matchAll(/saves-tab-(\w+)" aria-pressed="(\w+)">\w+ <small>(\d+)/g)].map(m=>m[1]+':'+m[3]+(m[2]==='true'?'*':''))

test('the menu opens on the current mode and counts every game in each tab',()=>{
  const html=savedGames(library())
  assert.deepEqual(tabs(html),['campaign:1','freeplay:4*','classic:1'])
})

test('freeplay games are grouped by region, with the current region open',()=>{
  const html=savedGames(library())
  assert.deepEqual(sections(html),['sicily*','cimmeria'])
  assert.match(html,/Cimmeria <small>2 games/)
  assert.doesNotMatch(html,/Syracuse|Barke/)
  // Within a region, autosaves come before named saves.
  assert.ok(html.indexOf('<b>Akrai</b>')<html.indexOf('Akrai at founding'))
})

test('campaigns stay in one list, and classic cities keep their region',()=>{
  const data=library()
  const campaign=savedGames(data,{tab:'campaign'})
  assert.deepEqual(sections(campaign),[])
  assert.match(campaign,/Syracuse/)
  const classic=savedGames(data,{tab:'classic'})
  assert.deepEqual(sections(classic),['cyrene*'])
  assert.match(classic,/Old Cyrene/)
})

test('a region opens to show a game being deleted, and its Keep button stays on the tab',()=>{
  const html=savedGames(library(),{confirm:'world-2'})
  assert.deepEqual(sections(html),['sicily*','cimmeria*'])
  assert.match(html,/saves-tab-freeplay"[^>]*>Keep/)
})

test('an empty tab falls back to a mode with games, and the classic tab hides when empty',()=>{
  const data=library()
  data.saves.pop()
  assert.equal(savesTab(data,'classic'),'freeplay')
  assert.deepEqual(tabs(savedGames(data)),['campaign:1','freeplay:4*'])
})
