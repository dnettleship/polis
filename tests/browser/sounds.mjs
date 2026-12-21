// City sounds: the ambience plays once sound is on, stays below clipping,
// builds make a sound, the City sounds setting silences the ambience and
// raids are heard in the battle window.
import {url,openBrowser} from '../helpers/browser.mjs'
import assert from 'node:assert/strict'
import {point} from '../../src/world.js'
import {createGame,analyse,step,plan,apply,recruit} from '../../src/game.js'
const browser=await openBrowser()
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),main=page
  page.setDefaultTimeout(4000)
  page.on('pageerror',e=>errors.push(e.message))
  // Tap the game's limiter with an analyser to measure what it plays.
  const tap=()=>{
    const make=AudioContext.prototype.createDynamicsCompressor
    AudioContext.prototype.createDynamicsCompressor=function(){
      const node=make.call(this),tap=this.createAnalyser()
      tap.fftSize=2048;node.connect(tap);window.soundTap=tap
      return node
    }
    window.loudness=()=>{
      const tap=window.soundTap;if(!tap)return {rms:0,peak:0}
      const d=new Float32Array(tap.fftSize);tap.getFloatTimeDomainData(d)
      let sum=0,peak=0
      for(const v of d){sum+=v*v;peak=Math.max(peak,Math.abs(v))}
      return {rms:Math.sqrt(sum/d.length),peak}
    }
  }
  await page.addInitScript(tap)
  const action=s=>page.locator('[data-action="'+s+'"]:visible').first().click()
  // The loudest moment over a stretch of time.
  const listen=async (ms,page=main)=>{
    let rms=0,peak=0
    for(let t=0;t<ms;t+=100){
      const l=await page.evaluate(()=>window.loudness());rms=Math.max(rms,l.rms);peak=Math.max(peak,l.peak)
      await page.waitForTimeout(100)
    }
    return {rms,peak}
  }
  await page.goto(url)
  await page.evaluate(()=>localStorage.removeItem('polis.ambience'))
  await page.click('#resume');await page.waitForSelector('#hud')
  await page.click('#sound')
  await page.waitForTimeout(2500)
  const city=await listen(2000)
  assert.ok(city.rms>.002,'the city is audible: '+city.rms)
  assert.ok(city.peak<.98,'the city does not clip: '+city.peak)

  await action('settings')
  const toggle=page.locator('[data-action="ambience"]')
  assert.equal(await toggle.innerText(),'City sounds · On')
  await toggle.click()
  assert.equal(await toggle.innerText(),'City sounds · Off')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(2500)
  const quiet=await listen(1200)
  assert.ok(quiet.rms<city.rms/4,'City sounds off silences the ambience: '+quiet.rms)

  // Building still makes a sound with the ambience off.
  const p=point(10.5,4.5)
  await page.locator('[data-id="food"]').click();await page.locator('[data-build="granary"]:visible').click()
  await page.mouse.click(720+(p.x-514)*900/602,450+(p.y-483)*900/602)
  assert.equal(await page.locator('[data-resource="coins"]').innerText(),'1,165','the granary is built')
  const built=await listen(500)
  assert.ok(built.peak>.02,'building makes a sound: '+built.peak)
  assert.ok(built.peak<.98,'building does not clip: '+built.peak)

  await action('settings');await page.locator('[data-action="ambience"]').click()

  // Battle: volleys and close combat are heard, and pausing quietens them.
  const g=createGame('ionia','Kallipolis',true)
  apply(g,plan(g,analyse(g),'barracks',{i:10,j:4}))
  for(let i=0;i<5;i++)assert.ok(recruit(g,i%2?'peltast':'hoplite'))
  for(let i=0;i<9;i++)step(g)
  g.progress=17.75
  const war=await browser.newPage({viewport:{width:1440,height:900}})
  war.setDefaultTimeout(14000)
  war.on('pageerror',e=>errors.push(e.message))
  await war.addInitScript(tap)
  await war.addInitScript(g=>{
    if(!localStorage.getItem('polis.cities.1')){
      localStorage.setItem('polis.cities.1',JSON.stringify({current:0,games:[g]}))
      localStorage.setItem('polis.sound','on')
    }
  },g)
  await war.goto(url)
  await war.click('#resume')
  await war.click('[data-action="watch"]')
  await war.locator('#modal.battle-dialog #battlefield').waitFor()
  await war.keyboard.press('3')
  const volley=await listen(1800,war)
  assert.ok(volley.peak>.03,'the volley is heard: '+volley.peak)
  await war.waitForSelector('.battle-controls strong:has-text("Close combat")')
  const melee=await listen(1500,war)
  assert.ok(melee.rms>.005,'close combat is heard: '+melee.rms)
  assert.ok(melee.peak<.98,'the battle does not clip: '+melee.peak)
  await war.keyboard.press('Space')
  await war.waitForTimeout(1500)
  const still=await listen(800,war)
  assert.ok(still.rms<melee.rms/3,'pausing quietens the battle: '+still.rms)
  assert.deepEqual(errors,[])
  console.log('City sounds checks passed.')
}finally{await browser.close()}
