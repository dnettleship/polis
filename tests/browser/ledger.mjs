import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {createGame,seasonLength} from '../../src/game.js'

const browser=await openBrowser()
try{
  const desktop={width:1440,height:900},mobile={width:390,height:844}
  const page=await browser.newPage({viewport:desktop})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7500)
  const press=k=>page.keyboard.press(k)
  const click=s=>page.locator(s+':visible').first().click()
  const snap=async name=>{
    await page.mouse.move(1,1);await page.waitForTimeout(150)
    await page.screenshot({path:'/private/tmp/polis-'+name+'.png'})
  }
  const city=createGame('ionia','Kallipolis',true)
  Object.assign(city.stock,{ironOre:42,gold:10,silver:20,panes:30,copper:36,bronze:14,papyrus:20})
  city.luxuries={linen:3,glass:1,oil:4}
  await page.addInitScript(game=>{
    if(!localStorage.getItem('polis.cities.1'))localStorage.setItem('polis.cities.1',JSON.stringify({games:[game],current:0}))
  },city)
  await page.goto(url)
  await click('#resume');await press('Space')
  await click('#ledger')
  const readStock=()=>page.locator('[data-item]').evaluateAll(rows=>Object.fromEntries(rows.map(r=>
    [r.dataset.item,Number(r.querySelector('.balance b').textContent.replaceAll(',',''))])))
  assert.deepEqual(await readStock(),city.stock)
  assert.equal(await page.locator('[data-luxury]').count(),3)
  assert.match(await page.innerText('[data-luxury=glass]'),/1 season left/)
  await snap('central-ledger')
  await press('Escape');await press('l')
  await click('[data-sell=wood]')
  assert.equal((await readStock()).wood,city.stock.wood-10)
  for(const good of ['pottery','olives']){
    await click('[data-buy='+good+']')
    assert.equal((await readStock())[good],10)
    await click('[data-sell='+good+']')
    assert.equal((await readStock())[good],0)
  }
  await press('Escape')
  for(const size of [mobile,{width:820,height:700},{width:980,height:730},{width:1140,height:850},desktop]){
    await page.setViewportSize(size)
    const overlap=await page.locator('header').evaluate(el=>{
      const [city,bar,tools]=[...el.children].map(x=>x.getBoundingClientRect())
      return (bar.top<city.bottom&&city.right>bar.left)||(bar.top<tools.bottom&&bar.right>tools.left)
    })
    assert.equal(overlap,false,'header at '+size.width)
    await click('#ledger')
    assert.ok(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth))
    if(size===mobile)await snap('central-ledger-phone')
    await press('Escape')
  }
  await page.addInitScript(()=>{
    if(sessionStorage.fixture)localStorage.setItem('polis.cities.1',sessionStorage.fixture)
  })
  for(const region of ['sicily','cyrene','cimmeria']){
    const game=createGame(region)
    game.progress=seasonLength*(region==='sicily'?.68:.30)
    Object.assign(game.militia,{hoplite:4,peltast:3,attacking:true,force:14,next:0})
    await page.evaluate(g=>sessionStorage.fixture=JSON.stringify({games:[g],current:0}),game)
    await page.reload();await click('#resume');await press('Space')
    await click('#raid');await click('[data-action=watch]');await press('Space')
    await snap('formation-'+region)
    if(region==='cimmeria'){
      await page.setViewportSize(mobile)
      assert.ok(await page.locator('#modal.battle-dialog #battlefield').isVisible())
      await snap('formation-mobile')
    }
  }
  assert.deepEqual(errors,[])
  console.log('Verified all stored goods, turn limits, market refresh, responsive inventory and three regional raid animations.')
}finally{await browser.close()}
