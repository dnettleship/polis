import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {analyse,apply,createGame,gods,plan,sanctuaries} from '../../src/game.js'
import {festivals} from '../../src/festivals.js'
import {festivalLines} from '../../src/voice-lines.js'

const browser=await openBrowser()
try{
  for(const [id,god] of Object.entries(gods)){
    const phone=id==='demeter'||id==='apollo'
    const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(6000)
    // Quick start honours Athena. Each other god gets a shrine of its own.
    const g=createGame('ionia','Kallipolis',true)
    if(id!=='athena'){
      g.patron=id
      g.buildings=g.buildings.filter(b=>b.type!=='athena')
      apply(g,plan(g,analyse(g),id,{i:-4,j:-10}))
    }
    const gift=gods[id].text(3*sanctuaries[id==='athena'?1:0].factor)
    await page.addInitScript(city=>{
      if(!localStorage.getItem('polis.cities.1'))localStorage.setItem('polis.cities.1',JSON.stringify({games:[city],current:0}))
    },g)
    const click=selector=>page.locator(selector+':visible').first().click()
    const press=key=>page.keyboard.press(key)
    const shot=async label=>{
      await page.mouse.move(1,1)
      await page.screenshot({path:'/private/tmp/polis-'+id+'-'+label+'.png'})
    }
    const open=async()=>{await click('#resume');await press('Space')}
    const fits=()=>page.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth)
    await page.goto(url)
    await open()
    await click('[data-id=temples]')
    assert.ok(await fits())
    await shot('temples')
    await click('[data-festival='+id+']')
    assert.equal(await page.innerText('#modal h2'),'Festival of '+god.name)
    assert.ok(await page.locator('.festival-dialog .event-view img').evaluate(async (img,id)=>{
      await img.decode()
      return img.src===ART['festival-'+id]&&img.naturalWidth>1000
    },id))
    assert.ok(await fits())
    assert.match(await page.innerText('#modal'),/4 seasons left/)
    assert.ok((await page.innerText('#modal')).includes(gift))
    await shot('celebration')
    await click('[data-action=visit-festival]')
    await page.waitForSelector('#festival-call')
    await shot('square')
    await click('#festival-call')
    assert.match(await page.innerText('#inspect'),/Festival guest/)
    const text=await page.innerText('#inspect')
    assert.ok(festivalLines[id].some(line=>text.includes(line[2])))
    assert.ok(festivals[id].voices.some(([,quote])=>text.includes(quote)))
    await shot('guest')
    await click('[data-action=next-guest]')
    assert.notEqual(await page.innerText('#inspect'),text)
    await press('Escape')
    await page.reload();await open()
    await click('#tasks [data-action=festival]')
    assert.match(await page.innerText('#modal'),/Triple blessing/)
    await press('Escape')
    await click('[data-id=temples]')
    assert.equal(await page.locator('[data-festival]:enabled').count(),0)
    assert.ok(await fits())
    if(id==='athena'){
      await click('[data-action=visit-festival]')
      const first=await page.innerText('#festival-call')
      await click('#speeds [data-speed="4"]')
      await page.waitForFunction(line=>document.querySelector('#festival-call').textContent!==line,first,{timeout:12000})
      await press('Space')
      await click('#festival-call')
      assert.match(await page.innerText('#inspect'),/Festival guest/)
      await press('Space')
      await page.waitForSelector('#tasks [data-action=festival]',{state:'detached',timeout:60000})
      await press('Space')
      assert.ok(await page.isHidden('#festival-call'))
      assert.ok(await page.isHidden('#inspect'))
      await click('[data-id=temples]')
      assert.match(await page.innerText('#modal'),/Double blessing · 88\/100/)
      assert.ok(await page.isEnabled('[data-festival=athena]'))
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified every festival, artwork, crowd, dialogue, reload, expiry and mobile layouts.')
}finally{await browser.close()}
