import assert from 'node:assert/strict'
import {url,openBrowser} from '../helpers/browser.mjs'
import {createGame,analyse,apply,plan,sites} from '../../src/game.js'
import {project} from '../../src/wonders.js'
import {point} from '../../src/world.js'
import {initTrade,toggleRoute,sail} from '../../src/trade.js'

const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  page.setDefaultTimeout(6000)
  const snap=async name=>{
    await page.mouse.move(2,2)
    await page.waitForTimeout(180)
    await page.screenshot({path:'/private/tmp/polis-'+name+'.png'})
  }
  const click=s=>page.locator(s+':visible').first().click()
  const act=a=>click('[data-action="'+a+'"]')
  const press=k=>page.keyboard.press(k)
  const city=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0])
  const at=(i,j)=>{const {x,y}=point(i,j);return page.mouse.click(720+(x-514)*900/602,450+(y-483)*900/602)}
  const resume=async()=>{await click('#resume');await press('Space')}
  const fits=async()=>assert.equal(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth),true)
  await page.addInitScript(starter=>{
    if(!localStorage.getItem('polis.cities.1'))localStorage.setItem('polis.cities.1',JSON.stringify(starter))
    if(sessionStorage.seed){localStorage.setItem('polis.cities.1',sessionStorage.seed);delete sessionStorage.seed}
  },{current:0,games:[createGame('ionia','Kallipolis',true)]})
  await page.goto(url);await resume()
  await click('[data-id=culture]');await click('#submenu [data-action=wonders]')
  await act('design-olympion')
  assert.ok(await page.isDisabled('[data-action=plot-olympion]'))
  await press('Escape')
  await click('[data-id=industry]');await snap('metal-menu')
  await click('[data-build=ironMine]');await snap('ore')
  await act('find');await snap('ore-next')
  await press('h');await at(11,5)
  assert.equal((await city()).buildings.some(b=>b.type==='ironMine'),false)
  await act('find')
  await page.mouse.click(720,900*.32)
  assert.equal((await city()).buildings.filter(b=>b.type==='ironMine').length,1)
  await snap('iron-mine');await press('h')
  await click('[data-id=industry]');await act('metals');await snap('metals')
  await click('[data-outfit=smelter]');await at(11,5)
  await at(11,5);await act('make-bronze');await snap('smelter')
  assert.equal((await city()).buildings.find(b=>b.type==='smelter').mode,'bronze')
  await click('#inspect [data-action=metals]');await act('furnace-0')
  assert.equal(await page.getAttribute('[data-action=make-bronze]','aria-pressed'),'true')
  const g=createGame('ionia','Kallipolis',true)
  g.stage=5;g.stock.stone=130
  const data={current:0,games:[g]}
  initTrade(data)
  const seed=async()=>{
    await page.evaluate(data=>{sessionStorage.seed=JSON.stringify(data)},data)
    await page.reload();await resume()
  }
  await seed()
  await press('m');await snap('gallery')
  assert.equal(await page.locator('.wonder-gallery button:not(.wall-card)').count(),4)
  assert.equal(await page.locator('.wonder-gallery .wall-card').count(),1)
  await act('design-colossus');await snap('plan-wonder')
  await act('import-kition');await snap('kition');await click('[data-ship=copper]')
  assert.equal((await city()).stock.copper,10)
  await click('[data-port=sardis]');await click('[data-ship=gold]');await snap('sardis')
  assert.equal((await city()).stock.gold,10)
  await press('Escape');await press('m');await act('design-colossus');await act('plot-colossus')
  await at(12.5,6.5)
  assert.equal(project(await city()).type,'colossus')
  await snap('works')
  await click('#inspect [data-action=wonders]');await act('pause-site');await act('priority')
  assert.equal(project(await city()).paused,true)
  await page.reload();await resume();await press('m')
  await act('pause-site');await snap('project')
  assert.equal(project(await city()).priority,true)
  await act('view-site');await snap('trench')
  await press('m');await act('cancel-site');await act('abandon-site')
  assert.ok(!project(await city()))
  await page.setViewportSize({width:390,height:844})
  await fits();await snap('phone-wonders');await act('design-library');await fits();await snap('phone-library')
  await click('#modal [data-action=metals]');await fits();await snap('phone-metals')
  await press('Escape');await click('[data-id=industry]');await snap('phone-industry')
  await click('[data-build=copperMine]');await snap('phone-copper')
  await page.mouse.click(195,844*.49)
  assert.equal((await city()).buildings.filter(b=>b.type==='copperMine').length,1)
  await page.setViewportSize({width:1440,height:900})
  const spot=sites(g,analyse(g),'colossus').find(a=>a.i===10&&a.j===4)
  apply(g,plan(g,analyse(g),'colossus',spot))
  g.pop=500;g.turn=31;g.militia.next=40
  for(const [from,good] of [['kition','copper'],['sardis','gold'],['caere','tin']])toggleRoute(data,{from,to:g.id,good})
  sail(data)
  g.luxuries={glass:4,linen:4,wine:4,oil:4}
  const b=project(g)
  b.phase=3
  await seed();await press('m');await act('view-site');await snap('bronze')
  b.phase=5
  await seed();await press('m');await snap('festival');await act('dedicate-site')
  assert.equal((await city()).stage,6)
  await snap('victory');await act('view-site');await snap('statue')
  await page.reload();await resume();await press('m')
  assert.ok(await page.isVisible('.dedication'))
  assert.deepEqual(errors,[])
  console.log('Verified placement, industry, imports, project management, dedication, save and reload, and mobile layouts.')
}finally{await browser.close()}
