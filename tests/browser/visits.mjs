import assert from 'node:assert/strict'
import {url,openBrowser} from '../helpers/browser.mjs'
import {createGame,analyse} from '../../src/game.js'
import {initTrade,trading} from '../../src/trade.js'
import {scheduleVisit} from '../../src/visits.js'

const browser=await openBrowser()
try{
  for(const [id,good,lang,name] of [['carthage','purple','xpu','Hanno'],['caere','bucchero','ett','Venel'],['memphis','linen','egy','Hori'],['athens','vases','grc','Philon']]){
    const page=await browser.newPage({viewport:{width:1440,height:900}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(8000)
    const panel=page.locator('#inspect')
    const snap=async name=>{
      await page.mouse.move(1,1)
      await page.waitForTimeout(120)
      await page.screenshot({path:'/private/tmp/polis-call-'+name+'.png'})
    }
    await page.addInitScript(()=>{
      window.spoken=[]
      // Count recorded voice clips, not the noise the city sounds generate.
      const made=new WeakSet(),create=BaseAudioContext.prototype.createBuffer
      BaseAudioContext.prototype.createBuffer=function(...args){const b=create.apply(this,args);made.add(b);return b}
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args){
        if(!made.has(this.buffer))window.spoken.push(this.buffer.duration)
        return start.apply(this,args)
      }
    })
    const g=createGame('ionia','Kallipolis',true),data={games:[g],current:0}
    initTrade(data)
    if(id!=='memphis'){
      assert.ok(!trading(data).ship({from:id,to:g.id,good}).error)
      scheduleVisit(data,analyse(g))
      g.progress=7
    }
    await page.addInitScript(world=>{
      localStorage.setItem('polis.cities.1',JSON.stringify(world))
      localStorage.setItem('polis.sound','on')
    },data)
    await page.goto(url)
    await page.click('#resume')
    await page.keyboard.press('Space')
    const click=(x,y)=>page.mouse.click(720+(x-514)*900/602,450+(y-483)*900/602)
    if(id==='memphis'){
      await page.keyboard.press('t')
      assert.equal(await page.locator('.harbour-link').count(),0)
      await page.selectOption('#partner',id)
      await page.click('[data-ship=linen]')
      await page.click('[data-action=port-call]')
      await panel.locator('.port-call').filter({hasText:'Arriving'}).waitFor()
      await page.keyboard.press('3')
    }else await click(324,559)
    await panel.locator('.port-call').filter({hasText:'Moored'}).waitFor()
    if(id==='memphis'){
      await page.waitForTimeout(250)
      await page.keyboard.press('Space')
    }
    const meet=panel.locator('.meet').filter({hasText:name})
    assert.ok(await meet.isVisible())
    await snap(id)
    await page.evaluate(()=>window.spoken.length=0)
    if(id==='carthage')await click(226,598)
    else await meet.click()
    assert.match(await panel.innerText(),/Trader from/)
    const line=panel.locator('.voice-line')
    assert.ok((await line.getAttribute('lang')).startsWith(lang))
    const first=await line.innerText()
    await page.waitForFunction(()=>window.spoken.length===1)
    if(id==='athens')await page.click('#sound')
    await panel.locator('[data-action=speak]').click()
    assert.notEqual(first,await line.innerText())
    if(id!=='athens')await page.waitForFunction(()=>window.spoken.length===2&&window.spoken.every(t=>t>.5))
    else assert.equal(await page.evaluate(()=>window.spoken.length),1)
    if(id==='carthage'){
      await panel.locator('[data-action=locate]').click()
      for(let i=0;i<4;i++){
        await snap('angle'+i)
        await page.keyboard.press('e')
      }
      await panel.locator('[data-action=visit]').click()
      await page.keyboard.press('3')
      await page.waitForFunction(()=>document.querySelector('.port-call')?.textContent.includes('Departing'))
      assert.ok(!await meet.isVisible())
      await page.waitForFunction(()=>document.querySelector('.port-call')?.textContent.includes('Arriving'))
      await page.keyboard.press('Space')
    }
    if(id==='memphis'){
      await page.setViewportSize({width:390,height:844})
      await panel.locator('[data-action=locate]').click()
      await snap('mobile')
      await panel.locator('[data-action=visit]').click()
      await meet.click()
      assert.match(await panel.innerText(),/Trader from Memphis/)
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Harbour panels, ship selection, rotation, departures, repeat visits, subtitles and embedded speech passed.')
}finally{await browser.close()}
