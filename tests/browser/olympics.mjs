import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {point} from '../../src/world.js'
import {newWorld,advanceSeason} from '../../src/campaign.js'
import {seasonLength} from '../../src/game.js'

const browser=await openBrowser()
try{
  const desktop={width:1440,height:900},mobile={width:390,height:844}
  const page=await browser.newPage({viewport:desktop})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const click=selector=>page.locator(selector).click()
  const press=key=>page.keyboard.press(key)
  const action=id=>click('#modal [data-action='+id+']')
  const text=selector=>page.locator(selector).innerText()
  const world=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')))
  const snap=async name=>{
    await page.mouse.move(2,2)
    await page.waitForTimeout(120)
    await page.screenshot({path:'/private/tmp/polis-games-'+name+'.png'})
    assert.ok(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth))
  }
  const resume=async()=>{await click('#resume');await press('Space')}
  await page.addInitScript(data=>{
    if(!localStorage.getItem('polis.cities.1'))localStorage.setItem('polis.cities.1',JSON.stringify(data))
    if(sessionStorage.seed){localStorage.setItem('polis.cities.1',sessionStorage.seed);delete sessionStorage.seed}
  },newWorld('freeplay','ionia','Miletus'))
  await page.goto(url);await resume()
  await click('[data-id=culture]');await snap('culture')
  await click('#submenu [data-action=olympics]')
  await snap('welcome')
  await action('plot-gymnasium')
  const {x,y}=point(5,3)
  await page.mouse.click(720+(x-514)*900/602,450+(y-483)*900/602)
  assert.match(await text('#inspect'),/Gymnasium/)
  await snap('gymnasium')
  assert.match(await text('#inspect'),/Foundations/)
  assert.equal(await page.locator('#inspect [data-action=olympics]').count(),0)
  await press('3')
  await page.waitForSelector('#inspect:has-text("Scaffolding")',{timeout:18000})
  await page.waitForSelector('#inspect [data-action=olympics]',{timeout:18000})
  await press('Space')
  const stock=(await world()).games[0].stock
  await click('#inspect [data-action=olympics]')
  assert.match(await text('#modal'),/Spring, 646 BC/)
  await snap('team')
  await click('[value=runner]');assert.match(await text('.entry-bill'),/40/)
  await click('[value=discus]');assert.ok(await page.isDisabled('[data-action=send-athletes]'))
  await click('[value=runner]');await click('[value=discus]')
  await page.setViewportSize(mobile);await snap('phone')
  await action('send-athletes')
  let data=await world(),city=data.games[0]
  assert.equal(city.delegation.team.length,2)
  assert.deepEqual([city.stock.coins,city.stock.food],[stock.coins-80,stock.food-20])
  await snap('sent')
  await press('Escape')
  await click('[data-id=culture]');await snap('phone-menu')
  await page.reload();await resume()
  await click('#date');await action('olympics')
  assert.match(await text('#modal'),/Training at Olympia/)
  assert.equal(await page.locator('[data-action=send-athletes]').count(),0)
  // Advance the saved entry using the campaign clock, then play the last season in the browser.
  city.militia.next=50
  while(city.turn<15)advanceSeason(data)
  city.progress=seasonLength-2
  await page.evaluate(d=>{sessionStorage.seed=JSON.stringify(d)},data)
  await page.setViewportSize(desktop)
  await page.reload();await click('#resume')
  await page.waitForSelector('.games-result')
  await snap('results')
  assert.match(await text('#modal'),/Olympic victory/)
  assert.match(await text('#modal'),/\+5 happiness/)
  assert.equal((await world()).games[0].prestige,10)
  await page.setViewportSize(mobile);await snap('phone-results')
  await action('olympics')
  assert.match(await text('#modal'),/Spring, 642 BC/)
  await action('last-games');await click('#modal .actions [data-action=close]')
  await press('Space')
  await click('[data-resource=happiness]')
  assert.match(await text('#modal'),/10 prestige/)
  await press('Escape');await click('[data-id=temples]')
  assert.match(await text('#modal'),/75\/100/)
  // An urgent defence decision must not displace a result permanently.
  city.militia.next=16
  await page.evaluate(d=>{sessionStorage.seed=JSON.stringify(d)},data)
  await page.reload();await click('#resume')
  await page.waitForSelector('#modal [data-action=watch]')
  assert.equal(await page.locator('.games-result').count(),0)
  await press('Escape')
  await page.waitForSelector('.games-result')
  assert.equal((await world()).games[0].prestige,10)
  assert.deepEqual(errors,[])
  console.log('Olympics verified on desktop and mobile, from placement through reload and victory.')
}finally{await browser.close()}
