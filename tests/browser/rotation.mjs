import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {createGame} from '../../src/game.js'
import {projection} from '../../src/view.js'
import {point} from '../../src/world.js'

const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true})
  page.setDefaultTimeout(12000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const press=k=>page.keyboard.press(k)
  const action=id=>page.locator('[data-action="'+id+'"]:visible').first().click()
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('polis.cities.1')).games[0])
  await page.addInitScript(g=>localStorage.setItem('polis.cities.1',JSON.stringify({games:[g],current:0})),createGame())
  await page.goto(url)
  await page.click('#resume')
  await press('Space')
  const start=await saved()
  let turn=0
  function position(i,j){
    const v=projection(turn),scale=900/602
    const p=v.project(point(i,j)),origin=v.project({x:514,y:483})
    const cx=Math.min(v.width-720/scale,Math.max(720/scale,origin.x))
    const cy=Math.min(v.height-450/scale,Math.max(450/scale,origin.y))
    return [720+(p.x-cx)*scale,450+(p.y-cy)*scale]
  }
  async function rotate(dir,keyboard=true){
    if(keyboard)await press(dir===1?'e':'q')
    else await action(dir===1?'rotate-right':'rotate-left')
    turn=(turn+dir+4)%4
    assert.equal(await page.locator('.compass').evaluate(el=>el.style.transform),'rotate('+turn*90+'deg)')
  }
  const title=()=>page.locator('#inspect h3').innerText()
  const at=(i,j)=>page.mouse.click(...position(i,j))
  await at(0,0)
  const images=new Set()
  for(let i=0;i<4;i++){
    assert.equal(await title(),'Agora')
    const hero=page.locator('#inspect .hero')
    images.add(await hero.evaluate(async el=>{
      await el.decode()
      return el.currentSrc+el.className
    }))
    await rotate(1,i%2===0)
  }
  assert.equal(images.size,4)
  assert.deepEqual(await saved(),start)
  await press('Escape')
  await press('b')
  await press('o')
  await press('r')
  await rotate(-1)
  await page.mouse.move(...position(3,3))
  await page.mouse.down()
  await page.mouse.move(...position(3,8),{steps:4})
  await page.mouse.up()
  await press('Escape')
  assert.deepEqual((await saved()).buildings.slice(-5).map(b=>[b.type,b.i,b.j]),
    [4,5,6,7,8].map(j=>['road',3,j]))
  await page.click('[data-id=house]')
  await rotate(-1,false)
  await at(4.5,6.5)
  const built=(await saved()).buildings.at(-1)
  assert.deepEqual([built.type,built.i,built.j],['house',4,6])
  for(let i=0;i<4;i++){
    await rotate(-1)
    await at(4.5,6.5)
    assert.match(await title(),/House|Shanty/)
    await press('Escape')
  }
  await press('b')
  assert.match(await page.getAttribute('[data-action=overlay]','class'),/on/)
  await press('h')
  await at(0,0)
  assert.equal(await title(),'Agora')
  await press('Escape')
  await page.click('[data-id=trade]')
  await page.click('[data-build=harbour]')
  await rotate(1)
  await press('h')
  await at(-2.5,12.5)
  // Auto road may add a connecting road after the harbour.
  assert.equal((await saved()).buildings.findLast(b=>b.type!=='road').type,'harbour')
  await press('Escape')
  await page.click('#mini')
  await rotate(1)
  await press('h')
  await at(0,0)
  assert.equal(await title(),'Agora')
  for(const [width,height] of [[390,844],[375,600],[844,390],[768,1024]]){
    await page.setViewportSize({width,height})
    for(const side of ['left','right']){
      const button=page.locator('[data-action=rotate-'+side+']')
      await button.tap()
      turn=(turn+(side==='left'?3:1))%4
      assert.equal(await page.locator('.compass').evaluate(el=>el.style.transform),'rotate('+turn*90+'deg)')
    }
  }
  assert.deepEqual(errors,[])
  console.log('Verified the four views, selection, unchanged save, roads, housing, overlays, harbour and touch controls.')
}finally{await browser.close()}
