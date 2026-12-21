import {openBrowser,url} from '../helpers/browser.mjs'
import {createGame,analyse,plan,apply} from '../../src/game.js'
import {wonders,project,requiredWorkers} from '../../src/wonders.js'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'

// Use an isolated save and the actual scene, including its camera, draw order
// and stage transitions. Check the resolution passed to the canvas, not a
// thumbnail or a CSS-scaled image from the plans.
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:980}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(10000)
  await page.addInitScript(()=>{
    if(sessionStorage.city)localStorage.setItem('polis.cities.1',sessionStorage.city)
    const draw=CanvasRenderingContext2D.prototype.drawImage
    window.framesDrawn=[]
    CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
      if(this.canvas.id==='map'&&img instanceof HTMLImageElement&&args.length===4&&img.naturalWidth>=750){
        window.framesDrawn.push({width:img.naturalWidth,w:args[2]})
      }
      return draw.call(this,img,...args)
    }
  })
  await page.goto(url)
  const drag=async dy=>{
    await page.mouse.move(720,490)
    await page.mouse.down()
    await page.mouse.move(720,490+dy,{steps:4})
    await page.mouse.up()
    await page.mouse.move(5,5)
    await page.waitForTimeout(120)
  }
  const capture=async name=>{
    await page.screenshot({path:join(process.env.POLIS_SCREENS||tmpdir(),'polis-hd-'+name+'.png'),
      style:'#hud{visibility:hidden}'})
  }
  const stages=[['colossus',0,'trench'],['colossus',0,'footings'],['pharos',1,'plinth'],['olympion',1,'podium']]
  for(const [type,w] of Object.entries(wonders)){
    for(const phase of [2,3,4,5])stages.push([type,phase,phase===4?type+'-hoist':w.phases[phase]?.image||type])
  }
  for(const [type,phase,name] of stages){
    const g=createGame('ionia','Kallipolis',true)
    g.stage=5
    apply(g,plan(g,analyse(g),type,{i:10,j:4}))
    Object.assign(project(g),{phase,work:name==='footings'?2*requiredWorkers:0})
    await page.evaluate(game=>{sessionStorage.city=JSON.stringify({current:0,games:[game]})},g)
    await page.reload()
    await page.click('#resume')
    await page.waitForSelector('#hud:not([hidden])')
    const press=k=>page.keyboard.press(k)
    await press('Space');await press('m')
    await page.click('[data-action=view-site]')
    await press('Escape')
    const level=phase<2?4:phase<4?3:2
    for(let i=0;i<level;i++)await press('=')
    const scale=980/602*1.65*1.2**level
    const offset=phase===0?10:phase===1?30:phase<=3?48:65
    await drag((offset-52)*scale)
    const width=wonders[type].n*32
    // Without a GPU a frame can take longer than the pause after the drag, so
    // wait for the wonder to be drawn.
    await page.waitForFunction(w=>window.framesDrawn.some(f=>f.w===w),width).catch(()=>{})
    const frames=await page.evaluate(()=>window.framesDrawn)
    const found=frames.find(f=>f.w===width)
    assert.ok(found&&found.width>=(phase>=4?1100:800),name+' was not drawn in high resolution')
    if(phase===4)assert.ok(frames.some(f=>f.w===width*.44))
    if(phase!==4||type==='pharos')await capture(name)
    if(name==='colossus'){
      await page.mouse.wheel(0,0)
      for(let i=0;i<5;i++)await press('=')
      // Leave only the upper 30 world units of the figure in the viewport.
      const maxScale=980/602*5
      const distance=(490/maxScale+160-offset)*maxScale
      await drag(distance/3);await drag(distance/3)
      await page.evaluate(()=>window.framesDrawn=[])
      await drag(distance/3)
      await page.waitForFunction(w=>window.framesDrawn.some(f=>f.w===w),width).catch(()=>{})
      await capture('crown')
      assert.ok(await page.evaluate(w=>window.framesDrawn.some(f=>f.w===w),width),'Colossus vanished while the crown was still visible')
    }
    console.log(name,found.width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
