// How long the renderer takes to draw a dense fortified city at three zoom
// levels, and the ?fps frame meter. Set POLIS_SHOTS to a folder to save a
// picture of the map at each zoom, for comparing the look before and after a
// change to the renderer.
import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {expansionCity,save} from '../helpers/expansion-city.mjs'

const shots=process.env.POLIS_SHOTS
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
  page.setDefaultTimeout(15000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(data=>localStorage.setItem('polis.cities.1',data),save(expansionCity({wallPhase:5})))
  await page.goto(url+'?fps')
  await page.click('#resume')
  await page.keyboard.press('Space')
  await page.waitForTimeout(300)

  // The meter reports frames drawn and how long they take.
  await page.waitForFunction(()=>/fps · draw [\d.]+ ms/.test(document.querySelector('#fps')?.textContent))

  const results={}
  for(const [name,wheel] of [['whole city',0],['close',-900],['closest',-2400]]){
    await page.keyboard.press('h')
    await page.mouse.move(720,450)
    if(wheel)await page.mouse.wheel(0,wheel)
    await page.waitForTimeout(400)
    if(shots)await page.locator('#map').screenshot({path:`${shots}/performance-${name.replace(' ','-')}.png`})
    await page.evaluate(()=>polisBench(10))
    const r=results[name]=await page.evaluate(()=>polisBench(60))
    console.log(`${name.padEnd(10)} · median ${r.median} ms · mean ${r.mean} ms · slowest 5% ${r.p95} ms`)
  }
  // Headless Chrome paints without a graphics card, at twice the pixel density,
  // so close views that cover the screen with paintings take longest. These
  // limits catch the ground or shadows being redrawn on every frame again:
  // before they were cached the whole city took about 116 ms and close views
  // 150 to 200 ms. POLIS_THROTTLE raises the limits in step.
  const slow=Math.max(1,Number(process.env.POLIS_THROTTLE)||1)
  const limits={'whole city':50,close:160,closest:160}
  for(const [name,r] of Object.entries(results))assert.ok(r.median<limits[name]*slow,`${name} draws in under ${limits[name]*slow} ms (${r.median} ms)`)
  assert.deepEqual(errors,[])
  console.log('Renderer timing passed.')
}finally{await browser.close()}
