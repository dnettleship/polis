import assert from 'node:assert/strict'
import {openBrowser,url,bundled} from './browser.mjs'
import {point,regions} from '../src/world.js'
import {specialties} from '../src/regional.js'

const browser=await openBrowser()
try{
  const desktop={width:1440,height:900},mobile={width:390,height:844}
  const page=await browser.newPage({viewport:desktop})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(6000)
  const click=selector=>page.locator(selector+':visible').first().click()
  const action=id=>click('[data-action="'+id+'"]')
  const press=k=>page.keyboard.press(k)
  const read=selector=>page.locator(selector).innerText()
  const snap=async name=>{
    await page.waitForTimeout(120)
    await page.screenshot({path:'/private/tmp/polis-regional-'+name+'.png'})
  }
  const at=(i,j)=>{
    const {x,y}=point(i,j)
    return page.mouse.click(720+(x-514)*900/602,450+(y-483)*900/602)
  }
  await page.goto(url)
  for(const [region,def] of Object.entries(specialties)){
    if(!bundled(region))continue
    if(region!=='ionia')await action('settings')
    await action('new');await action('freeplay')
    await click('[data-region='+region+']')
    if(region==='cyrene'){
      const paintings=await page.locator('.region img').evaluateAll(images=>images.map(im=>[im.naturalWidth,im.naturalHeight]))
      assert.deepEqual(paintings,Array(Object.keys(regions).filter(bundled).length).fill([884,440]))
      await snap('chooser')
      await page.setViewportSize(mobile)
      await snap('chooser-mobile')
      await page.setViewportSize(desktop)
    }
    await action('found')
    await press('Space')
    await click('#date')
    assert.ok((await read('#modal')).includes(def.name))
    if(region==='cimmeria'){
      await action('local-market')
      await at(-5,2)
      await click('#date')
    }
    await snap(region+'-calendar')
    if(region==='sicily'){
      await action('etna')
      await snap('etna')
      await page.setViewportSize(mobile)
      await click('#date')
      await action('etna')
      await snap('etna-mobile')
      await page.setViewportSize(desktop)
    }else{
      await action('guest')
      assert.match(await read('#inspect'),{ionia:/Ionian poet/,cyrene:/Libyan horse breeder/,cimmeria:/Scythian trader/}[region])
      await snap(region+'-guest')
      await action('visit')
      assert.match(await read('#inspect'),region==='cimmeria'?/Market/:/Agora/)
      await press('Escape')
    }
    await press('h')
    await click('[data-id='+def.category+']')
    assert.equal(await page.locator('#submenu .local-build').count(),1)
    await page.setViewportSize(mobile)
    await snap(region+'-mobile')
    const menu=await page.locator('#submenu').boundingBox()
    assert.ok(menu.x>=0&&menu.x+menu.width<=mobile.width&&menu.y>0)
    await page.setViewportSize(desktop)
    await press('h')
    await click('[data-build='+def.type+']')
    await at(5,4)
    assert.ok(await page.isHidden('#chosen'))
    await click('#date')
    assert.match(await read('.local-life'),/This season/)
    assert.match(await read('.local-life [data-action="specialty-build"]'),/Build another/)
    await action('specialty')
    assert.ok((await read('#inspect')).includes(def.name))
    await snap(region+'-site')
    await action('meet')
    assert.match(await read('#inspect'),/On the ruler/)
    await press('Escape')
  }
  await page.reload()
  await click('#resume')
  await click('#date')
  assert.match(await read('.local-life'),/16 drachmas/)
  await action('guest')
  assert.match(await read('#inspect'),/Scythian trader/)
  assert.deepEqual(errors,[])
  console.log('Verified all four local buildings, visitors, Etna views, mobile menus and reload.')
}finally{await browser.close()}
