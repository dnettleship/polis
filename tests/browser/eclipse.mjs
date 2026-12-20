import assert from 'node:assert/strict'
import {url,openBrowser} from '../helpers/browser.mjs'
import {newWorld} from '../../src/campaign.js'
import {seasonLength} from '../../src/game.js'

const browser=await openBrowser()
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:375,height:667}:{width:1280,height:800}})
    page.setDefaultTimeout(6000)
    const world=newWorld('campaign')
    Object.assign(world.games[0],{turn:7,progress:seasonLength-.1})
    await page.addInitScript(seed=>localStorage['polis.cities.1']??=JSON.stringify(seed),world)
    await page.goto(process.env.POLIS_URL||url)
    const resume=()=>page.click('#resume')
    const popup=page.locator('#modal.eclipse-dialog[open]')
    await resume()
    await popup.waitFor()
    await page.reload()
    await resume()
    await popup.waitFor()
    await popup.locator('.event-view img').evaluate(img=>img.decode())
    assert.ok(await popup.evaluate(el=>el.scrollWidth<=el.clientWidth))
    await page.keyboard.press('Escape')
    assert.ok(await popup.isVisible())
    await popup.locator(mobile?'[data-action=reassure]':'[data-action=offer-helios]').click()
    await popup.waitFor({state:'hidden'})
    await page.reload()
    await resume()
    await page.waitForTimeout(300)
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage['polis.cities.1']).games[0].eclipse),mobile?-5:5)
    assert.equal(await popup.count(),0)
    await page.close()
  }
}finally{await browser.close()}
