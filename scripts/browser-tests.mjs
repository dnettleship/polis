// Runs every browser check in tests/ one after another against the built
// index.html, then lists any that failed. Run `npm run build` first.
// Usage: node scripts/browser-tests.mjs [name ...]   (default: all of them)
import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

// Helpers that other scripts import, rather than checks of their own.
const helpers=new Set(['browser.mjs','noble-city.mjs','road-access.mjs'])
const all=readdirSync('tests').filter(f=>f.endsWith('.mjs')&&!f.endsWith('.test.mjs')&&!helpers.has(f)).sort()
const chosen=process.argv.slice(2).map(n=>n.replace(/^tests\//,'').replace(/(\.mjs)?$/,'.mjs'))
const unknown=chosen.filter(f=>!all.includes(f))
if(unknown.length){
  console.error('No such browser test: '+unknown.join(', '))
  process.exit(2)
}
const ci=!!process.env.GITHUB_ACTIONS
const failed=[]
for(const file of chosen.length?chosen:all){
  const start=Date.now()
  if(ci)console.log('::group::'+file)
  const {status,signal}=spawnSync(process.execPath,['tests/'+file],{stdio:'inherit'})
  const seconds=((Date.now()-start)/1000).toFixed(0)
  if(ci)console.log('::endgroup::')
  if(status===0)console.log('✔ '+file+' ('+seconds+'s)')
  else{
    failed.push(file)
    console.log((ci?'::error title=Browser test failed::':'✖ ')+file+' failed ('+(signal||'exit '+status)+', '+seconds+'s)')
  }
}
if(failed.length){
  console.log('\n'+failed.length+' browser test'+(failed.length===1?'':'s')+' failed: '+failed.join(', '))
  process.exit(1)
}
console.log('\nAll browser tests passed.')
