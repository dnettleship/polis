import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {createGame,seasonLength,step} from '../../src/game.js'
import {regions} from '../../src/world.js'

// Each regional hazard opens its screen in the season it strikes, and the
// regional outlook can reopen it.
const titles={ionia:'Sea storm',sicily:'Etna erupts',cyrene:'Summer drought',cimmeria:'Harsh winter',propontis:'Ship fever',liguria:'Mistral',iberia:'Punic blockade'}
const shots=process.env.SHOTS
const browser=await openBrowser()
try{
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
    const page=await browser.newPage({viewport})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    page.setDefaultTimeout(12000)
    await page.addInitScript(()=>{
      if(sessionStorage.fixture){
        localStorage.setItem('polis.cities.1',sessionStorage.fixture)
        delete sessionStorage.fixture
      }
    })
    await page.goto(url)
    const city=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0])
    const load=async g=>{
      await page.evaluate(city=>{sessionStorage.fixture=JSON.stringify({current:0,games:[city]})},g)
      await page.reload()
      await page.click('#resume')
    }
    for(const region in regions){
      const g=createGame(region)
      g.turn=(regions[region].firstEvent??12)-1
      g.progress=seasonLength-.3
      g.militia.next=g.turn+20
      await load(g)
      await page.locator('#modal.disaster-dialog').waitFor()
      assert.equal(await page.locator('#modal h2').innerText(),titles[region])
      const text=await page.locator('#modal').innerText()
      assert.ok(text.includes('Active')&&text.includes('2 seasons remaining'),region+' status')
      assert.match(text,/30%/)
      assert.match(text,/20 happiness/)
      assert.ok(await page.locator('.event-view img').evaluate(im=>im.naturalWidth>1000))
      const stock=(await city()).stock
      assert.ok(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth),region+' fits')
      if(shots)await page.screenshot({path:shots+'/disaster-'+region+'-'+viewport.width+'.png'})
      // The build shortcut opens the protecting building's tool.
      await page.locator('#modal [data-action^="plot-"]').click()
      assert.ok(!await page.locator('#modal').evaluate(el=>el.open))
      assert.ok(!await page.locator('#chosen').isHidden())
      await page.keyboard.press('Escape')
      // The regional outlook reopens the screen.
      await page.click('#date')
      await page.locator('#modal [data-action="hazard"]').click()
      assert.equal(await page.locator('#modal h2').innerText(),titles[region])
      assert.deepEqual((await city()).stock,stock)
      await page.locator('#modal [data-action="close"]').first().click()
    }
    const prepared=createGame('ionia')
    prepared.buildings.push({type:'beacon',i:-2,j:-5})
    prepared.turn=11
    prepared.militia.next=100
    prepared.progress=seasonLength-.3
    await load(prepared)
    await page.waitForSelector('.weather-guard')
    assert.match(await page.locator('#modal').innerText(),/Protected/)
    assert.match(await page.locator('#modal').innerText(),/10%/)
    assert.equal(await page.locator('#modal [data-action^="plot-"]').count(),0)
    await page.keyboard.press('Escape')
    await page.click('[data-resource=happiness]')
    assert.match(await page.locator('#modal').innerText(),/Sea storm · −5 happiness/)
    await page.click('#modal [data-action=hazard]')
    assert.equal(await page.locator('#modal h2').innerText(),'Sea storm')
    const g=createGame('sicily','Selinus',true)
    g.turn=79
    g.progress=seasonLength-.3
    g.militia.next=120
    g.delegation={turn:80,team:[{image:'runner',name:'Milon',event:'Footrace',chance:100}]}
    await load(g)
    await page.waitForSelector('.games-result')
    assert.equal((await city()).lastQuake.pending,true)
    await page.keyboard.press('Escape')
    await page.waitForSelector('.quake-losses')
    assert.equal(await page.locator('#modal h2').innerText(),'Earthquake')
    assert.ok(await page.locator('.event-view img').evaluate(im=>im.naturalWidth>1000))
    assert.ok(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth))
    const saved=await city()
    assert.ok(saved.buildings.filter(b=>b.quake).length>=2)
    assert.equal(saved.lastQuake.pending,undefined)
    if(shots)await page.screenshot({path:shots+'/disaster-quake-'+viewport.width+'.png'})
    await page.locator('.quake-losses button').first().click()
    assert.match(await page.locator('#inspect').innerText(),/Collapsed in the earthquake/)
    await page.reload()
    await page.click('#resume')
    await page.click('#date')
    await page.click('#modal [data-action=quake]')
    assert.deepEqual((await city()).stock,saved.stock)
    await page.click('#modal [data-action=rebuild]')
    const repaired=await city()
    assert.ok(!repaired.buildings.some(b=>b.burned||b.quake))
    assert.ok(repaired.stock.coins<saved.stock.coins)
    assert.match(await page.locator('#modal').innerText(),/rebuilt or cleared/)
    // The first winter can coincide with the raid report.
    const winter=createGame('cimmeria')
    winter.turn=9
    step(winter)
    winter.progress=seasonLength-.4
    await load(winter)
    await page.keyboard.press('3')
    await page.waitForSelector('.raid-report')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.weather-impact')
    assert.equal(await page.locator('#modal h2').innerText(),'Harsh winter')
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified seven regional disasters, earthquakes, repairs, reloads and overlapping events on desktop and phone.')
}finally{await browser.close()}
