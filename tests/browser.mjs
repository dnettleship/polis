import {regions} from '../src/world.js'
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
export const url=new URL('../index.html',import.meta.url).href
// The game offers a later region only once its terrain painting and card are bundled.
const painted=name=>existsSync(new URL('../assets/'+name+'.webp',import.meta.url))
export const bundled=id=>!regions[id].like||painted(id)&&painted('landscape-'+id)
export async function openBrowser(){
  const paths=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium']
  return chromium.launch({headless:true,executablePath:paths.find(p=>p&&existsSync(p))})
}

// In the Load game menu, switch to the mode tab and open the region that
// hold a saved game, as a player would, then press its button.
export async function openSaved(page,action){
  const target=`#modal [data-action="${action}"]`
  for(const tab of await page.locator('#modal .save-tabs button').all()){
    if(await page.locator(target).count())break
    await tab.click()
  }
  const region=page.locator(`#modal details:not([open]):has([data-action="${action}"]) > summary`)
  if(await region.count())await region.click()
  await page.locator(target).click()
}
