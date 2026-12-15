// Pre-recorded lines travel with the standalone game, including trader
// readings in languages that browser speech engines cannot pronounce.
import {common,trades,festivalLines,traderLines,foreignLines,clipId,voices} from './voice-lines.js'

const clips=typeof VOICES==='object'?VOICES:{}
const buffers=new Map()
let audio,current,request=0

function context(){
  audio??=new (globalThis.AudioContext||globalThis.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume()
  return audio
}
async function load(name){
  if(!buffers.has(name))buffers.set(name,(async()=>{
    const bytes=await (await fetch(clips[name])).arrayBuffer()
    return await new Promise((ok,fail)=>context().decodeAudioData(bytes,ok,fail))
  })())
  return buffers.get(name)
}
// A citizen's voice: one of their gender's recorded voices, a slight change of
// pace and a tone colour (a boost or cut somewhere in the vocal range), all
// fixed by the walker's key so they sound the same every time.
function character(k,female){
  const r=n=>(Math.imul(Math.abs(k)+n*7919,2654435761)>>>0)%1000/1000
  const own=Object.keys(voices).filter(v=>v[0]===(female?'f':'m'))
  return {voice:own[Math.floor(r(1)*own.length)],rate:.97+r(2)*.06,tone:700+r(3)*2300,colour:-5+r(4)*10,warmth:2600+r(5)*3400}
}
async function play(name,{rate,tone,colour,warmth}){
  if(!clips[name])return
  try{
    hush()
    const id=request
    const ctx=context(),buffer=await load(name)
    if(id!==request)return
    const node=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),soft=ctx.createBiquadFilter(),gain=ctx.createGain()
    node.buffer=buffer;node.playbackRate.value=rate
    eq.type='peaking';eq.frequency.value=tone;eq.Q.value=1.2;eq.gain.value=colour
    // Some voices are brighter, others duller and huskier.
    soft.type='lowpass';soft.frequency.value=warmth;soft.Q.value=.5
    gain.gain.value=.9
    node.connect(eq).connect(soft).connect(gain).connect(ctx.destination);node.start()
    current=node;node.onended=()=>{if(current===node)current=null}
  }catch{}
}

const spoken=new Map()
// The line a citizen says, fixed per walker until they are selected again.
export function voiceLine(p){return spoken.get(p.k)}

// Always picks a line for the panel; only plays it aloud when audible.
export function speak(p,female,audible=true){
  const pool=[...common,...trades.filter(([re])=>re.test(p.job||'')).flatMap(([,lines])=>lines)]
  // Favour trade lines so a fisherman sounds like a fisherman.
  const own=pool.slice(common.length)
  const foreign=foreignLines[p.tongue]
  const choice=p.origin?traderLines(p.tongue,p.name):festivalLines[p.festival]||(own.length&&Math.random()<.75?own:pool)
  const previous=spoken.get(p.k)
  const line=p.origin?choice[(choice.indexOf(previous)+1)%choice.length]:choice[Math.floor(Math.random()*choice.length)]
  spoken.clear();spoken.set(p.k,line)
  if(audible){
    const who=character(p.k,female)
    play(clipId(line[0])+'-'+(foreign?'trader':who.voice),who)
  }
  return line
}
export function hush(){
  request++
  try{current?.stop()}catch{}
  current=null
}
