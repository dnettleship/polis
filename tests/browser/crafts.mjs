import assert from 'node:assert/strict'
import {createGame,analyse,apply,plan} from '../../src/game.js'
import {point} from '../../src/world.js'
import {openBrowser,url} from '../helpers/browser.mjs'

// A city one craft short of a noble villa, with a pottery workshop to set.
const game=createGame()
for(const t of ['wood','stone','coins'])game.stock[t]=1200
for(const [type,i,j] of [['athena',-4,-7],['market',-6,1],['theatre',3,-9],['warehouse',-7,-3],['physician',4,3],['park',-2,6],['kiln',4,-3]]){
  const proposal=plan(game,analyse(game),type,{i,j})
  assert.ok(!proposal.error,proposal.error)
  apply(game,proposal)
}
game.buildings.find(b=>b.type==='theatre').buildLeft=0
game.luxuries={linen:4}
game.pop=40
game.progress=16
assert.equal(analyse(game).nobles,0)
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7000)
  const inspect=()=>page.locator('#inspect').innerText()
  const select=async(i,j)=>{
    const p=point(i,j)
    await page.mouse.click(720+(p.x-514)*900/602,450+(p.y-483-7)*900/602)
  }
  await page.addInitScript(g=>localStorage.setItem('polis.cities.1',JSON.stringify({games:[g],current:0})),game)
  await page.goto(url)
  await page.click('#resume')
  await page.keyboard.press('Space')
  // The villa says which luxury it lacks.
  await select(-1.5,4.5)
  assert.match(await inspect(),/Villa/)
  assert.match(await inspect(),/Supply fine drinking cups, filled oil flasks or glazed beads/)
  assert.match(await inspect(),/Uses a quarter share of linen/)
  // Choose a craft. With no pottery in store, the batch is blocked.
  await page.keyboard.press('Escape')
  await select(5,-2)
  assert.match(await inspect(),/Pottery workshop/)
  assert.equal(await page.locator('[data-action^=craft-]').count(),4)
  assert.equal(await page.getAttribute('[data-action=craft-pottery]','aria-pressed'),'true')
  await page.click('[data-action=craft-cups]')
  assert.equal(await page.getAttribute('[data-action=craft-cups]','aria-pressed'),'true')
  assert.match(await inspect(),/4 pottery → 4 shares/)
  assert.match(await inspect(),/Needs 4 pottery/)
  await page.screenshot({path:'/private/tmp/polis-crafts.png'})
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')))
  assert.equal(saved.games[0].buildings.find(b=>b.type==='kiln').craft,'cups')
  // The buttons fit a phone screen.
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(200)
  const box=await page.locator('#inspect').boundingBox()
  for(const b of await page.locator('[data-action^=craft-]').all()){
    const r=await b.boundingBox()
    assert.ok(r.x>=box.x-1&&r.x+r.width<=box.x+box.width+1)
  }
  await page.click('[data-action=craft-pottery]')
  assert.equal(await page.locator('#inspect .bad').count(),0)
  assert.deepEqual(errors,[])
  console.log('Verified villa advice, the craft chooser, a blocked batch, saving the choice and the phone layout.')
}finally{await browser.close()}
