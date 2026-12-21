import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openBrowser,url} from '../helpers/browser.mjs'
import {createGame,bands,date,seasonLength,step,defence,recruit} from '../../src/game.js'
import {nobleCity,addCavalryBuildings,addStables} from '../helpers/noble-city.mjs'
import {regions} from '../../src/world.js'

const browser=await openBrowser()
try{
  const desktop={width:1440,height:900},phone={width:390,height:844}
  const page=await browser.newPage({viewport:desktop})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(12000)
  await page.addInitScript(()=>{
    if(sessionStorage.fixture){
      localStorage.setItem('polis.cities.1',sessionStorage.fixture)
      delete sessionStorage.fixture
    }
  })
  const load=async g=>{
    await page.evaluate(city=>{sessionStorage.fixture=JSON.stringify({current:0,games:[city]})},g)
    await page.reload()
    await page.click('#resume')
  }
  const city=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0])
  const click=action=>page.locator('#modal .action[data-action='+action+']').click()
  const press=k=>page.keyboard.press(k)
  const heading=()=>page.locator('#modal h2').innerText()
  const fits=async name=>{
    await page.mouse.move(2,2)
    await page.waitForTimeout(85)
    assert.ok(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth),name)
    await page.screenshot({path:'/private/tmp/polis-raids-'+name+'.png'})
  }
  // The first four coasts share four-row aftermath sheets. The later three
  // have their own three-row sheets.
  const scenes={ionia:['raid',0],sicily:['raid',1],cyrene:['raid',2],cimmeria:['raid',3],
    propontis:['regional',0],liguria:['regional',1],iberia:['regional',2]}
  const painting=async (region,result)=>{
    const [set,row]=scenes[region],rows=set==='raid'?4:3
    const name=result==='victory'?set+'Victory':result==='loss'?set+'Loss':'raid-'+region
    const data=readFileSync(new URL('../../assets/'+name+'.webp',import.meta.url)).toString('base64')
    const expected='data:image/webp;base64,'+data
    assert.ok(await page.locator('.event-view img').evaluate((im,src)=>im.naturalWidth>1000&&im.src===src,expected))
    assert.ok((await page.locator('#modal').innerText()).includes(regions[region].name))
    if(result){
      assert.ok(await page.locator('.aftermath').evaluate((el,[row,rows])=>{
        const clip=el.getBoundingClientRect(),image=el.firstElementChild.getBoundingClientRect()
        const start=image.top+row*image.height/rows,end=start+image.height/rows
        return start<=clip.top&&end>=clip.bottom&&image.width>=clip.width&&getComputedStyle(el).overflow==='hidden'
      },[row,rows]),region+' '+result+' scene')
    }
  }
  await page.goto(url)
  for(const region in regions){
    const g=createGame(region)
    if(region==='sicily')Object.assign(g.stock,{pottery:70,olives:30})
    g.turn=g.militia.next-1
    g.progress=seasonLength-.3
    await load(g)
    await page.waitForSelector('#modal [data-action=watch]')
    assert.equal(await heading(),'Raid in progress')
    assert.ok((await page.locator('#modal').innerText()).includes(bands[region].name))
    await painting(region)
    await fits(region)
    if(region==='cimmeria'){
      await page.setViewportSize({width:1280,height:720})
      await fits('laptop')
      await page.setViewportSize({width:320,height:620})
      await fits('small')
    }
    await page.setViewportSize(phone)
    await fits(region+'-phone')
    if(region==='cyrene'){
      await click('tribute')
      assert.equal(await heading(),'Truce agreed')
      await painting(region)
      assert.match(await page.locator('#modal').innerText(),/225 drachmas/)
      await fits('truce')
    }else{
      await click('watch')
      await page.waitForSelector('#modal.battle-dialog #battlefield')
      await fits('battle-'+region+'-phone')
      if(region!=='ionia'){
        await click('defence')
        await press('Escape')
      }
      await press('3')
      await page.waitForSelector('.raid-report')
      const saved=await city(),r=saved.militia.outcome
      assert.equal(r.kind,'loss')
      assert.equal(await heading(),'City plundered')
      assert.equal(r.reportAt,undefined)
      assert.equal(r.burned,saved.buildings.filter(b=>b.burned).length)
      assert.equal(r.gold,r.stolen.coins)
      if(region==='sicily'){
        assert.deepEqual([r.stolen.pottery,r.stolen.olives],[13,6])
        assert.equal(await page.locator('.raid-loot span').count(),6)
        assert.ok(await page.locator('.raid-loot img').evaluateAll(icons=>icons.every(im=>im.naturalWidth>0)))
      }
      assert.equal(await page.locator('.raid-report tbody tr').count(),3)
      assert.ok((await page.locator('.raid-report').innerText()).includes(date(r)))
      await painting(region,'loss')
      await fits(region+'-loss-phone')
      await page.setViewportSize(desktop)
      await fits(region+'-loss')
      await click('repairall')
      assert.ok((await city()).buildings.every(b=>!b.burned))
      await page.locator('#modal [data-action=raid-report]').click()
      assert.equal(await heading(),'City plundered')
      assert.ok((await page.locator('#modal').innerText()).includes(r.burned+' buildings'))
      assert.equal(await page.locator('.repairs').count(),0)
    }
    await page.setViewportSize(desktop)
  }
  const g=createGame('sicily','Naxos')
  g.turn=9
  g.militia.hoplite=3
  step(g)
  g.progress=seasonLength-.5
  await load(g)
  await press('3')
  await page.waitForSelector('.raid-report')
  await painting('sicily','victory')
  assert.match(await page.locator('.raid-fortune').innerText(),/Fortune [−+]\d+%/)
  assert.equal(await heading(),'Raid repelled')
  await fits('victory')
  assert.equal(await page.locator('.raid-loot').count(),0)
  await page.reload();await page.click('#resume');await press('Space')
  assert.equal(await page.locator('#modal').isVisible(),false)
  await page.click('[data-id=defence]')
  await page.locator('#modal [data-action=raid-report]').click()
  assert.equal(await heading(),'Raid repelled')
  await click('defence')
  assert.equal(await heading(),'City defence')
  await load(nobleCity())
  await page.click('[data-id=defence]')
  assert.ok(await page.locator('[data-recruit=cavalry]').isDisabled())
  assert.match(await page.innerText('.raid-muster'),/Connect stables/)
  assert.ok(await page.locator('[data-action=largeBarracks]').isDisabled())
  const militia=nobleCity()
  addStables(militia)
  militia.stock.horses=8
  await load(militia)
  await page.click('[data-id=defence]')
  assert.ok(await page.locator('[data-recruit=cavalry]').isDisabled())
  await page.click('[data-recruit=citizenRider]')
  assert.equal((await city()).stock.horses,4)
  await page.setViewportSize(phone)
  await page.locator('[data-recruit=citizenRider]').scrollIntoViewIfNeeded()
  await fits('citizen-riders')
  await page.setViewportSize(desktop)
  await click('largeBarracks')
  assert.ok(!await page.locator('#modal').isVisible())
  const site=nobleCity()
  addCavalryBuildings(site)
  site.buildings.find(b=>b.type==='largeBarracks').buildLeft=.5
  await load(site)
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0].buildings.some(b=>b.type==='largeBarracks'&&b.buildLeft===0))
  await page.click('[data-id=defence]')
  assert.ok(await page.locator('[data-recruit=cavalry]').isEnabled())
  for(const region in regions){
    const cityWithVilla=nobleCity(region)
    addCavalryBuildings(cityWithVilla)
    for(const key of ['hoplite','hoplite','peltast'])assert.ok(recruit(cityWithVilla,key))
    const force=defence(cityWithVilla).power+13
    Object.assign(cityWithVilla.militia,{attacking:true,force,fortune:10,next:0})
    cityWithVilla.progress=seasonLength*.30
    await load(cityWithVilla)
    await press('Space')
    await page.click('#raid')
    const raise=page.locator('[data-recruit=cavalry]')
    assert.ok(await raise.isEnabled())
    await raise.click()
    const enlisted=await city()
    assert.equal(enlisted.militia.cavalry,1)
    assert.equal(enlisted.stock.coins,cityWithVilla.stock.coins-400)
    assert.equal(enlisted.stock.iron,cityWithVilla.stock.iron-10)
    assert.ok(await raise.isDisabled())
    assert.match(await page.innerText('.raid-muster'),/Close contest/)
    if(region==='ionia'){
      await fits('recruit')
      await page.setViewportSize(phone)
      await fits('recruit-phone')
      await page.setViewportSize(desktop)
    }
    await click('watch')
    await press('Space')
    await page.waitForSelector('.battle-controls strong:has-text("Paused")')
    assert.equal(await page.innerText('#militia-count'),'4')
    assert.ok(await page.locator('.battle-side .cavalry-icon img').isVisible())
    await fits('mounted-'+region)
    if(region==='cyrene'){
      await page.setViewportSize(phone)
      await fits('mounted-phone')
      await page.setViewportSize(desktop)
    }
    await press('3')
    await page.waitForSelector('.raid-report')
    await painting(region,'victory')
    assert.equal(await heading(),'Raid repelled')
    assert.match(await page.innerText('.raid-fortune'),/\+10%/)
    assert.equal(await page.locator('.raid-report tbody tr').count(),4)
    await fits('victory-'+region)
    if(region==='cyrene'){
      enlisted.militia.fortune=-10
      step(enlisted)
      await load(enlisted)
      await press('Space')
      await page.click('#raid')
      await painting(region,'loss')
      await fits('loss-cyrene')
    }
  }
  assert.deepEqual(errors,[])
  console.log('Verified regional raid art, truce, victory, plunder, repairs and saved reports on desktop and phone.')
}finally{await browser.close()}
