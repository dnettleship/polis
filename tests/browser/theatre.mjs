import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {analyse,apply,createGame,plan} from '../../src/game.js'
import {showTimes} from '../../src/theatre.js'
import {point} from '../../src/world.js'

// A city with a theatre, saved at a moment in the yearly play.
function city(progress,buildLeft=0){
  const g=createGame('ionia','Kallipolis',true)
  Object.assign(g.stock,{coins:2000,wood:500,stone:500})
  const p=plan(g,analyse(g),'theatre',{i:10,j:-3})
  assert.ok(!p.error,p.error)
  apply(g,p)
  g.buildings.at(-1).buildLeft=buildLeft
  g.progress=progress
  return g
}
const browser=await openBrowser()
try{
  for(const [label,progress,left] of [['foundations',17,35],['scaffold',6,12],['gathering',6],['playing',showTimes.play+5]]){
    const page=await browser.newPage({viewport:{width:1440,height:900}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(game=>localStorage.setItem('polis.cities.1',JSON.stringify({games:[game],current:0})),city(progress,left))
    await page.goto(url)
    await page.click('#resume')
    await page.keyboard.press('Space')
    await page.click('[data-action=collapse]')
    await page.keyboard.press('h')
    const {x,y}=point(12.5,-0.5)
    await page.mouse.move(720+(x-514)*900/602,450+(y-483-26)*900/602)
    await page.mouse.wheel(0,-900)
    await page.waitForTimeout(100)
    await page.mouse.down()
    await page.mouse.move(720,450)
    await page.mouse.up()
    await page.mouse.move(0,0)
    await page.waitForTimeout(300)
    for(let turn=0;turn<4;turn++){
      await page.screenshot({path:'/private/tmp/polis-theatre-'+label+'-'+turn+'.png'})
      await page.keyboard.press('e')
      await page.waitForTimeout(250)
    }
    await page.mouse.click(720,450)
    assert.equal(await page.innerText('#inspect h3'),'Theatre')
    if(left){
      const meter=page.locator('#construction-progress')
      assert.ok(await meter.isVisible())
      assert.match(await page.innerText('#inspect'),left>18?/Foundations/:/Scaffolding/)
      assert.equal(await page.locator('#inspect .hero').evaluate(im=>im.naturalWidth>0),true)
      if(label==='scaffold'){
        await page.setViewportSize({width:390,height:844})
        await page.keyboard.press('3')
        await meter.waitFor({state:'detached',timeout:15000})
        assert.match(await page.innerText('#inspect'),/6 jobs/)
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Checked the audience gathering and the play from all four angles.')
}finally{await browser.close()}
