import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {analyse,apply,buildings,createGame,plan} from '../../src/game.js'
import {point} from '../../src/world.js'

// A road on every edge makes gaps under the stairs and overhangs visible.
const plots=[['poseidon',-1,9],['athena',4,4],['apollo',9,-1],['demeter',14,-6]]
const g=createGame()
Object.assign(g.stock,{wood:200,stone:250})
function build(type,i,j,x=i,y=j){
  const p=plan(g,analyse(g),type,{i,j},{i:x,j:y})
  assert.ok(!p.error,p.error)
  apply(g,p)
}
for(const [type,i,j] of plots){
  build(type,i,j)
  build('road',i-1,j-1,i+4,j-1)
  build('road',i+4,j-1,i+4,j+4)
  build('road',i+4,j+4,i-1,j+4)
  build('road',i-1,j+4,i-1,j-1)
}
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(game=>localStorage.setItem('polis.cities.1',JSON.stringify({games:[game],current:0})),g)
  await page.goto(url)
  await page.click('#resume')
  await page.keyboard.press('Space')
  await page.click('[data-action=collapse]')
  await page.mouse.move(1100,640)
  await page.mouse.wheel(0,-280)
  await page.mouse.move(0,0)
  await page.waitForTimeout(250)
  await page.screenshot({path:'/private/tmp/polis-temple-row.png'})
  for(const [type,i,j] of plots){
    await page.keyboard.press('h')
    const {x,y}=point(i+1.5,j+1.5)
    await page.mouse.move(720+(x-514)*900/602,450+(y-483-26)*900/602)
    // Zoom around the building before panning so coastal plots can be centred.
    await page.mouse.wheel(0,-900)
    await page.waitForTimeout(100)
    await page.mouse.down()
    await page.mouse.move(720,450)
    await page.mouse.up()
    await page.mouse.move(0,0)
    await page.waitForTimeout(250)
    await page.screenshot({path:'/private/tmp/polis-temple-'+type+'.png'})
    await page.mouse.click(720,450)
    assert.equal(await page.innerText('#inspect h3'),buildings[type].name)
    await page.keyboard.press('Escape')
  }
  assert.deepEqual(errors,[])
  console.log('Checked all four temples at street scale and close zoom, including selection.')
}finally{await browser.close()}
