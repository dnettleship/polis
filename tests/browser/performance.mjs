// How long the renderer takes to draw a dense fortified city at three zoom
// levels with detailed and fast graphics, the Graphics setting and the ?fps
// frame meter. Set POLIS_SHOTS to a folder to save a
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

  async function measure(quality){
    const results={}
    for(const [name,wheel] of [['whole city',0],['close',-900],['closest',-2400]]){
      await page.keyboard.press('h')
      await page.mouse.move(720,450)
      if(wheel)await page.mouse.wheel(0,wheel)
      await page.waitForTimeout(400)
      if(shots)await page.locator('#map').screenshot({path:`${shots}/performance-${quality}-${name.replace(' ','-')}.png`})
      await page.evaluate(()=>polisBench(10))
      const r=results[name]=await page.evaluate(()=>polisBench(60))
      console.log(`${quality.padEnd(8)} · ${name.padEnd(10)} · median ${r.median} ms · mean ${r.mean} ms · slowest 5% ${r.p95} ms`)
    }
    return results
  }
  const results=await measure('detailed')
  assert.equal(await page.evaluate(()=>document.querySelector('#map').width),2880,'detailed graphics use the full pixel density')
  // The close views' timings swing widely in headless Chrome, depending on
  // how it stores the canvas while this test reads pixels back, so only the
  // whole city has a tight limit. It took about 116 ms before the ground and
  // shadows were cached. POLIS_THROTTLE raises the limits in step.
  const slow=Math.max(1,Number(process.env.POLIS_THROTTLE)||1)
  const limits={'whole city':50,close:250,closest:250}
  for(const [name,r] of Object.entries(results))assert.ok(r.median<limits[name]*slow,`${name} draws in under ${limits[name]*slow} ms (${r.median} ms)`)

  // Fast graphics draw a quarter of the pixels on this screen, are remembered
  // after a reload and can be switched back.
  const action=id=>page.locator(`[data-action="${id}"]:visible`).first().click()
  await action('settings')
  await page.locator('#modal [data-action="graphics"]').filter({hasText:'Graphics · Detailed'}).click()
  await page.locator('#modal [data-action="graphics"]').filter({hasText:'Graphics · Fast'}).waitFor()
  assert.equal(await page.evaluate(()=>localStorage.getItem('polis.graphics')),'fast')
  await action('close')
  assert.equal(await page.evaluate(()=>document.querySelector('#map').width),1440)
  // Resizing the canvas resets how Chrome stores it, which would slow the
  // timing, so measure in a freshly loaded page.
  await page.reload()
  await page.click('#resume')
  await page.keyboard.press('Space')
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(()=>document.querySelector('#map').width),1440,'fast graphics are remembered')
  const fast=await measure('fast')
  for(const name of ['whole city','closest'])assert.ok(fast[name].median<results[name].median,`fast graphics draw the ${name} faster`)
  await action('settings')
  await page.locator('#modal [data-action="graphics"]').click()
  await page.locator('#modal [data-action="graphics"]').filter({hasText:'Graphics · Detailed'}).waitFor()
  await action('close')
  assert.equal(await page.evaluate(()=>document.querySelector('#map').width),2880)
  assert.deepEqual(errors,[])
  console.log('Renderer timing passed.')
}finally{await browser.close()}
