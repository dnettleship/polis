import {clamp} from './world.js'
import {bands,seasonLength,raiderCount,raiderRoles,raidResult,raidProgress,impacts,volleyLossesAt,militiaSize} from './game.js'
import {figure,glint,missile,raiderModels,cavalryModel} from './battle-art.js'

// Derive all animation timing from saved simulation time. Pausing and reloading
// leave the two formations at the same stage of their encounter.
const progress=x=>clamp(x,0,1)
const amount=(t,a,b)=>progress((t-a)/(b-a))
const mix=(a,b,f)=>a+(b-a)*f
function between(a,b,f){return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)}}
export function phase(g){
  const m=g.militia,result=m.outcome
  if(m.attacking)return {kind:'attack',f:progress(raidProgress(g))}
  if(!result)return null
  const f=g.turn-result.turn+(g.progress-result.progress)/seasonLength
  return f>=0&&f<1?{kind:result.kind,f}:null
}
export function ignite(b,g){
  if(!b.burned||b.quake||g.turn!==b.burned)return 0
  const start=.12+Math.abs(b.i*13+b.j*11)%13*.005
  return progress((g.progress/seasonLength-start)/.06)
}
function disc(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()
}
function blaze(c,o,g,art,t){
  const f=ignite(o.b,g)
  if(!f)return
  const w=o.w
  c.save()
  for(let k=0;k<12;k++){
    const p=(k*.583+t*.34)%1
    const x=o.x+w*(.17*p+.07*Math.cos(k+6*p))
    const y=o.y-w*(.35+p*.72)
    c.globalAlpha=f*(1-p)*.35
    disc(c,x,y,w*(.048+p*.135),w*(.05+.11*p),'#302821')
  }
  c.globalAlpha=f;c.shadowColor='#ff7910';c.shadowBlur=14
  for(let k=-1;k<=1;k++){
    const h=w*(.6-.15*Math.abs(k)+.072*Math.sin(o.x+t*10+k*4))
    const x=o.x+.19*w*k
    c.drawImage(art.fire,x-w*.165,o.y-h-w*.1,w*.33,h)
  }
  c.restore()
}
// These coordinates belong to the 2:1 field paintings. The skyline occupies
// the top quarter. Neither layout nor movement depends on the city camera.
const field={x:160,y:102}
export const retreatDuration=seasonLength*.32
function ease(p){return p*p*(3-2*p)}
function rank(i,n,width=6){
  const col=Math.floor(i/width)
  return {col,row:i%width-(Math.min(width,n-col*width)-1)/2}
}

// Each side has at most 18 painted figures. Scale each unit type separately,
// keeping a surviving representative when a large contingent is reduced.
function ranks(m,band,models,sponsors){
  const units=[],first=volleyLossesAt(m.volley,impacts[0])
  function group(key,unit,kit,total,count,place,ranged=false,offset=0){
    if(!count)return
    const casualties=n=>{
      const lost=clamp((n||0)-offset,0,total)
      if(!lost||lost===total)return lost?count:0
      return Math.min(count-1,Math.max(1,Math.round(count*lost/total)))
    }
    const wave1=casualties(first[key]),wave2=casualties(m.volley?.[key]),fallen=casualties(m.losses?.[key])
    for(let i=0;i<count;i++){
      const order=(i+Math.floor(count/2))%count
      const hit=order<wave1?impacts[0]:order<wave2?impacts[1]:Infinity
      units.push({unit,kit,ranged,local:key!=='raiders',k:units.length,hit,fallen:order<fallen,...place(i)})
      // Losses remove the last sponsors first. Keep surviving riders in their own colours.
      if(key==='cavalry'&&sponsors?.[total-1-Math.floor(order*total/count)]?.startsWith('stables:'))
        units.at(-1).citizenRider=true
    }
  }
  const total=m.hoplite+m.peltast,horse=m.cavalry||0
  const riderLimit=18-Number(m.hoplite>0)-Number(m.peltast>0)
  const riders=horse?clamp(Math.round(18*horse/(total+horse)),1,Math.min(horse,riderLimit)):0
  const allies=Math.min(18-riders,total)
  const blue=m.hoplite&&m.peltast?clamp(Math.round(m.hoplite*allies/total),1,allies-1):Math.min(allies,m.hoplite)
  const light=allies-blue,red=Math.min(18,m.raiders)
  const front=Math.min(blue,6),wings=8-front
  const rear=blue-front+Math.max(0,light-wings)
  group('hoplite',0,'spear',m.hoplite,blue,i=>rank(i,blue>6?6+rear:blue))
  group('peltast',1,'dart',m.peltast,light,i=>{
    if(!blue)return rank(i,light)
    if(i<wings)return {row:(i%2?1:-1)*((front+1)/2+Math.floor(i/2)),col:0}
    return rank(6+i-wings+blue-front,6+rear)
  },true)
  if(riders){
    // Leave the near flank open for the first rider, even in a full line.
    const wing=Math.min(5,allies)
    group('cavalry',cavalryModel,'mounted',horse,riders,i=>rank(wing+i,allies+riders))
    units.slice(0,allies).forEach((a,i)=>Object.assign(a,rank(i<wing?i:i+riders,allies+riders)))
  }
  const roles=raiderRoles(band,m.raiders),shown=raiderRoles(band,red)
  group('raiders',models.melee,band.melee,roles.melee,shown.melee,i=>rank(i,shown.melee>6?red:shown.melee))
  group('raiders',models.ranged,band.ranged,roles.ranged,shown.ranged,i=>{
    if(shown.melee>6)return rank(i+shown.melee,red)
    const slot=rank(i,shown.ranged)
    return {...slot,col:slot.col+1}
  },true,roles.melee)
  return units
}

// Re-form from the surviving figures on both sides. Keep their ordering
// across the field so they move into empty places without crossing ranks.
function regroup(units){
  const remaining=units.filter(a=>!Number.isFinite(a.hit))
  const sides=[remaining.filter(a=>a.local),remaining.filter(a=>!a.local)]
  const [blue,red]=sides.map(side=>side.length)
  const width=clamp(Math.min(blue,red)+1,Math.max(3,Math.ceil(Math.max(blue,red)/3)),6)
  for(const side of sides){
    side.sort((a,b)=>a.col-b.col||a.row-b.row)
    side.forEach((a,i)=>a.slot=rank(i,side.length,width))
  }
}

// Pair the animation with the actual casualty slots first. Additional
// projectiles can land harmlessly. Both sides release before either loses
// a figure, so a projectile in flight always reaches its destination.
function flights(units,f,shots,flashes){
  for(const impact of impacts){
    if(f<impact-.15||f>impact+.02)continue
    for(const local of [true,false]){
      const live=units.filter(a=>a.hit>=impact)
      const targets=live.filter(a=>a.local!==local).sort((a,b)=>(b.hit===impact)-(a.hit===impact))
      if(!targets.length)continue
      const shooters=live.filter(a=>a.local===local&&a.ranged)
      for(const [i,a] of shooters.entries()){
        const target=targets[i%targets.length]
        const q=1+(f-impact)/(.112-.004*(a.k%4))
        a.cast=Math.max(a.cast,Math.min(amount(q,-.22,0),1-amount(q,.63,.9)))
        const end={x:target.x,y:target.y-13}
        if(q>=0&&q<1){
          const from={x:a.x+(local?10:-10),y:a.y-15}
          const pos=between(from,end,q)
          pos.y-=Math.sin(q*Math.PI)*32
          const angle=Math.atan2(end.y-from.y-Math.cos(q*Math.PI)*32*Math.PI,end.x-from.x)
          shots.push({...pos,local,angle,kind:a.kit==='bow'?'arrow':'dart'})
        }
        if(q>=1)flashes.push({...end,f:(q-1)/.15})
      }
    }
  }
}

export function battleFrame(g){
  const current=phase(g)
  if(!current)return
  const {f,kind}=current,m=g.militia,attacking=kind==='attack',lost=kind==='loss'
  const t=f*seasonLength,band=bands[g.region]
  const now=attacking?f:kind==='tribute'?m.outcome.progress/seasonLength:1
  const roster=attacking?raidResult(g):{...m.outcome,raiders:m.outcome.raiders??raiderCount(m.outcome.force??14)}
  const allies=militiaSize(roster)
  const losses=attacking?volleyLossesAt(roster.volley,f):roster.losses||roster.volley
  const shots=[],flashes=[],actors=[]
  const close=ease(amount(now,.55,.68)),units=ranks(roster,band,raiderModels[g.region],m.sponsors)
  if(allies&&close)regroup(units)
  for(const a of units){
    const {local,k,unit,col,row,ranged}=a
    if(now>=a.hit+.04)continue
    const dir=local?1:-1
    const mountedLine=local&&roster.cavalry,spacing=mountedLine?31:21
    const riding=unit===cavalryModel
    // A horse is taller and wider than the adjacent foot soldier. Stagger
    // the leading riders so the next figure remains visible during volleys.
    const flank=riding&&col===0?18:0
    const position=(distance,r=row,c=col)=>({
      x:field.x+r*5-dir*distance,
      y:field.y+r*(mountedLine?12.8:11.6)+c*2.6+(riding&&r>0?6:0)
    })
    const start=position(mountedLine?83+col*19-flank:92+col*17)
    const reach=riding?21:unit===0?15:10
    const advance=amount(now,Math.min(.11,.005*k),.21+.008*(k%7))
    const slot=a.slot||a
    const lane=allies?between(position((mountedLine?59:66)+col*spacing-flank),position(reach+slot.col*spacing,slot.row,slot.col),close):
      position(mix(66,-49,amount(now,.26,1))+col*21)
    let p=between(start,lane,ease(advance)),right=local
    let move=advance<1||!allies||close>0&&close<1?1:0
    let strike=0,fall=now>=a.hit?ease(amount(now,a.hit,a.hit+.04)):0,fade=0
    const engaged=attacking&&allies>0&&close===1&&slot.col===0
    if(ranged&&close>.35)a.kit=!local&&band.ranged==='dart'?'sabre':'sword'
    if(engaged){
      const cycle=(t*(unit===0?.76:.91)+(unit===0?0:k*.261))%1
      strike=Math.sin(Math.PI*amount(cycle,.13,.85))**2
      p.x+=dir*(strike*4-1.5)
      if(unit!==0)p.y+=Math.sin(t*3+k)
      if(cycle>.44&&cycle<.59)flashes.push({x:p.x+dir*(reach-2),y:p.y-14,f:(cycle-.44)/.15})
    }
    if(!attacking){
      if(a.fallen){
        fall=ease(amount(f,.014*(k%5),.105+.014*(k%5)))
        if(fall===1)continue
      }else if(kind==='victory'&&local){
        move=0
        p.y-=Math.abs(Math.sin(t*6))*2
      }else{
        const withdrawing=ease(amount(f,kind==='tribute'?.01:.095,.37))
        const destination=lost?{x:(mountedLine?34:local?24:72)+row*4+col*20,y:start.y}:start
        p=between(p,destination,withdrawing)
        right=withdrawing?destination.x>lane.x:local
        move=withdrawing>0?1:0
        fade=amount(f,.31,.41)
      }
    }
    if(fade<1)actors.push({...p,...a,right,move,cast:0,strike,engaged,fall,fade})
  }
  if(attacking&&allies)flights(actors,f,shots,flashes)
  actors.sort((a,b)=>a.y-b.y)
  return {f,t,kind,actors,flashes,shots,band,roster,allies,losses}
}

const outskirts=[{x:29,y:43,w:17},{x:14,y:48,w:19},{x:41,y:49,w:19}]
export function drawBattlefield(canvas,art,g,frame){
  const c=canvas.getContext('2d')
  c.save()
  c.scale(canvas.width/320,canvas.height/160)
  c.drawImage(art['field-'+g.region],0,0,320,160)
  // Keep the raid and its aftermath inside this window. The city map
  // simply shows the new state of each building when the report closes.
  const victims=frame.kind==='loss'?g.buildings.filter(b=>!b.quake&&b.burned===g.turn):[]
  for(const [i,site] of outskirts.entries()){
    const {x,y,w}=site,b=victims[i]
    const image=b&&ignite(b,g)===1?art.ruin:i===0?art.townhouse:art.house
    const h=w*image.height/image.width
    disc(c,x,y-w*.12,w*.56,w*.18,'#51321c42')
    c.drawImage(image,x-w/2,y-h,w,h)
    if(b)blaze(c,{...site,b},g,art,frame.t)
  }
  for(const a of frame.actors)figure(c,art,a,frame.t)
  for(const shot of frame.shots)missile(c,shot)
  for(const effect of frame.flashes)glint(c,effect.x,effect.y,effect.f)
  c.restore()
}
