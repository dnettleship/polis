import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
export const url=new URL('../index.html',import.meta.url).href
export async function openBrowser(){
  const paths=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium']
  return chromium.launch({headless:true,executablePath:paths.find(p=>p&&existsSync(p))})
}

