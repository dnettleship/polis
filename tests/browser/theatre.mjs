import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {analyse,apply,createGame,plan} from '../../src/game.js'
import {showTimes} from '../../src/theatre.js'
import {point} from '../../src/world.js'

// A city with a theatre, saved at a moment in the yearly play.
function city(progress){
  const g=createGame('ionia','Kallipolis',true)
  Object.assign(g.stock,{coins:2000,wood:500,stone:500})
  const p=plan(g,analyse(g),'theatre',{i:10,j:-3})
  assert.ok(!p.error,p.error)
  apply(g,p)
  g.progress=progress
  return g
}
const browser=await openBrowser()
try{
  for(const [label,progress] of [['gathering',6],['playing',showTimes.play+5]]){
    const page=await browser.newPage({viewport:{width:1440,height:900}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(game=>localStorage.setItem('polis.cities.1',JSON.stringify({games:[game],current:0})),city(progress))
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
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Checked the audience gathering and the play from all four angles.')
}finally{await browser.close()}
