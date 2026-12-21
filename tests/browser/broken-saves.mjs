import assert from 'node:assert/strict'
import {openBrowser,url} from '../helpers/browser.mjs'
import {createGame} from '../../src/game.js'

const key='polis.cities.1',backup=key+'.backup'
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7000)
  // Put a fixture in storage before the game reads it, once per reload.
  await page.addInitScript(()=>{
    const next=sessionStorage.getItem('fixture')
    if(next!==null){localStorage.clear();localStorage.setItem('polis.cities.1',next);sessionStorage.removeItem('fixture')}
  })
  await page.goto(url)
  const read=k=>page.evaluate(k=>localStorage.getItem(k),k)
  const open=async raw=>{
    await page.evaluate(raw=>sessionStorage.setItem('fixture',raw),raw)
    await page.reload()
    await page.waitForSelector('#title:not([hidden])')
  }
  const play=async()=>{
    await page.locator('#resume').click()
    await page.waitForSelector('#toast:not([hidden])')
    return page.locator('#toast').innerText()
  }

  // Unreadable text is copied aside. Starting the new city autosaves over
  // the main key, so the backup is the only copy left.
  const broken='{"mode":"freeplay","games":[{"name":"Lost'
  await open(broken)
  assert.match(await page.locator('#resume').innerText(),/Quick start/)
  assert.match(await play(),/could not be read\. A copy was kept/)
  assert.equal(await read(backup),broken)
  assert.notEqual(await read(key),broken)

  // A current index past the end opens a playable city. The autosave keeps
  // every named save, and the original text stays in the backup.
  const world=JSON.stringify({mode:'freeplay',current:4,saves:[{label:'Keep me',game:createGame('cyrene')}],archives:[],
    games:[createGame('sicily','Akrai')]})
  await open(world)
  assert.match(await page.locator('#resume').innerText(),/Continue · Akrai/)
  assert.match(await play(),/Akrai was opened instead/)
  assert.equal(await read(backup),world)
  const repaired=JSON.parse(await read(key))
  assert.equal(repaired.current,0)
  assert.equal(repaired.saves[0].label,'Keep me')

  // A sound save leaves no backup behind and shows no warning.
  await page.evaluate(()=>localStorage.removeItem('polis.cities.1.backup'))
  await open(JSON.stringify(repaired))
  await page.locator('#resume').click()
  assert.equal(await read(backup),null)
  assert.ok(await page.locator('#toast').isHidden())
  assert.deepEqual(errors,[])
  console.log('Broken saves are kept aside and the game still starts.')
}finally{await browser.close()}
