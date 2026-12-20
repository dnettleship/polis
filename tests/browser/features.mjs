import {url,openBrowser,openSaved} from '../helpers/browser.mjs'
import {point,regions} from '../../src/world.js'
import {createGame,analyse} from '../../src/game.js'
import {residents,walk} from '../../src/people.js'
import assert from 'node:assert/strict'
const browser=await openBrowser()
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  const click=s=>page.locator(s+':visible').first().click()
  const action=k=>click('[data-action="'+k+'"]')
  const read=s=>page.locator(s+':visible').first().innerText()
  const press=k=>page.keyboard.press(k)
  const snap=async n=>{await page.waitForTimeout(250);await page.screenshot({path:'/private/tmp/polis-'+n+'.png'})}
  const at=(i,j)=>{
    const {x,y}=point(i,j)
    return page.mouse.click(720+(x-514)*900/602,450+(y-483)*900/602)
  }
  // Begin with a pre-mode save to check city-level snapshots and deletion.
  await page.addInitScript(game=>{
    if(!localStorage.getItem('polis.cities.1'))localStorage.setItem('polis.cities.1',JSON.stringify({games:[game],current:0}))
  },createGame('ionia','Kallipolis',true))
  await page.goto(url)
  await page.waitForSelector('#title')
  assert.match(await page.locator('link[rel=icon]').getAttribute('href'),/^data:image\/png/)
  await action('save');await page.fill('#slotname','Trial save');await action('snapshot')
  assert.match(await read('#modal'),/Trial save/)
  await press('Escape');await action('load');await openSaved(page,'restore-0')
  await action('settings');await action('save');await page.fill('#slotname','Doomed save');await action('snapshot')
  await openSaved(page,'delete-save-0');await page.locator('#modal button:has-text("Keep")').click()
  assert.match(await read('#modal'),/Doomed save/)
  await openSaved(page,'delete-save-0');await openSaved(page,'confirm-delete-save-0')
  assert.doesNotMatch(await read('#modal'),/Doomed save/)
  assert.match(await read('#modal'),/Trial save/)
  await openSaved(page,'delete-city-0');await openSaved(page,'confirm-delete-city-0')
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games.length),1)
  await press('Escape')
  await press('Space')
  // Coverage overlay cycles water → markets → physicians → off.
  for(const label of ['Water','Markets','Physicians']){
    await press('o');assert.match(await read('#toast'),new RegExp(label+' coverage · \\d+ of \\d+ homes served'))
    assert.match(await page.getAttribute('[data-action=overlay]','class'),/\bon\b/)
  }
  await press('o');assert.match(await read('#toast'),/overlay off/)
  assert.doesNotMatch(await page.getAttribute('[data-action=overlay]','class'),/\bon\b/)
  await click('[data-id=defence]')
  assert.ok(await page.isDisabled('[data-recruit=hoplite]'))
  await action('barracks');await at(11,5)
  assert.equal(await read('[data-resource=coins]'),'1,150')
  await click('[data-id=defence]');await click('[data-recruit=hoplite]');await click('[data-recruit=peltast]')
  await snap('defence')
  await action('tribute')
  assert.match(await read('#modal'),/225 drachmas/)
  await press('Escape')
  // Kallipolis honours Athena. Her temple can grow once the city reaches 400.
  await click('[data-id=temples]')
  assert.match(await read('#modal'),/Temple of Athena · Building/)
  assert.match(await read('#modal'),/Reach 400 citizens to unlock/)
  assert.ok(await page.isDisabled('[data-dedicate=athena]'))
  await click('[data-festival=athena]');await snap('temples')
  assert.match(await read('#modal'),/100\/100/)
  await press('Escape')
  await click('[data-id=food]');await click('[data-build=fishery]');await at(-1.5,12.5)
  assert.ok(await page.locator('#chosen').isHidden())
  // Click the wharf's pier, clear of the neighbouring harbour roof.
  await at(-2,15)
  assert.equal(await read('#inspect h3'),'Fishing wharf')
  assert.match(await read('#inspect .meet'),/Fisherman/)
  await press('Escape')
  await click('[data-id=services]');await click('[data-build=physician]');await at(11,-1)
  await action('settings');await action('menu');await action('new');await action('freeplay')
  // Random name picker: a typed name survives a region switch, picks come from the region and never repeat back to back.
  await page.fill('#newname','My Polis');await click('[data-region=sicily]')
  assert.equal(await page.inputValue('#newname'),'My Polis')
  let last='My Polis'
  for(let i=0;i<12;i++){
    await action('randomname')
    const name=await page.inputValue('#newname')
    assert.ok(regions.sicily.names.includes(name),name+' is not a Sicilian settlement')
    assert.notEqual(name,last);last=name
  }
  // A picked name is swapped for the new region's default when the region changes.
  await click('[data-region=cimmeria]')
  assert.equal(await page.inputValue('#newname'),regions.cimmeria.city)
  await action('found');await press('Space')
  await snap('cimmeria')
  await click('[data-id=industry]');await click('[data-build=quarry]')
  await page.mouse.move(720,235);await snap('hill')
  // Auto road connects the hillside quarry: 25 tiles at 2 drachmas.
  await page.mouse.click(720,235)
  assert.equal(await read('[data-resource=coins]'),'910')
  await press('h')
  await click('[data-id=industry]');await click('[data-build=yard]');await at(4,5)
  await click('[data-resource=wood]')
  assert.match(await read('#modal'),/\/ 400/)
  await press('Escape')
  const fixture=createGame('ionia','Kallipolis',true)
  await page.addInitScript(()=>{const v=sessionStorage.getItem('polis.cities.1');if(v)localStorage.setItem('polis.cities.1',v)})
  fixture.turn=9;fixture.progress=17.71
  await page.evaluate(g=>sessionStorage.setItem('polis.cities.1',JSON.stringify({games:[g],current:0})),fixture)
  await page.reload();await click('#resume')
  await page.waitForSelector('dialog[open]')
  assert.match(await read('#modal'),/Raid in progress/)
  await press('Escape');await press('3')
  await page.waitForFunction(()=>document.getElementById('toast').innerText.includes('burned'),null,{timeout:10000})
  await press('Space');await snap('loss')
  await click('[data-id=defence]');await action('repairall');await press('Escape');fixture.turn=0;fixture.progress=0
  await press('h')

  await page.evaluate(g=>sessionStorage.setItem('polis.cities.1',JSON.stringify({games:[g],current:0})),fixture)
  await page.reload();await click('#resume');await press('Space')
  const dockworker=walk(residents(analyse(fixture)),fixture.pop,.1).find(o=>o.job==='Dockworker')
  const scale=900/602
  await page.mouse.click(720+(dockworker.x-514)*scale,450+(dockworker.y-8-483)*scale)
  assert.match(await read('#inspect'),/Dockworker/)
  await action('locate');await snap('citizen')
  assert.match(await read('#inspect'),/On the ruler/)
  await action('visit')
  assert.equal(await read('#inspect h3'),'Harbour')
  assert.equal(await read('#inspect [data-action=routes]'),'Trade routes')
  assert.equal(await page.locator('#inspect .meet').count(),1)
  await page.locator('#inspect .meet').filter({hasText:'Dockworker'}).click()
  assert.match(await read('#inspect'),/Dockworker/)
  await press('Escape');await press('h')
  await click('[data-id=industry]');await click('[data-build=kiln]');await at(11,5)
  await at(11,5)
  assert.match(await read('#inspect'),/Pottery workshop/)
  await action('meet')
  assert.match(await read('#inspect'),/Potter/)
  await snap('potter')
  await action('visit')
  await snap('kiln')
  await press('Escape');await press('h')
  await at(0,0);assert.match(await read('#inspect'),/Treasury/)
  assert.deepEqual(errors,[])
  console.log('Verified menu, named save, barracks, recruitment, tribute, festivals, wharf, physician, Cimmeria, hillside quarry, storage, raid, rebuilding, fisherman, pottery, treasury.')
}finally{await browser.close()}
