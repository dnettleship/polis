// City sounds. The ambience follows the camera: the sea, gulls, the market,
// workshops, fields and the season, each as loud as it is close to the
// middle of the view and panned to its side of the screen. Short effects mark
// building, trade and danger. Everything is synthesised with Web Audio, so the
// standalone game needs no sound files and no network.
import {land,tile,clamp,foliage} from './world.js'
import {buildings,impacts,size} from './game.js'
import {performance,theatreMix} from './theatre.js'

// What each building adds to the soundscape.
const groups={
  market:{hall:1,market:1.4,stoa:1,warehouse:.6,house:.18,theatre:.5,gymnasium:.5},
  crafts:{kiln:1,yard:1.2,timber:.9},
  quarry:{quarry:1.3},
  mine:{ironMine:1.3,copperMine:1.3},
  smelter:{smelter:1.5},
  pasture:{farm:1,outpost:.4},
  groves:{orchard:.8,vineyard:.9,silphium:.8,granary:.3},
  harbour:{harbour:1.4,fishery:1.2,beacon:.5,pharos:.8},
  fountain:{fountain:1,park:.5,garden:.4}
}
const saturate=x=>1-Math.exp(-x)

// The mix for what is in view. `view` gives the camera centre and a hearing
// radius in view coordinates, and the projection to and from the map.
export function soundscape(g,s,view,{speed=1,vessels=[]}={}){
  const sum={},side={}
  for(const b of g.buildings){
    if(b.buildLeft>0)continue
    const group=Object.keys(groups).find(k=>groups[k][b.type])
    if(!group)continue
    const n=buildings[b.type]?size(b):1,p=view.point(b.i+(n-1)/2,b.j+(n-1)/2)
    const dx=p.x-view.x,w=clamp(1-Math.hypot(dx,p.y-view.y)/view.radius,0,1)*groups[group][b.type]
    if(!w)continue
    sum[group]=(sum[group]||0)+w;side[group]=(side[group]||0)+w*clamp(dx/view.radius,-1,1)
  }
  // Sample the view in a 7 × 7 grid to see how much of it is sea.
  let water=0,waterSide=0
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
    const x=view.x+a*view.radius/3,y=view.y+b*view.radius/3,at=view.unproject(x,y),t=tile(at.x,at.y)
    if(!land(g.region,t.i,t.j)){water++;waterSide+=a/3}
  }
  const sea=water/49,season=g.turn%4,working=speed>0?1:0
  const pan=k=>sum[k]?clamp(side[k]/sum[k],-1,1)*.7:0
  const festival=!!s?.festival,weather=!!s?.weather
  // Ships: the trade ship as it comes, moors and goes, and the fishing boats.
  const boat={sailing:0,moored:0,nets:0},boatSide={sailing:0,moored:0,nets:0}
  let ship=null
  for(const v of vessels){
    const dx=v.x-view.x,w=clamp(1-Math.hypot(dx,v.y-view.y)/view.radius,0,1)*(v.alpha??1)*(v.trade?1:.55)
    if(!w)continue
    const stage=v.stage==='Moored'?'moored':v.stage==='Fishing'?'nets':'sailing'
    boat[stage]+=w;boatSide[stage]+=w*clamp(dx/view.radius,-1,1)
    if(v.trade)ship={stage:v.stage,near:w,pan:clamp(dx/view.radius,-1,1)*.7}
  }
  // Woodland: the trees near the middle of the view.
  let trees=0,treeSide=0
  for(const f of foliage(g.region)){
    if(f.name==='rocks'||f.name==='pots')continue
    const p=view.point(f.i,f.j),dx=p.x-view.x,w=clamp(1-Math.hypot(dx,p.y-view.y)/view.radius,0,1)
    trees+=w;treeSide+=w*clamp(dx/view.radius,-1,1)
  }
  const woods=saturate(trees*.09),woodsPan=trees?clamp(treeSide/trees,-1,1)*.7:0
  const farmland=saturate(((sum.pasture||0)+(sum.groves||0))*1.1),open=(1-sea)*(1-woods*.5)
  const farmSide=(side.pasture||0)+(side.groves||0),farmPan=farmland?clamp(farmSide/(((sum.pasture||0)+(sum.groves||0))||1),-1,1)*.7:0
  const boatPan=k=>boat[k]?clamp(boatSide[k]/boat[k],-1,1)*.7:0
  return {
    sea:sea,seaPan:water?waterSide/water*.6:0,
    gulls:clamp(sea*.5+saturate(sum.harbour||0)*.8,0,1),gullsPan:sum.harbour?pan('harbour'):water?waterSide/water*.6:0,
    market:saturate((sum.market||0)*.8)*(working?1:.35),marketPan:pan('market'),
    crafts:saturate((sum.crafts||0)*.9)*working,craftsPan:pan('crafts'),
    quarry:saturate((sum.quarry||0)*1.1)*working,quarryPan:pan('quarry'),
    mine:saturate((sum.mine||0)*1.1)*working,minePan:pan('mine'),
    // The furnace keeps burning while paused; the smiths stop.
    smelter:saturate((sum.smelter||0)*1.1)*(working?1:.4),smelterPan:pan('smelter'),smiths:saturate((sum.smelter||0)*1.1)*working,smithsPan:pan('smelter'),
    fields:farmland*working,fieldsPan:farmPan,
    // Livestock graze on whatever the speed; the farmhands work with the seasons.
    livestock:saturate((sum.pasture||0)*1.1)*(weather?.4:1),livestockPan:pan('pasture'),
    farmwork:season===3||weather?0:farmland*working,farmworkPan:farmPan,
    bees:season<2&&!weather?saturate((sum.groves||0)*1.3+(sum.fountain||0)*.4):0,beesPan:sum.groves?pan('groves'):pan('fountain'),
    woods:woods,woodsPan,
    doves:season<3&&!weather?woods*.8:0,dovesPan:woodsPan,
    woodpecker:season===0&&!weather?woods:0,woodpeckerPan:woodsPan,
    frogs:season<2&&!weather?saturate((sum.fountain||0)*1.2):0,frogsPan:pan('fountain'),
    crickets:season===2&&!weather?.7*open:season===1&&!weather?.25*open:0,
    hawk:weather?0:open*clamp(view.radius/260-.3,0,1)*.8,
    season,region:g.region,
    fountain:saturate((sum.fountain||0)*1.4),fountainPan:pan('fountain'),
    birds:[.9,.55,.45,.12][season]*(1-sea*.6)*(weather?.2:1),
    cicadas:season===1&&!weather?.9*(1-sea*.7):0,
    wind:clamp([.15,.08,.3,.6][season]+(weather?.6:0),0,1),
    rain:weather?.8:0,
    quay:saturate((sum.harbour||0)*.9),quayPan:pan('harbour'),
    sailing:saturate(boat.sailing*1.4),sailingPan:boatPan('sailing'),
    moored:saturate(boat.moored*1.4)*(working?1:.4),mooredPan:boatPan('moored'),
    nets:saturate(boat.nets*1.4)*working,netsPan:boatPan('nets'),
    ship,
    crowd:festival?Math.max(.25,saturate((sum.market||0)*.8)):0,crowdPan:pan('market'),
    // A play at the theatre: the audience, the actors, laughter and applause.
    ...theatreMix(performance(g,s),view,{speed})
  }
}

let ctx,master,ambient,cave,beds,shipStage,now={},noise,nextEvent={},level=0
export function audioContext(){
  ctx??=new (globalThis.AudioContext||globalThis.webkitAudioContext)()
  if(ctx.state==='suspended')ctx.resume()
  if(!master){
    // A gentle limiter so many sounds at once never clip.
    master=ctx.createDynamicsCompressor()
    master.threshold.value=-14;master.ratio.value=6;master.connect(ctx.destination)
  }
  return ctx
}
export const output=()=>(audioContext(),master)

function buffers(){
  if(noise)return noise
  const make=brown=>{
    const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=b.getChannelData(0)
    let last=0
    for(let k=0;k<d.length;k++){
      const white=Math.random()*2-1
      if(brown){last=(last+.02*white)/1.02;d[k]=last*3.5}else d[k]=white
    }
    return b
  }
  return noise={white:make(false),brown:make(true)}
}
function source(kind='white'){
  const n=ctx.createBufferSource();n.buffer=buffers()[kind];n.loop=true
  // Start each loop at a different place so layers don't line up.
  n.start(ctx.currentTime,Math.random()*2.5)
  return n
}
function filter(type,frequency,Q=1){
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=Q;return f
}
function gain(value=0){const g=ctx.createGain();g.gain.value=value;return g}
function lfo(rate,depth,param){
  const o=ctx.createOscillator(),d=gain(depth);o.frequency.value=rate;o.connect(d).connect(param);o.start();return o
}
function panner(value=0){
  const p=ctx.createStereoPanner?ctx.createStereoPanner():gain(1)
  if(p.pan)p.pan.value=value
  return p
}
// A one-off sound: `out` is where to connect, and it is disconnected later.
function envelope(node,t,peak,attack,length){
  node.gain.setValueAtTime(.0001,t)
  node.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+attack)
  node.gain.exponentialRampToValueAtTime(.0001,t+attack+length)
}
function tone(t,{type='sine',freq,to,peak,attack=.005,length,pan=0,through,dest=ambient||master}){
  const o=ctx.createOscillator(),g=gain(),p=panner(pan)
  o.type=type;o.frequency.setValueAtTime(freq,t)
  if(to)o.frequency.exponentialRampToValueAtTime(to,t+attack+length)
  envelope(g,t,peak,attack,length)
  let chain=o
  for(const f of through||[])chain=chain.connect(f)
  chain.connect(g).connect(p).connect(dest)
  o.start(t);o.stop(t+attack+length+.05)
  return o
}
function burst(t,{kind='white',type='bandpass',freq,Q=1,peak,attack=.003,length,pan=0,to,dest=ambient||master}){
  const n=ctx.createBufferSource(),f=filter(type,freq,Q),g=gain(),p=panner(pan)
  n.buffer=buffers()[kind]
  if(to)f.frequency.exponentialRampToValueAtTime(to,t+attack+length)
  envelope(g,t,peak,attack,length)
  n.connect(f).connect(g).connect(p).connect(dest)
  n.start(t,Math.random()*2);n.stop(t+attack+length+.05)
}

// Continuous layers, built once and faded with the mix.
function makeBeds(){
  ambient=gain(0);ambient.connect(master)
  const bed=(chain,pan)=>{
    const out=gain(0),p=panner(pan)
    chain.connect(out).connect(p).connect(ambient)
    return {out,p}
  }
  // Sea: low surf that swells and draws back.
  const surf=filter('lowpass',520,.6),swell=gain(.6)
  source('brown').connect(surf).connect(swell)
  lfo(.085,.25,swell.gain);lfo(.13,.15,swell.gain)
  const hiss=filter('bandpass',1400,.5),hissSwell=gain(.25)
  source().connect(hiss).connect(hissSwell);lfo(.085,.2,hissSwell.gain)
  const seaMix=gain(1);swell.connect(seaMix);hissSwell.connect(seaMix)
  // Wind: a band of noise that wanders in pitch.
  const gust=filter('bandpass',480,.8),gustSwell=gain(.6)
  lfo(.06,220,gust.frequency);lfo(.11,.35,gustSwell.gain)
  source().connect(gust).connect(gustSwell)
  // Rain: a soft high hiss.
  const rain=filter('highpass',2200,.5)
  source().connect(rain)
  // Cicadas: a buzzing band, pulsing in waves.
  const buzz=filter('bandpass',5200,7),pulse=gain(.5),wave=gain(.6)
  source().connect(buzz).connect(pulse).connect(wave)
  lfo(38,.5,pulse.gain);lfo(.23,.4,wave.gain)
  // Fountain: trickling water.
  const trickle=filter('bandpass',2600,1.2),ripple=gain(.6)
  lfo(4.3,.3,ripple.gain);lfo(.7,700,trickle.frequency)
  source().connect(trickle).connect(ripple)
  // Market: the low hum of a crowd under the separate voices.
  const hum=filter('bandpass',620,1.1),humSwell=gain(.7)
  lfo(.4,.25,humSwell.gain)
  source('brown').connect(filter('lowpass',1800)).connect(hum).connect(humSwell)
  // Theatre audience: a softer, lower murmur of people taking their seats.
  const chatter=filter('bandpass',480,1.2),chatterSwell=gain(.6)
  lfo(.29,.3,chatterSwell.gain)
  source('brown').connect(filter('lowpass',1500)).connect(chatter).connect(chatterSwell)
  // Crowd: a festival roar that rises and falls.
  const roar=filter('bandpass',900,.9),roarSwell=gain(.55)
  lfo(.17,.35,roarSwell.gain)
  source().connect(roar).connect(roarSwell)
  // Smelter: the furnace roars and the bellows breathe.
  const fire=filter('lowpass',320,.7),blast=gain(.7)
  source('brown').connect(fire).connect(blast)
  const breath=filter('bandpass',900,.8),bellows=gain(0)
  source().connect(breath).connect(bellows).connect(blast)
  bellows.gain.value=.12;lfo(.45,.12,bellows.gain)
  // Mines: a short echo, as if from the galleries underground.
  cave=gain(1);cave.connect(ambient)
  const delay=ctx.createDelay(1),feedback=gain(.38),dull=filter('lowpass',1400)
  delay.delayTime.value=.17;cave.connect(delay).connect(dull).connect(feedback).connect(delay);dull.connect(ambient)
  // Quay: water slapping against the stones and hulls.
  const lap=filter('lowpass',700,.8),slap=gain(.5)
  lfo(1.3,.25,slap.gain);lfo(.55,.2,slap.gain)
  source('brown').connect(lap).connect(slap)
  const gurgle=filter('bandpass',420,3),bubble=gain(.3)
  lfo(2.1,.25,bubble.gain);lfo(.9,120,gurgle.frequency)
  source().connect(gurgle).connect(bubble).connect(slap)
  // A ship under way: water rushing past the bow.
  const bow=filter('bandpass',850,.7),rush=gain(.65)
  lfo(.6,.3,rush.gain)
  source().connect(bow).connect(rush)
  // Bees: a drone of wings around the groves and gardens.
  const hive=gain(1),bloom=filter('bandpass',480,1.5),hum2=gain(.6)
  for(const f of [216,223,231,244]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;lfo(3+Math.random()*4,6,o.frequency);o.connect(hive);o.start()}
  hive.gain.value=.25;hive.connect(bloom).connect(hum2);lfo(.21,.35,hum2.gain)
  // Woodland: leaves rustling in the breeze.
  const leaves=filter('highpass',2800,.6),rustle=gain(.5)
  lfo(.19,.3,rustle.gain);lfo(.47,.15,rustle.gain)
  source().connect(leaves).connect(rustle)
  beds={
    bees:{...bed(hum2,0),loud:.05},woods:{...bed(rustle,0),loud:.05},
    quay:{...bed(slap,0),loud:.2},sailing:{...bed(rush,0),loud:.09},
    smelter:{...bed(blast,0),loud:.16},
    sea:{...bed(seaMix,0),loud:.34},wind:{...bed(gustSwell,0),loud:.12},rain:{...bed(rain,0),loud:.06},
    cicadas:{...bed(wave,0),loud:.05},fountain:{...bed(ripple,0),loud:.06},
    market:{...bed(humSwell,0),loud:.12},crowd:{...bed(roarSwell,0),loud:.12},
    murmur:{...bed(chatterSwell,0),loud:.14}
  }
}

// Occasional sounds: how often each happens at full strength, per second.
const events={
  gulls:{rate:.16,play:(t,pan)=>{
    const base=1500+Math.random()*500,n=1+Math.floor(Math.random()*3)
    for(let k=0;k<n;k++){
      const at=t+k*(.22+Math.random()*.1),bp=filter('bandpass',base*1.2,2)
      tone(at,{type:'triangle',freq:base*(1-k*.05),to:base*.62,peak:.045,attack:.04,length:.24+Math.random()*.1,pan,through:[bp]})
    }
  }},
  market:{rate:3.2,play:(t,pan)=>{
    // A voice: a buzzing tone shaped by a vowel, rising or falling.
    const pitch=95+Math.random()*150,length=.18+Math.random()*.45
    const vowel=filter('bandpass',[650,950,1300,420,780][Math.floor(Math.random()*5)],6)
    tone(t,{type:'sawtooth',freq:pitch,to:pitch*(.8+Math.random()*.4),peak:.028,attack:.05,length,pan:pan+(Math.random()-.5)*.6,through:[vowel,filter('lowpass',2200)]})
  }},
  crafts:{rate:.7,play:(t,pan)=>{
    // A hammer on metal or a chisel on stone, struck two or three times.
    const metal=Math.random()<.55,base=metal?900+Math.random()*500:0
    const strikes=2+Math.floor(Math.random()*2)
    for(let k=0;k<strikes;k++){
      const at=t+k*(.34+Math.random()*.08)
      if(metal)for(const [m,amp] of [[1,.05],[2.76,.026],[5.4,.012]])tone(at,{freq:base*m,peak:amp,attack:.002,length:.35/m+.06,pan})
      else burst(at,{freq:1800+Math.random()*1200,Q:3,peak:.09,length:.06,pan})
      burst(at,{freq:metal?3200:500,Q:1,peak:metal?.02:.06,length:.03,pan})
    }
  }},
  quarry:{rate:.6,play:(t,pan)=>{
    if(Math.random()<.82){
      // Chisels ticking on marble.
      const n=3+Math.floor(Math.random()*4),gap=.16+Math.random()*.08
      for(let k=0;k<n;k++){
        const at=t+k*gap+Math.random()*.02
        burst(at,{freq:2600+Math.random()*1400,Q:5,peak:.08,length:.035,pan})
        tone(at,{freq:3400+Math.random()*900,peak:.012,length:.05,pan})
      }
    }else{
      // A block splits and rubble tumbles down the face.
      burst(t,{type:'highpass',freq:900,Q:.7,peak:.12,length:.08,pan})
      burst(t+.02,{kind:'brown',type:'lowpass',freq:260,peak:.32,length:.3,pan})
      for(let k=0;k<9;k++)burst(t+.15+k*.07+Math.random()*.05,{freq:500+Math.random()*1300,Q:3,peak:.07*(1-k/11),length:.05,pan:pan+(Math.random()-.5)*.2})
    }
  }},
  mine:{rate:.65,play:(t,pan)=>{
    if(Math.random()<.7){
      // Picks striking rock, echoing out of the shaft.
      const n=2+Math.floor(Math.random()*3)
      for(let k=0;k<n;k++){
        const at=t+k*(.55+Math.random()*.15)
        burst(at,{freq:700+Math.random()*300,Q:4,peak:.13,length:.06,pan,dest:cave})
        burst(at,{kind:'brown',type:'lowpass',freq:180,peak:.16,length:.1,pan,dest:cave})
      }
    }else{
      // An ore cart rumbles out on wooden rails.
      burst(t,{kind:'brown',type:'lowpass',freq:150,to:110,peak:.2,attack:.4,length:1.6,pan,dest:cave})
      for(let k=0;k<6;k++)burst(t+.3+k*.24,{freq:1100,Q:6,peak:.035,length:.03,pan,dest:cave})
    }
  }},
  smiths:{rate:.9,play:(t,pan)=>{
    const r=Math.random()
    if(r<.45){
      // Hammer on the anvil, ringing on.
      const base=1250+Math.random()*250
      for(let k=0;k<2+Math.floor(Math.random()*3);k++){
        const at=t+k*.42
        for(const [m,amp,len] of [[1,.05,.9],[2.71,.03,.5],[5.2,.012,.25]])tone(at,{freq:base*m,peak:amp,length:len,pan})
        burst(at,{freq:2400,Q:1,peak:.03,length:.02,pan})
      }
    }else if(r<.9){
      // Charcoal crackling in the furnace.
      for(let k=0;k<4+Math.floor(Math.random()*6);k++)burst(t+Math.random()*.9,{type:'highpass',freq:2500+Math.random()*2500,Q:.7,peak:.04+Math.random()*.04,length:.012,pan:pan+(Math.random()-.5)*.3})
    }else{
      // Hot metal quenched in water.
      burst(t,{type:'highpass',freq:3000,to:5000,Q:.5,peak:.05,attack:.02,length:1.1,pan})
    }
  }},
  quay:{rate:.45,play:(t,pan)=>{
    const r=Math.random()
    if(r<.5)creak(t,pan)
    else if(r<.8){
      // Rigging tapping on a mast.
      for(let k=0;k<2+Math.floor(Math.random()*3);k++)tone(t+k*(.25+Math.random()*.3),{freq:1700+Math.random()*500,peak:.014,length:.12,pan})
    }else amphora(t,pan)
  }},
  moored:{rate:.6,play:(t,pan)=>{
    const r=Math.random()
    if(r<.35)amphora(t,pan)
    else if(r<.65)call(t,pan)
    else creak(t,pan)
  }},
  sailing:{rate:.55,play:(t,pan)=>{
    if(Math.random()<.6){
      // Oars dip and pull, two or three strokes at a time.
      for(let k=0;k<2+Math.floor(Math.random()*2);k++){
        const at=t+k*1.1
        burst(at,{freq:400,Q:4,peak:.06,length:.05,pan})
        burst(at+.06,{freq:1500,to:500,Q:1.2,peak:.09,attack:.02,length:.35,pan})
      }
    }else{
      // The sail fills and flaps.
      for(let k=0;k<3+Math.floor(Math.random()*3);k++)burst(t+k*.11+Math.random()*.04,{kind:'brown',type:'lowpass',freq:600,peak:.18,length:.07,pan})
      creak(t+.5,pan)
    }
  }},
  nets:{rate:.3,play:(t,pan)=>{
    if(Math.random()<.65){
      // A net cast or hauled, with the catch thrashing.
      burst(t,{freq:1100,to:400,Q:.9,peak:.12,attack:.03,length:.45,pan})
      for(let k=0;k<5;k++)burst(t+.5+k*.09+Math.random()*.06,{freq:1800+Math.random()*1500,Q:2,peak:.03,length:.04,pan})
    }else call(t,pan)
  }},
  fields:{rate:.22,play:(t,pan)=>{
    // Goat bells drifting across a pasture.
    const base=1900+Math.random()*900
    for(let k=0;k<2+Math.floor(Math.random()*4);k++){
      const at=t+k*(.18+Math.random()*.25)
      tone(at,{freq:base,peak:.022,length:.4,pan});tone(at,{freq:base*2.4,peak:.009,length:.22,pan})
    }
  }},
  livestock:{rate:.2,play:(t,pan)=>{
    const r=Math.random()
    if(r<.55){
      // A sheep or goat bleats.
      const pitch=300+Math.random()*180,length=.5+Math.random()*.3
      const o=tone(t,{type:'sawtooth',freq:pitch,to:pitch*.92,peak:.03,attack:.05,length,pan,through:[filter('bandpass',1100,3),filter('lowpass',2600)]})
      const shake=ctx.createOscillator(),depth=gain(pitch*.06)
      shake.frequency.value=7+Math.random()*3;shake.connect(depth).connect(o.frequency);shake.start(t);shake.stop(t+length+.1)
    }else if(r<.8){
      // An ox lows.
      tone(t,{type:'sawtooth',freq:95+Math.random()*20,to:80,peak:.05,attack:.3,length:1.2,pan,through:[filter('lowpass',500,2)]})
    }else if(r<.92){
      // A cockerel crows.
      for(const [at,f,len] of [[0,520,.12],[.14,640,.14],[.3,700,.45]])tone(t+at,{type:'square',freq:f,to:f*.85,peak:.012,attack:.03,length:len,pan,through:[filter('bandpass',1400,2)]})
    }else{
      // A donkey brays.
      for(let k=0;k<3;k++){
        tone(t+k*.6,{type:'sawtooth',freq:520,to:300,peak:.03,attack:.05,length:.28,pan,through:[filter('bandpass',1200,2)]})
        tone(t+k*.6+.3,{type:'sawtooth',freq:140,to:180,peak:.03,attack:.05,length:.25,pan,through:[filter('bandpass',600,2)]})
      }
    }
  }},
  farmwork:{rate:.35,play:(t,pan)=>{
    switch(now.season){
      case 0:
        // Spring ploughing: the share through the soil and the ploughman's call.
        burst(t,{kind:'brown',type:'bandpass',freq:500,Q:1,peak:.12,attack:.3,length:1.2,pan})
        if(Math.random()<.4)call(t+.4,pan)
        break
      case 1:
        // Summer harvest: sickles swish through the wheat.
        for(let k=0;k<3+Math.floor(Math.random()*3);k++)burst(t+k*.55,{type:'highpass',freq:3500,to:6000,Q:.7,peak:.05,attack:.08,length:.22,pan})
        break
      default:
        // Autumn: sticks beating the olive trees, or grapes trodden in the press.
        if(Math.random()<.55)for(let k=0;k<4+Math.floor(Math.random()*4);k++){
          const at=t+k*(.2+Math.random()*.12)
          burst(at,{freq:900+Math.random()*500,Q:5,peak:.08,length:.04,pan})
          burst(at+.03,{type:'highpass',freq:3000,peak:.02,attack:.02,length:.2,pan})
        }
        else for(let k=0;k<6;k++)burst(t+k*.32,{kind:'brown',type:'bandpass',freq:350,Q:2,peak:.14,attack:.02,length:.18,pan})
    }
  }},
  doves:{rate:.12,play:(t,pan)=>{
    // A turtle dove purrs its soft song.
    for(let k=0;k<3;k++){
      const at=t+k*.7
      tone(at,{freq:520,to:470,peak:.02,attack:.08,length:.25,pan,through:[filter('lowpass',900)]})
      tone(at+.3,{freq:480,to:440,peak:.017,attack:.06,length:.22,pan,through:[filter('lowpass',900)]})
    }
  }},
  woodpecker:{rate:.07,play:(t,pan)=>{
    for(let k=0;k<12;k++)burst(t+k*.055,{freq:1300,Q:6,peak:.06*(1-k/16),length:.02,pan})
    if(Math.random()<.5)for(const [at,f] of [[1,700],[1.35,560]])tone(t+at,{freq:f,peak:.02,attack:.04,length:.25,pan,through:[filter('lowpass',1200)]})
  }},
  frogs:{rate:.5,play:(t,pan)=>{
    // Frogs croak in the fountain basins and garden pools.
    const pitch=120+Math.random()*80
    for(let k=0;k<2+Math.floor(Math.random()*4);k++)tone(t+k*.18,{type:'square',freq:pitch,peak:.012,attack:.01,length:.09,pan:pan+(Math.random()-.5)*.3,through:[filter('bandpass',650,4)]})
  }},
  crickets:{rate:.9,play:t=>{
    const pan=(Math.random()-.5)*1.4,f=4200+Math.random()*900
    for(let k=0;k<3+Math.floor(Math.random()*3);k++)for(let p=0;p<3;p++)tone(t+k*.35+p*.025,{freq:f,peak:.008,attack:.003,length:.015,pan})
  }},
  hawk:{rate:.05,play:t=>{
    // A hawk cries high over open country.
    const pan=(Math.random()-.5)*1.2
    for(let k=0;k<2+Math.floor(Math.random()*2);k++)tone(t+k*.5,{type:'triangle',freq:2600,to:1900,peak:.025,attack:.05,length:.4,pan,through:[filter('bandpass',2300,3)]})
  }},
  birds:{rate:.35,play:t=>{
    const pan=(Math.random()-.5)*1.4,r=Math.random()
    if(now.region==='cimmeria'&&r<.5){
      // A skylark pours out a long warbling song over the steppe.
      for(let k=0;k<18;k++)tone(t+k*.07,{freq:3000+Math.random()*2200,peak:.011,attack:.005,length:.05,pan:pan*.5})
      return
    }
    if(now.region!=='cyrene'&&now.season<2&&r<.35){
      // Swallows twitter as they swoop over the rooftops.
      for(let k=0;k<6+Math.floor(Math.random()*5);k++)tone(t+k*.05,{type:'triangle',freq:4500+Math.random()*1800,to:3800,peak:.009,attack:.004,length:.04,pan:pan+k*.04})
      return
    }
    if(now.season===0&&r>.93){
      // A cuckoo, far off in the woods.
      for(const [at,f] of [[0,740],[.35,600],[1.4,740],[1.75,600]])tone(t+at,{freq:f,peak:.02,attack:.03,length:.25,pan,through:[filter('lowpass',1100)]})
      return
    }
    const base=2800+Math.random()*2200
    for(let k=0;k<2+Math.floor(Math.random()*5);k++){
      const at=t+k*(.09+Math.random()*.07),up=Math.random()<.5
      tone(at,{freq:base*(up?.8:1.2),to:base*(up?1.25:.75),peak:.016,attack:.01,length:.06+Math.random()*.05,pan})
    }
  }},
  stage:{rate:.75,play:(t,pan)=>{
    if(Math.random()<.62){
      // An actor declaims through a mask: a strong voice with a ringing vowel.
      const pitch=110+Math.random()*90,words=2+Math.floor(Math.random()*4)
      for(let k=0;k<words;k++){
        const at=t+k*(.26+Math.random()*.12),f=pitch*(1+(Math.random()-.4)*.25)
        const vowel=filter('bandpass',[700,1100,500,850][Math.floor(Math.random()*4)],5)
        tone(at,{type:'sawtooth',freq:f,to:f*(k===words-1?.82:1.05),peak:.034,attack:.04,length:.18+Math.random()*.14,pan,through:[vowel,filter('lowpass',2400)]})
      }
    }else{
      // The lyre and aulos accompany the chorus.
      const scale=[220,247,262,294,330,349,392],start=Math.floor(Math.random()*3)
      for(let k=0;k<5;k++){
        const freq=scale[clamp(start+k+Math.floor(Math.random()*2),0,scale.length-1)],at=t+k*.3
        tone(at,{type:'triangle',freq:freq*2,peak:.03,attack:.004,length:.5,pan:pan-.15})
        tone(at,{type:'triangle',freq:freq*4,peak:.008,attack:.004,length:.25,pan:pan-.15})
        if(k%2===0)tone(at,{type:'sawtooth',freq,peak:.016,attack:.06,length:.5,pan:pan+.15,through:[filter('bandpass',freq*3,1.4),filter('lowpass',2200)]})
      }
    }
  }},
  laughter:{rate:2.2,play:(t,pan)=>{
    // A ripple of laughter: several voices, each a run of short "ha"s.
    for(let v=0;v<4;v++){
      const pitch=140+Math.random()*180,start=t+Math.random()*.25,count=3+Math.floor(Math.random()*4)
      for(let k=0;k<count;k++){
        const at=start+k*(.13+Math.random()*.03),vowel=filter('bandpass',800+Math.random()*400,4)
        tone(at,{type:'sawtooth',freq:pitch*(1-k*.03),peak:.022*(1-k/(count+2)),attack:.015,length:.08,pan:pan+(Math.random()-.5)*.5,through:[vowel,filter('lowpass',2600)]})
        burst(at,{freq:1600,Q:1,peak:.012,length:.04,pan})
      }
    }
  }},
  applause:{rate:6,play:(t,pan)=>{
    // A spatter of hands clapping all over the seats.
    for(let k=0;k<14;k++)burst(t+Math.random()*.35,{freq:1100+Math.random()*1500,Q:1.2,peak:.03+Math.random()*.035,length:.018+Math.random()*.015,pan:pan+(Math.random()-.5)*.9})
  }},
  crowd:{rate:.18,play:(t,pan)=>{
    // An aulos phrase over the festival crowd.
    const scale=[294,330,349,392,440,466,523],start=Math.floor(Math.random()*4)
    for(let k=0;k<4+Math.floor(Math.random()*3);k++){
      const freq=scale[clamp(start+Math.floor(Math.random()*4)-1,0,scale.length-1)],at=t+k*.24
      tone(at,{type:'sawtooth',freq,peak:.02,attack:.03,length:.22,pan,through:[filter('bandpass',freq*3,1.4),filter('lowpass',2600)]})
    }
  }}
}

// Old timbers and taut ropes groaning.
function creak(t,pan){
  const pitch=70+Math.random()*80,length=.3+Math.random()*.5
  const body=filter('bandpass',500+Math.random()*500,9)
  const o=tone(t,{type:'sawtooth',freq:pitch,to:pitch*(.8+Math.random()*.5),peak:.035,attack:.12,length,pan,through:[body]})
  const wobble=ctx.createOscillator(),depth=gain(pitch*.15)
  wobble.frequency.value=9+Math.random()*12
  wobble.connect(depth).connect(o.frequency);wobble.start(t);wobble.stop(t+.12+length+.05)
}
// An amphora set down on stone or a deck.
function amphora(t,pan){
  burst(t,{kind:'brown',type:'lowpass',freq:260,peak:.2,length:.12,pan})
  tone(t,{freq:520+Math.random()*180,peak:.03,length:.18,pan})
}
// A sailor or porter calls out.
function call(t,pan){
  const pitch=150+Math.random()*90,length=.35+Math.random()*.35
  tone(t,{type:'sawtooth',freq:pitch,to:pitch*(Math.random()<.5?1.3:.8),peak:.03,attack:.06,length,pan,through:[filter('bandpass',[700,900,1150][Math.floor(Math.random()*3)],5),filter('lowpass',2200)]})
}

// Set the ambience for this moment. `mix` comes from soundscape(); pass null
// to fade everything out. Call it every frame; it schedules its own events.
export function ambience(mix,dt=0,volume=1){
  if(!mix&&!beds)return
  if(mix&&globalThis.navigator?.userActivation?.hasBeenActive===false)return
  try{
    audioContext()
    if(!beds)makeBeds()
    const t=ctx.currentTime,target=mix?volume:0
    if(target!==level){ambient.gain.setTargetAtTime(target*.9,t,target>level?.8:.04);level=target}
    if(!mix)return
    for(const [k,b] of Object.entries(beds)){
      b.out.gain.setTargetAtTime((mix[k]||0)*b.loud,t,1.2)
      if(b.p.pan)b.p.pan.setTargetAtTime(mix[k+'Pan']||0,t,1.2)
    }
    // The trade ship ties up or casts off.
    const stage=mix.ship?.stage
    if(stage&&shipStage&&stage!==shipStage&&mix.ship.near>.05){
      const {pan,near}=mix.ship,v=Math.min(1,near*1.6)
      if(stage==='Moored'){
        burst(t+.05,{freq:900,to:300,Q:1,peak:.12*v,attack:.02,length:.5,pan})
        burst(t+.6,{kind:'brown',type:'lowpass',freq:180,peak:.3*v,length:.25,pan})
        call(t+.9,pan);creak(t+1.2,pan)
      }else if(stage==='Departing'){
        call(t+.05,pan)
        burst(t+.5,{freq:1400,to:450,Q:1.2,peak:.1*v,attack:.02,length:.4,pan})
      }
    }
    shipStage=stage
    now=mix
    for(const [k,e] of Object.entries(events)){
      const strength=mix[k]||0
      if(strength<.03)continue
      nextEvent[k]??=t+Math.random()*2
      if(t>=nextEvent[k]){
        e.play(t+.02,mix[k+'Pan']||0)
        // Irregular gaps, shorter when the source is close.
        nextEvent[k]=t+(.3+Math.random()*1.4)/(e.rate*strength)
      }
    }
  }catch{}
}

// Short effects for things the player does or that happen to the city.
export function effect(name){
  try{
    audioContext()
    const t=ctx.currentTime+.01
    switch(name){
      case 'build':
        // A beam set down, then mallets on wood.
        tone(t,{freq:140,to:52,peak:.22,attack:.004,length:.28,dest:master})
        burst(t,{kind:'brown',type:'lowpass',freq:420,peak:.3,length:.22,dest:master})
        for(let k=0;k<3;k++)burst(t+.16+k*.13,{freq:700+k*90,Q:5,peak:.14,length:.07,pan:(k-1)*.15,dest:master})
        break
      case 'road':
        // Gravel tipped and raked.
        for(let k=0;k<5;k++)burst(t+k*.045+Math.random()*.02,{type:'highpass',freq:1600+Math.random()*1800,Q:.7,peak:.07,length:.05+Math.random()*.05,pan:(Math.random()-.5)*.4,dest:master})
        burst(t,{kind:'brown',type:'lowpass',freq:300,peak:.12,length:.18,dest:master})
        break
      case 'demolish':
        // Masonry falls and rubble settles.
        tone(t,{freq:90,to:38,peak:.26,attack:.01,length:.5,dest:master})
        burst(t,{kind:'brown',type:'lowpass',freq:600,to:180,peak:.36,attack:.02,length:.7,dest:master})
        for(let k=0;k<7;k++)burst(t+.12+k*.07+Math.random()*.06,{freq:900+Math.random()*1600,Q:2,peak:.06,length:.05,pan:(Math.random()-.5)*.6,dest:master})
        break
      case 'coins':
        // Drachmas counted onto a table.
        for(let k=0;k<4;k++){
          const at=t+k*.075+Math.random()*.03,f=2900+Math.random()*1300
          tone(at,{freq:f,peak:.05,length:.16,pan:(Math.random()-.5)*.5,dest:master})
          tone(at,{freq:f*1.51,peak:.025,length:.1,dest:master})
        }
        break
      case 'horn':
        // A bronze salpinx sounds the alarm, twice.
        for(const [at,f] of [[0,233],[.75,233],[1.15,311]]){
          tone(t+at,{type:'sawtooth',freq:f*.94,to:f,peak:.09,attack:.08,length:at>1?.9:.45,through:[filter('lowpass',1500,1.5)],dest:master})
        }
        break
      case 'rumble':
        // The ground shakes, or a storm rolls in.
        burst(t,{kind:'brown',type:'lowpass',freq:140,peak:.5,attack:.6,length:2.6,dest:master})
        tone(t,{freq:46,to:32,peak:.14,attack:.5,length:2.2,dest:master})
        break
      case 'cheer':
        // The crowd in the Agora cheers.
        burst(t,{freq:950,Q:.8,peak:.16,attack:.25,length:1.6,dest:master})
        burst(t+.1,{freq:1900,Q:1.4,peak:.05,attack:.3,length:1.2,dest:master})
        break
    }
  }catch{}
}

// Battle sounds follow the battle window's animation: marching feet during the
// advance, a whistling volley and shields struck at each impact, bronze on
// bronze and war cries in close combat, a thud as each soldier falls, then a
// call for victory or defeat. Pass the frame from battleFrame(), or null when
// the battle window is closed.
let field=null,fray
function battleBed(){
  if(fray)return fray
  const shout=filter('bandpass',720,.9),swell=gain(.6),out=gain(0)
  lfo(.31,.3,swell.gain);lfo(.07,160,shout.frequency)
  source().connect(shout).connect(swell).connect(out).connect(master)
  return fray=out
}
const fallen=l=>l?(l.hoplite||0)+(l.peltast||0)+(l.cavalry||0)+(l.raiders||0):0
export function battleSounds(frame,paused){
  if(!frame){
    if(fray)fray.gain.setTargetAtTime(0,ctx.currentTime,.05)
    field=null;return
  }
  try{
    audioContext()
    const t=ctx.currentTime+.01,{f,kind,actors,allies}=frame
    const prev=field?.kind===kind?field:{f,kind,dead:fallen(frame.losses),next:{}}
    const engaged=paused?0:actors.filter(a=>a.engaged).length
    const marching=paused?0:actors.filter(a=>a.move).length
    battleBed().gain.setTargetAtTime(engaged?.1:marching&&kind==='attack'?.025:0,t,engaged?.4:.15)
    const due=(k,gap)=>{if(t<(prev.next[k]??0))return false;prev.next[k]=t+gap;return true}
    if(kind==='attack'&&!paused){
      // Feet and shields on the march.
      if(marching&&!engaged&&due('march',.42)){
        burst(t,{kind:'brown',type:'lowpass',freq:240,peak:.2,length:.12})
        burst(t+.05,{freq:1300,Q:4,peak:.025,length:.05,pan:(Math.random()-.5)*.6})
      }
      for(const impact of impacts){
        // Javelins and arrows fly, then strike shields.
        if(prev.f<impact-.11&&f>=impact-.11&&allies){
          for(let k=0;k<5;k++)burst(t+k*.05,{freq:1800,to:700,Q:3,peak:.05,attack:.15,length:.35,pan:k%2?.4:-.4})
        }
        if(prev.f<impact&&f>=impact&&allies){
          for(let k=0;k<6;k++){
            const at=t+k*.04+Math.random()*.05
            burst(at,{freq:350+Math.random()*250,Q:4,peak:.16,length:.08,pan:(Math.random()-.5)*.8})
          }
        }
      }
      // Close combat: blades and spears on bronze, shields clashing.
      if(engaged&&due('clash',(.16+Math.random()*.3)/Math.min(3,1+engaged/4))){
        const pan=(Math.random()-.5)*.8
        if(Math.random()<.6){
          const base=1100+Math.random()*900
          for(const [m,amp] of [[1,.05],[2.4,.03],[4.1,.015]])tone(t,{freq:base*m,peak:amp,length:.25/m+.05,pan,dest:master})
        }
        burst(t,{freq:420+Math.random()*300,Q:3,peak:.12,length:.07,pan,dest:master})
      }
      // A war cry from one side or the other.
      if(engaged&&due('cry',1.2+Math.random()*1.6)){
        const pitch=140+Math.random()*90,pan=Math.random()<.5?-.5:.5
        tone(t,{type:'sawtooth',freq:pitch,to:pitch*1.35,peak:.03,attack:.12,length:.5,pan,through:[filter('bandpass',800,3),filter('lowpass',2200)],dest:master})
      }
    }
    // A soldier falls.
    const dead=fallen(frame.losses)
    if(dead>prev.dead&&!paused){
      const n=Math.min(4,dead-prev.dead)
      for(let k=0;k<n;k++){
        const at=t+k*.09+Math.random()*.05
        burst(at,{kind:'brown',type:'lowpass',freq:200,peak:.28,length:.2,pan:(Math.random()-.5)*.8,dest:master})
        burst(at,{freq:900,Q:2,peak:.04,length:.06,dest:master})
      }
    }
    // The end of the fight.
    if(field&&field.kind==='attack'&&kind!=='attack'){
      if(kind==='victory'){
        effect('cheer')
        for(const [at,fq] of [[.2,262],[.45,330],[.7,392]])tone(t+at,{type:'sawtooth',freq:fq,peak:.07,attack:.05,length:at>.6?.8:.22,through:[filter('lowpass',1500,1.5)],dest:master})
      }else{
        for(const [at,fq] of [[.1,233],[.6,196]])tone(t+at,{type:'sawtooth',freq:fq,to:fq*.9,peak:.07,attack:.08,length:.6,through:[filter('lowpass',1100,1.5)],dest:master})
      }
    }
    field={...prev,f,kind,dead}
  }catch{}
}
