import {openBrowser,url} from '../helpers/browser.mjs'
import {createGame,analyse,plan,apply} from '../../src/game.js'
import {point} from '../../src/world.js'
const browser=await openBrowser()
try{
 const page=await browser.newPage({viewport:{width:1440,height:980}})
 const game=createGame()
 for(const [type,i,j] of [['road',4,3],['road',5,3],['road',6,3],['road',7,3],['poseidon',4,4],['barracks',7,0],['road',-3,4],['road',-3,5],['yard',-6,5]]){
   apply(game,plan(game,analyse(game),type,{i,j}))
 }
 await page.addInitScript(g=>localStorage.setItem('polis.cities.1',JSON.stringify({games:[g],current:0})),game)
 await page.goto(url)
 await page.click('#resume')
 await page.keyboard.press('Space')
 for(const [name,i,j,off] of [['poseidon',5.5,5.5,3],['barracks',8,1,10],['yard',-5,6,14]]){
   await page.keyboard.press('h')
   const {x,y}=point(i,j)
   await page.mouse.move(720+(x-514)*980/602,490+(y-483-off)*980/602)
   await page.mouse.wheel(0,-1400)
   if(name==='yard')await page.mouse.move(0,0)
   await page.waitForTimeout(400)
   await page.screenshot({path:'/private/tmp/polis-'+name+'.png'})
 }
}finally{await browser.close()}
