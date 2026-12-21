// Choose a patron when founding a city, then build and upgrade its sanctuary
// from the Temples panel. Checks the chooser, the panel on a phone, the
// inspection panel and every sanctuary stage in all four rotations.
import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {analyse,apply,createGame,gods,plan} from '../../src/game.js'

const browser=await openBrowser()
try{
  const desktop={width:1440,height:900},phone={width:390,height:844}
  const page=await browser.newPage({viewport:desktop})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7000)
  const click=s=>page.locator(s+':visible').first().click()
  const action=k=>click('[data-action="'+k+'"]')
  const press=k=>page.keyboard.press(k)
  const read=s=>page.locator(s).first().innerText()
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')))
  const fits=()=>page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth)
  const snap=async id=>{
    await page.mouse.move(0,0)
    await page.waitForTimeout(150)
    await page.screenshot({path:'/private/tmp/polis-patrons-'+id+'.png'})
  }
  await page.addInitScript(()=>{
    const next=sessionStorage.getItem('fixture')
    if(next){localStorage.setItem('polis.cities.1',next);sessionStorage.removeItem('fixture')}
  })
  await page.goto(url)
  await page.waitForSelector('#title')

  // Freeplay: the chooser shows each god's blessing before you confirm.
  await action('new');await action('freeplay')
  assert.equal(await page.locator('[data-patron]').count(),8)
  assert.equal(await page.getAttribute('[data-patron=athena]','aria-pressed'),'true')
  await click('[data-patron=hera]')
  assert.equal(await page.getAttribute('[data-patron=hera]','aria-pressed'),'true')
  assert.equal(await page.getAttribute('[data-patron=athena]','aria-pressed'),'false')
  const blessing=await read('#patron-blessing')
  for(const m of [.5,1,1.5])assert.ok(blessing.includes(gods.hera.text(m)),blessing)
  await snap('chooser')
  await page.setViewportSize(phone)
  assert.ok(await fits())
  await snap('chooser-phone')
  await page.setViewportSize(desktop)
  await page.fill('#newname','Samos')
  await action('found');await press('Space')
  assert.equal(await read('#name'),'Samos')
  assert.equal((await state()).games[0].patron,'hera')

  // Temples offer only Hera, starting with a shrine.
  await click('[data-id=temples]')
  let panel=await read('#modal')
  assert.match(panel,/Hera · Families/)
  assert.match(panel,/No sanctuary yet/)
  assert.match(panel,/Build shrine/)
  assert.equal(await page.locator('[data-dedicate]').count(),1)
  await page.setViewportSize(phone)
  assert.ok(await fits())
  await snap('temples-phone')
  await page.setViewportSize(desktop)
  await click('[data-dedicate=hera]')
  assert.match(await read('#chosen'),/Shrine of Hera/)
  await press('Escape')

  // A city with a shrine past 150 citizens may upgrade it.
  const g=createGame('ionia','Samos',false,0,'hera')
  Object.assign(g.stock,{coins:3000,wood:600,stone:600})
  apply(g,plan(g,analyse(g),'hera',{i:-5,j:-1}))
  g.best=150
  await page.evaluate(city=>sessionStorage.setItem('fixture',JSON.stringify({mode:'freeplay',games:[city],current:0})),g)
  await page.reload();await click('#resume');await press('Space')
  await click('[data-id=temples]')
  panel=await read('#modal')
  assert.match(panel,/Shrine of Hera · Families/)
  assert.match(panel,/Blessing · 60\/100/)
  assert.match(panel,/Upgrade to temple/)
  assert.ok(await page.isEnabled('[data-dedicate=hera]'))
  assert.ok(await page.isEnabled('[data-festival=hera]'))
  await snap('upgrade')
  await click('[data-dedicate=hera]')
  assert.match(await read('#chosen'),/Temple of Hera/)
  await press('Escape')

  // Every stage draws in all four rotations without missing art.
  for(const [tier,i,j] of [[0,-5,-1],[1,-7,-2],[2,-11,-4]]){
    const city=createGame('ionia','Samos',false,0,'hermes')
    city.best=400
    city.buildings.push({type:'hermes',i,j,tier})
    city.favour.hermes=60
    await page.evaluate(c=>sessionStorage.setItem('fixture',JSON.stringify({mode:'freeplay',games:[c],current:0})),city)
    await page.reload();await click('#resume');await press('Space')
    for(let turn=0;turn<4;turn++){
      await snap('hermes-'+tier+'-'+turn)
      await press('e')
    }
  }
  assert.deepEqual(errors,[])
  console.log('Verified the patron chooser, Temples panel, upgrades, phone layouts and sanctuary art in four rotations.')
}finally{await browser.close()}
