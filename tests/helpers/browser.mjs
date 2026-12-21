import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
export const url=new URL('../../index.html',import.meta.url).href
export async function openBrowser(){
  const paths=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium']
  // Reuse the renderer for successive loads of the standalone file. A new
  // renderer can otherwise open the previous city while Chrome is still
  // transferring the save and the next test's sessionStorage fixture.
  const browser=await chromium.launch({headless:true,executablePath:paths.find(p=>p&&existsSync(p)),
    args:['--renderer-process-limit=1']})
  // Set POLIS_THROTTLE (for example 4) to slow every page's CPU, as on a slow CI runner.
  const rate=Number(process.env.POLIS_THROTTLE)
  const newPage=browser.newPage.bind(browser)
  browser.newPage=async options=>{
    const page=await newPage(options)
    if(rate>1)await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate})
    // The game saves when its page is hidden. If Chrome loads the next page in
    // a new process, that last save can land after a test has put a city in
    // storage, and the new page then opens the old city. So the old page saves
    // now, as it would have anyway, and makes no further writes.
    const settle=async()=>{
      if(page.url()==='about:blank')return
      await page.evaluate(()=>{
        dispatchEvent(new Event('pagehide'))
        Storage.prototype.setItem=Storage.prototype.removeItem=Storage.prototype.clear=()=>{}
      })
    }
    for(const name of ['reload','goto']){
      const navigate=page[name].bind(page)
      page[name]=async (...args)=>{await settle();return navigate(...args)}
    }
    return page
  }
  return browser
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
