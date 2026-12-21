import {url,openBrowser} from '../helpers/browser.mjs'
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.on('pageerror',e=>console.log(e.message,e.stack))
  page.on('console',m=>console.log(m.text()))
  await page.goto(url)
  await page.waitForSelector('#title',{timeout:5000});await page.screenshot({path:'/private/tmp/polis-menu.png'});await page.click('#resume')
  await page.keyboard.press('Space')
  const snap=async (s)=>{await page.waitForTimeout(250);await page.screenshot({path:'/private/tmp/polis-'+s+'.png'})}
  await snap('main')
  await page.click('[data-id="food"]');await page.mouse.move(680,450);await snap('food')
  await page.keyboard.press('Escape')
  await page.click('[data-action="settings"]');await page.click('[data-action="new"]:visible')
  await page.click('[data-action="freeplay"]');await page.click('[data-region="sicily"]')
  await snap('region')
  await page.keyboard.press('Escape')
  for(const [width,height] of [[1280,720],[1024,768],[390,844],[820,620],[1728,1117]]){
    await page.setViewportSize({width,height});await page.keyboard.press('h')
    await snap(width)
  }
}finally{await browser.close()}
