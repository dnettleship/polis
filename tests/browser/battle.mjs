import {url,openBrowser} from '../helpers/browser.mjs'
import {createGame,analyse,step,plan,apply,recruit} from '../../src/game.js'
import assert from 'node:assert/strict'
const browser=await openBrowser(),errors=[]
try{
 for(const win of [false,true]){
   const page=await browser.newPage({viewport:{width:1440,height:900}})
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
   page.setDefaultTimeout(14000)
   const g=createGame('ionia','Kallipolis',true)
   apply(g,plan(g,analyse(g),'barracks',{i:10,j:4}))
   for(let i=0;i<(win?5:2);i++)assert.ok(recruit(g,i%2?'peltast':'hoplite'))
   for(let i=0;i<9;i++)step(g)
   g.progress=17.75
   await page.addInitScript(g=>{
     if(!localStorage.getItem('polis.cities.1'))localStorage.setItem('polis.cities.1',JSON.stringify({current:0,games:[g]}))
   },g)
   await page.goto(url)
   await page.click('#resume')
   await page.click('[data-action="watch"]')
   const field=page.locator('#modal.battle-dialog #battlefield')
   await field.waitFor()
   await page.keyboard.press('Space')
   await page.waitForSelector('.battle-controls [data-speed="0"].active')
   // The controls update on keydown. Capture the paused canvas after its
   // final animation frame, when the status label has also been painted.
   await page.waitForSelector('.battle-controls strong:has-text("Paused")')
   await page.evaluate(()=>{
     window.cityStill=document.querySelector('#map').toDataURL()
     window.battleStill=document.querySelector('#battlefield').toDataURL()
   })
   await page.waitForTimeout(200)
   assert.ok(await field.evaluate(el=>el.toDataURL()===window.battleStill))
   await page.keyboard.press('3')
   await page.mouse.move(2,2)
   const snap=async name=>page.screenshot({path:'/private/tmp/polis-'+name+'.png'})
   await page.waitForTimeout(1410)
   assert.ok(await field.evaluate(el=>el.toDataURL()!==window.battleStill))
   assert.ok(await page.locator('#map').evaluate(el=>el.toDataURL()===window.cityStill))
   if(win)await snap('volley')
   await page.waitForSelector('.battle-controls strong:has-text("Close combat")')
   await page.keyboard.press('Space')
   const readMilitia=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0].militia)
   const afterVolley=await readMilitia()
   const losses=afterVolley.rangedLosses
   assert.ok(losses.complete&&losses.raiders>0&&losses.hoplite+losses.peltast>0)
   const counts=()=>page.locator('#militia-count,#raider-count').evaluateAll(labels=>labels.map(el=>parseInt(el.textContent)))
   const expectedCounts=[afterVolley.hoplite+afterVolley.peltast,Math.ceil(afterVolley.force/2)-losses.raiders]
   assert.deepEqual(await counts(),expectedCounts)
   await snap(win?'clash':'skirmish')
   if(win){
     await page.reload()
     await page.click('#resume')
     await page.click('#raid')
     await page.click('[data-action="watch"]')
     await field.waitFor()
     assert.deepEqual(await counts(),expectedCounts)
   }
   await page.keyboard.press('3')
   const news=page.locator('#toast')
   await page.waitForFunction(word=>document.getElementById('toast').innerText.includes(word),win?'repelled':'burned')
   await page.waitForSelector('.battle-controls [data-action=raid-report]')
   await page.waitForTimeout(920)
   await page.keyboard.press('Space')
   await snap(win?'retreat':'plunder')
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0])
   assert.equal(saved.militia.outcome.kind,win?'victory':'loss')
   assert.equal(saved.militia.outcome.gold>0,!win)
   const report=saved.militia.outcome
   assert.deepEqual(report.volley,afterVolley.volley)
   assert.ok(report.losses.raiders>0)
   assert.ok(report.losses.hoplite+report.losses.peltast>0)
   await page.click('.battle-controls [data-action=raid-report]')
   assert.match(await page.locator('.raid-volley').innerText(),new RegExp('Militia '+(losses.hoplite+losses.peltast)+' · Raiders '+losses.raiders))
   const body=await page.locator('.raid-report tbody tr').allInnerTexts()
   assert.equal(body.length,3)
   for(const [i,k] of ['hoplite','peltast','raiders'].entries()){
     const expected=[report[k],report.losses[k],report[k]-report.losses[k]]
     assert.deepEqual(body[i].match(/\d+/g).map(Number),expected)
     if(i<2)assert.equal(saved.militia[k],expected[2])
   }
   if(win)await page.setViewportSize({width:390,height:844})
   await snap(win?'casualties-phone':'casualties')
   assert.equal(saved.buildings.some(b=>b.burned),!win)
   assert.equal(saved.buildings[0].burned,undefined)
   assert.deepEqual(errors,[])
   console.log(await news.innerText())
   await page.close()
 }
}finally{await browser.close()}
