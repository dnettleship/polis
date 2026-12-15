import {build} from 'esbuild'
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs'
import {createServer} from 'node:http'

async function bundle(){
  const result=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020'})
  const data=(path,type)=>'data:'+type+';base64,'+readFileSync(path).toString('base64')
  const art=Object.fromEntries(readdirSync('assets').filter(n=>n.endsWith('.webp')).map(n=>[n.slice(0,-5),data('assets/'+n,'image/webp')]))
  // Citizen voice clips, recorded by scripts/record-voices.mjs.
  const voices=existsSync('assets/voices')?Object.fromEntries(readdirSync('assets/voices').filter(n=>n.endsWith('.m4a')).map(n=>[n.slice(0,-4),data('assets/voices/'+n,'audio/mp4')])):{}
  const css=readFileSync('src/style.css','utf8').replace(/font-file\(([\w-]+),(\d+)\)/g,(_,family,weight)=>'url('+data('node_modules/@fontsource/'+family+'/files/'+family+'-latin-'+weight+'-normal.woff2','font/woff2')+')')
  const licenses=['cinzel','source-sans-3'].map(f=>readFileSync('node_modules/@fontsource/'+f+'/LICENSE','utf8')).join('\n')
  return readFileSync('src/page.html','utf8').replace(/<meta [^>]+id="source-preview">/,'').replace('FAVICON',data('assets/favicon.png','image/png')).replace('<!--css-->',()=>'<style>'+css+'</style>').replace('<!--js-->',()=>
    '<!--\n'+licenses+'\n--><script>const ART='+JSON.stringify(art)+';\nconst VOICES='+JSON.stringify(voices)+';\n'+result.outputFiles[0].text+'</script>')
}
writeFileSync('index.html',await bundle())
console.log('Built standalone index.html')
if(process.argv.includes('--serve')){
  createServer(async(req,res)=>{
    if(req.url!=='/'&&req.url!=='/index.html')return res.writeHead(404).end()
    try {res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'}).end(await bundle())}
    catch(err){console.error(err);res.end('Build failed')}
  }).listen(4173,'127.0.0.1',()=>console.log('Polis at http://127.0.0.1:4173'))
}
