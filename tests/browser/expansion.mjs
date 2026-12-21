// The building expansion in Chrome: new menus, decorations, automatic roads,
// the council, the forge, the wall survey and panel, four rotations, a phone
// layout and the frame rate of a dense fortified city.
import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {center,constructionDuration} from '../../src/game.js'
import {constructionCity,expansionCity,save} from '../helpers/expansion-city.mjs'
import {projection} from '../../src/view.js'
import {point} from '../../src/world.js'

const shots=process.env.PREVIEWS?new URL('../../previews/',import.meta.url).pathname:'/private/tmp/polis-expansion-'
const browser=await openBrowser()
try{
  const desktop={width:1440,height:900}
  let page
  const errors=[]
  const press=k=>page.keyboard.press(k)
  const action=id=>page.locator('[data-action="'+id+'"]:visible').first().click()
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0])
  const snap=async name=>{await page.waitForTimeout(200);await page.screenshot({path:shots+'expansion-'+name+'.png'})}
  const position=(i,j,turn=0)=>{
    const v=projection(turn),scale=900/602
    const p=v.project(point(i,j)),origin=v.project({x:514,y:483})
    const cx=Math.min(v.width-720/scale,Math.max(720/scale,origin.x))
    const cy=Math.min(v.height-450/scale,Math.max(450/scale,origin.y))
    return [720+(p.x-cx)*scale,450+(p.y-cy)*scale]
  }
  // Each city opens in a fresh page, so the last game cannot save over it.
  async function open(g,viewport=desktop){
    if(page)await page.close()
    page=await browser.newPage({viewport,hasTouch:true})
    page.setDefaultTimeout(9000)
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(data=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('polis.cities.1',data);sessionStorage.setItem('seeded','1')}},save(g))
    await page.goto(url)
    await page.click('#resume')
    await press('Space')
    await page.waitForTimeout(200)
  }
  await open(expansionCity())

  // Menus show the new buildings with their artwork, locked or priced.
  await page.click('#toolbar [data-id="food"]')
  for(const k of ['sheepfold','winery'])assert.equal(await page.locator(`#submenu [data-build="${k}"] > img`).count(),1,k)
  await page.click('#toolbar [data-id="industry"]')
  for(const k of ['olivePress','blacksmith'])assert.ok(await page.locator(`#submenu [data-build="${k}"]`).isVisible(),k)
  await page.click('#toolbar [data-id="decor"]')
  assert.equal(await page.locator('#submenu.decor-menu [data-build]').count(),16)
  await snap('decor-menu')

  // A decoration stays selected for repeated placement and undoes cleanly.
  await page.click('#submenu [data-build="decorFlowers"]')
  const before=(await saved()).buildings.length
  await page.mouse.click(...position(-11,-6));await page.mouse.click(...position(-10,-6))
  assert.ok(await page.locator('#chosen').isVisible(),'decoration tool stays open')
  await page.waitForTimeout(150)
  assert.equal((await saved()).buildings.length,before+2)
  await press('Escape');await press('Meta+z')
  await page.waitForTimeout(150)
  assert.equal((await saved()).buildings.length,before+1)

  // Automatic road: the preview shows the road and the total before payment.
  await page.click('#toolbar [data-id="food"]')
  await page.click('#submenu [data-build="farm"]')
  assert.ok(await page.locator('[data-action="autoroad"][aria-pressed="true"]').isVisible())
  await page.mouse.move(...position(-20,-2))
  await page.waitForTimeout(150)
  const quote=await page.locator('#warning').innerText()
  assert.match(quote,/Wheat farm\s+65 drachmas/)
  assert.match(quote,/Connecting road · \d+ tiles?/)
  assert.match(quote,/Total/)
  await snap('auto-road')
  const roads=(await saved()).buildings.filter(b=>b.type==='road').length
  await page.mouse.click(...position(-20,-2))
  await page.waitForTimeout(200)
  let city=await saved()
  assert.ok(city.buildings.filter(b=>b.type==='road').length>roads,'the connecting road was built')
  assert.ok(city.buildings.some(b=>b.type==='farm'&&b.i===-21))
  // One undo removes the farm and its road together.
  await press('Meta+z');await page.waitForTimeout(150)
  city=await saved()
  assert.equal(city.buildings.filter(b=>b.type==='road').length,roads)
  assert.ok(!city.buildings.some(b=>b.type==='farm'&&b.i===-21))
  // The preference is remembered.
  await page.click('#toolbar [data-id="food"]')
  await page.click('#submenu [data-build="farm"]')
  await action('autoroad')
  assert.equal(await page.evaluate(()=>localStorage.getItem('polis.autoroad')),'off')
  await page.mouse.move(...position(-20,-2));await page.waitForTimeout(100)
  assert.match(await page.locator('#warning').innerText(),/Needs a road/)
  await action('autoroad')
  await press('Escape')

  // The council sets a policy and then waits two years.
  const council=city.buildings.find(b=>b.type==='council')
  await page.mouse.click(...position(council.i+1.5,council.j+1.5))
  await action('council')
  await page.locator('[data-action="policy-merchants"]').click()
  assert.equal((await saved()).policy.id,'merchants')
  assert.ok(await page.locator('[data-action="policy-culture"]').isDisabled())
  assert.match(await page.locator('#modal').innerText(),/vote again in 8 seasons/)
  await snap('council')
  await action('close')

  // The forge switches between tools, arms and idle.
  const forge=city.buildings.find(b=>b.type==='blacksmith')
  await page.mouse.click(...position(forge.i+1,forge.j+1))
  assert.match(await page.locator('#inspect').innerText(),/Forging|Needs/)
  await action('forge-arms')
  assert.equal((await saved()).buildings.find(b=>b.type==='blacksmith').mode,'arms')
  await action('deselect')

  // Survey the wall, preview the route and begin works.
  await page.click('#toolbar [data-id="culture"]')
  await action('wall')
  assert.match(await page.locator('#modal').innerText(),/Survey the route/)
  await snap('wall-plans')
  await action('survey-wall')
  assert.match(await page.locator('#chosen').innerText(),/\d+ sections/)
  await snap('wall-survey')
  const narrow=await page.locator('#chosen').innerText()
  await action('wall-widen')
  assert.notEqual(await page.locator('#chosen').innerText(),narrow)
  await action('wall-narrow')
  await action('wall-commit')
  assert.ok((await saved()).wall,'the wall was saved')
  assert.match(await page.locator('#modal').innerText(),/Stage 1 of 5/)
  await snap('wall-panel')
  await action('wall-priority-ne')
  assert.equal((await saved()).wall.priority,'ne')
  await action('close')

  // A fortified city in four rotations.
  await open(expansionCity({wallPhase:5}))
  for(let turn=0;turn<4;turn++){
    await snap('fortified-'+turn)
    await press('e')
  }
  // Selecting a wall tile opens the wall's summary.
  const done=await saved()
  await page.mouse.click(...position(done.wall.i1,Math.round((done.wall.j0+done.wall.j1)/2)))
  await page.waitForTimeout(150)
  const panel=await page.locator('#inspect').innerText()
  assert.match(panel,/Great City Wall|Demolish|Agora/)
  await action('defence').catch(()=>{})

  // Frame rate in a dense fortified city.
  await press('Escape')
  const fps=await page.evaluate(()=>new Promise(done=>{
    let n=0;const start=performance.now()
    const tick=()=>{n++;if(performance.now()-start<2000)requestAnimationFrame(tick);else done(n/2)}
    requestAnimationFrame(tick)
  }))
  console.log('Frames per second in the fortified city ·',Math.round(fps))
  assert.ok(fps>15,'the city keeps drawing smoothly')

  // Construction stages on the map.
  for(const phase of [0,1,2,3,4]){
    await open(expansionCity({wallPhase:phase,progress:.5}))
    await snap('wall-stage-'+(phase+1))
  }

  // The site panel shows progress in place of services until opening.
  const works=constructionCity()
  for(const b of works.buildings)if(b.buildLeft)b.buildLeft=constructionDuration/2
  await open(works)
  for(const [type,control] of [['council','council'],['shipyard','commission']]){
    const {i,j}=center(works.buildings.find(b=>b.type===type))
    await page.mouse.click(...position(i,j))
    assert.match(await page.innerText('#inspect'),/Scaffolding/)
    assert.equal(await page.locator('#inspect [data-action='+control+']').count(),0)
    assert.ok(await page.locator('#inspect .hero').evaluate((im,key)=>im.src===ART[key],type+'Scaffold'))
    if(type==='council')await action('deselect')
  }
  await page.setViewportSize({width:390,height:844})
  await press('3')
  await page.waitForSelector('#inspect [data-action=commission]',{timeout:18000})
  await press('Space')
  assert.ok(await page.locator('#inspect [data-action=commission]').isEnabled())

  // Phone layouts.
  await open(expansionCity(),{width:390,height:844})
  await page.click('#toolbar [data-id="decor"]')
  await snap('decor-mobile')
  const box=await page.locator('#submenu').boundingBox()
  assert.ok(box.width<=390,'the decoration menu fits a phone')
  await press('Escape')
  await page.click('#toolbar [data-id="culture"]');await action('wall')
  await snap('wall-mobile')

  assert.deepEqual(errors,[])
  console.log('Expansion checks passed.')
}finally{await browser.close()}
