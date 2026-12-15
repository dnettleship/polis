// Records every citizen voice line with macOS's Greek voice (Melina) into
// assets/voices, in several distinct voices per gender so citizens sound like
// individuals. Run on a Mac with ffmpeg installed:  npm run voices
// Existing clips are kept, so only new or changed lines are recorded.
// Foreign-language traders are recorded separately (see VOICES.md).
import {execFileSync} from 'node:child_process'
import {mkdirSync,existsSync,readdirSync,rmSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {allLines,clipId,monotonic,voices,foreignLines} from '../src/voice-lines.js'

const out='assets/voices',speaker='Melina',sampleRate=22050
mkdirSync(out,{recursive:true})
const tmp=mkdtempSync(join(tmpdir(),'polis-voices-'))
const wanted=new Set(Object.values(foreignLines).flat().map(([text])=>clipId(text)+'-trader.m4a'))
let made=0
// Trim the silence say leaves at either end.
const trim='silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
const encode=['-hide_banner','-loglevel','error','-y','-ac','1','-ar','24000','-c:a','aac','-b:a','40k']
for(const [greek] of allLines){
  const id=clipId(greek),raws=new Map()
  for(const [name,{pitch,rate,tempo=1}] of Object.entries(voices)){
    const file=join(out,id+'-'+name+'.m4a')
    wanted.add(id+'-'+name+'.m4a')
    if(existsSync(file))continue
    if(!raws.has(rate)){
      const raw=join(tmp,id+'-'+rate+'.aiff')
      execFileSync('say',['-v',speaker,'-r',String(rate),'-o',raw,monotonic(greek)])
      raws.set(rate,raw)
    }
    // Changing the sample rate shifts the pitch; the tempo change restores the
    // speed, then applies any slowing.
    const shift=(pitch===1?'':`,asetrate=${sampleRate}*${pitch},aresample=${sampleRate}`)+(pitch===1&&tempo===1?'':`,atempo=${(tempo/pitch).toFixed(4)}`)
    execFileSync('ffmpeg',['-i',raws.get(rate),'-af',trim+shift,...encode,file])
    made++
  }
}
// Drop clips for lines or voices that no longer exist.
let removed=0
for(const n of readdirSync(out))if(!wanted.has(n)){rmSync(join(out,n));removed++}
rmSync(tmp,{recursive:true,force:true})
console.log(`Voices: ${allLines.length} lines × ${Object.keys(voices).length} voices, ${made} recorded, ${removed} removed`)
