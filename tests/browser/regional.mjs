import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {point,regions} from '../../src/world.js'
import {specialties} from '../../src/regional.js'
import {createGame,size} from '../../src/game.js'
import {approach,freePlots} from '../helpers/road-access.mjs'

// Visitors to these coasts come to a connected building, not the Agora.
const hosts={cimmeria:['market','Market'],propontis:['fishery','Fishing wharf'],liguria:['market','Market'],iberia:['harbour','Harbour']}
const guests={ionia:/Ionian poet/,cyrene:/Libyan horse breeder/,cimmeria:/Scythian trader/,propontis:/Thracian trader/,liguria:/Celtic trader/,iberia:/Tartessian merchant/}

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
  const loc=(i,j)=>{
    const {x,y}=point(i,j)
    return [720+(x-514)*900/602,450+(y-483)*900/602]
  }
  const at=(i,j)=>page.mouse.click(...loc(i,j))
  const guestPlace={}
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0])
  await page.goto(url)
  for(const [region,def] of Object.entries(specialties)){
    if(region!=='ionia')await action('settings')
    await action('new');await action('freeplay')
    await click('[data-region='+region+']')
    if(region==='cyrene'){
      const paintings=await page.locator('.region img').evaluateAll(images=>images.map(im=>[im.naturalWidth,im.naturalHeight]))
      assert.deepEqual(paintings,Array(Object.keys(regions).length).fill([884,440]))
      await snap('chooser')
      await page.setViewportSize(mobile)
      await snap('chooser-mobile')
      await page.setViewportSize(desktop)
    }
    await action('found')
    await press('Space')
    await click('#date')
    assert.ok((await read('#modal')).includes(def.name))
    if(hosts[region]){
      // Until the host stands, the outlook offers to build it instead.
      const [type,place]=hosts[region]
      assert.equal(await page.locator('.local-life [data-action=guest]').count(),0)
      await action('local-host')
      await page.waitForFunction(()=>!document.querySelector('#modal').open)
      assert.ok(!await page.isHidden('#chosen'))
      assert.match(await read('#chosen'),new RegExp(place))
      // Wharves and harbours take the beach sites and then need a road from
      // the Agora. A market takes any free plot.
      const fresh=createGame(region),{site,path}=type==='market'?approach(fresh,type,freePlots(fresh,type)):approach(fresh,type)
      const middle=Math.floor((size({type})-1)/2)+.5
      await page.mouse.move(...loc(site.i+middle,site.j+middle),{steps:4})
      await at(site.i+middle,site.j+middle)
      assert.ok(await page.isHidden('#chosen'),region+' host placed')
      if(path.length){
        await click('#toolbar [data-id=road]')
        await page.mouse.move(...loc(path[0].i,path[0].j))
        await page.mouse.down()
        for(const p of path.slice(1))await page.mouse.move(...loc(p.i,p.j),{steps:3})
        await page.mouse.up()
        await press('Escape')
        const roads=(await saved()).buildings.filter(b=>b.type==='road')
        assert.ok(path.every(p=>roads.some(b=>b.i===p.i&&b.j===p.j)),region+' road')
      }
      if(type==='harbour'){
        assert.ok((await saved()).buildings.find(b=>b.type===type).buildLeft>0)
        await press('3')
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0].buildings.some(b=>b.type==='harbour'&&b.buildLeft===0),null,{timeout:30000})
        await press('Space')
      }
      await click('#date')
      assert.ok((await read('#modal')).includes(def.name))
      guestPlace[region]=place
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
      assert.match(await read('#inspect'),guests[region])
      await snap(region+'-guest')
      await action('visit')
      assert.match(await read('#inspect'),new RegExp(guestPlace[region]??'Agora'))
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
  // The ropewalk earns 12 drachmas plus 10 for its connected harbour.
  assert.match(await read('.local-life'),/22 drachmas/)
  await action('guest')
  assert.match(await read('#inspect'),guests.iberia)
  assert.deepEqual(errors,[])
  console.log('Verified all seven local buildings, visitors, Etna views, mobile menus and reload.')
}finally{await browser.close()}
