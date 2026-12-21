import assert from 'node:assert/strict'
import {createGame,analyse,apply,plan} from '../../src/game.js'
import {point} from '../../src/world.js'
import {homeSprite} from '../../src/render.js'
import {openBrowser,url} from '../helpers/browser.mjs'

const game=createGame()
for(const t of ['wood','stone','coins'])game.stock[t]=1200
for(const [type,i,j] of [['athena',-4,-7],['market',-6,1],['theatre',3,-9],['warehouse',-7,-3],['physician',4,3],['park',-2,6]]){
  const proposal=plan(game,analyse(game),type,{i,j})
  assert.ok(!proposal.error,proposal.error)
  apply(game,proposal)
}
game.buildings.find(b=>b.type==='theatre').buildLeft=0
game.luxuries={linen:4,cups:1}
game.progress=16
assert.equal(analyse(game).nobles,1)
const browser=await openBrowser()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(7000)
 const action=a=>page.click('[data-action="'+a+'"]:visible')
 const inspect=()=>page.locator('#inspect').innerText()
 const checkPortrait=async level=>{
   const expected=homeSprite({i:-2,j:4},level)
   assert.ok(await page.locator('#inspect .hero').evaluate((img,{name,flip})=>
     img.src===ART[name]&&img.classList.contains('flipped')===flip,expected))
 }
 const snap=async n=>{await page.waitForTimeout(150);await page.screenshot({path:'/private/tmp/polis-'+n+'.png'})}
 await page.addInitScript(g=>localStorage.setItem('polis.cities.1',JSON.stringify({games:[g],current:0})),game)
 await page.goto(new URL('src/page.html',url).href)
 await page.click('#resume')
 assert.equal(page.url(),url)
 await page.keyboard.press('Space')
 const p=point(-1.5,4.5)
 await page.mouse.click(720+(p.x-514)*900/602,450+(p.y-483-7)*900/602)
 assert.match(await inspect(),/Noble villa/i)
 assert.match(await inspect(),/✓ Temple connected/);assert.match(await inspect(),/Uses half a share each of fine drinking cups and linen/)
 await checkPortrait(4)
 await action('meet')
 assert.match(await inspect(),/Noble resident/)
 await snap('noble')
 await page.setViewportSize({width:390,height:844})
 await action('locate')
 await snap('phone-citizen')
 await action('visit')
 await action('meet')
 assert.match(await inspect(),/Noble resident/)
 await page.keyboard.press('3')
 await page.waitForFunction(()=>document.getElementById('inspect').innerText.includes('Wealthy merchant'))
 await page.keyboard.press('Space')
 await snap('phone-villa')
 await action('visit')
 await checkPortrait(3)
 assert.deepEqual(errors,[])
 console.log('Verified source redirect, noble resident, villa change, mobile focus and directions.')
}finally{await browser.close()}
