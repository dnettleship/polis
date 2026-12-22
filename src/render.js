import {point,tile,land,key,dirs,clamp,shore,random,regions,W,H,DX,DY} from './world.js'
import {projection,facing} from './view.js'
import {clipGrass,coast,drawCliffs,drawSyracuse,landscape,vent} from './coast.js'
import {wonders,currentPhase,requiredWorkers} from './wonders.js'
import {mines,materials,yardGoods,capacity as materialCapacity} from './metals.js'
import {residents,walk} from './people.js'
import {visitFrame} from './visits.js'
import {festivals} from './festivals.js'
import {gulls} from './gulls.js'
import {performance,seating} from './theatre.js'
import {constructionStage,size,center,signature,neighbours,coastal,gods,deposits,tierOf,sanctuaryArt,crafts,craftLimit,lot} from './game.js'
import {decorations} from './decor.js'
import {wallImages,outward,along,wallProtection} from './walls.js'

export const art={}
const seasonalArt={spring:{},autumn:{},winter:{},snow:{}}
// Large paintings for the battle window, the trade map, the title screen and
// the regions' terrain are needed only now and then, or are shown as HTML
// images. They are loaded but not decoded at the start, so Chrome decodes
// each one when it is first drawn and need not hold them all in memory.
const occasional=new Set(['regionalRanged','regionalMelee','regionalVictory','regionalLoss','nobleCavalry','redRanks','blueRanks','factionRanks','raidVictory','raidLoss','mediterranean','title',...Object.keys(regions)])
export async function loadArt(){
  await Promise.all(Object.entries(ART).map(async ([id,url])=>{
    const img=new Image()
    img.src=url
    if(occasional.has(id))await new Promise((done,fail)=>{img.onload=done;img.onerror=fail;if(img.complete)done()})
    else await img.decode()
    art[id]=img
    const variant=id.match(/^(spring|autumn|winter|snow)-(.+)$/)
    if(variant)seasonalArt[variant[1]][variant[2]]=img
  }))
}
function diamond(c,x,y,w=DX,h=DY){
  c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.lineTo(x-w,y);c.closePath()
}
function ellipse(c,x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill()
}
// Soft shadows under trees, props and boats. Each colour's radial gradient is
// painted once into a small canvas, which is then stretched into place.
const glows=new Map()
function glowImage(color){
  let image=glows.get(color)
  if(image)return image
  const n=128,r=n/2
  image=document.createElement('canvas')
  image.width=image.height=n
  const c=image.getContext('2d')
  const gradient=c.createRadialGradient(r,r,.15*r,r,r,r)
  gradient.addColorStop(0,color);gradient.addColorStop(1,'rgba(40,31,12,0)')
  ellipse(c,r,r,r,r,gradient)
  glows.set(color,image)
  return image
}
function glow(c,x,y,w,h,color,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h)
  c.drawImage(glowImage(color),-1,-1,2,2)
  c.restore()
}
export const overlays={
  water:{label:'Water',type:'fountain',radius:9,colour:'#5cc8f5',flag:'wet'},
  market:{label:'Markets',type:'market',radius:10,colour:'#ff9a3c',flag:'market'},
  health:{label:'Physicians',type:'physician',radius:9,colour:'#ef8fb0',flag:'care'},
  square:{label:'Public squares',type:'square',radius:6,colour:'#c9a7ff',flag:'plaza'},
  walls:{label:'Wall defences',walls:true}
}
const homeDesigns=[
  ['shanty','shantyStraw','shantyClay','shantyReed','shantyRush','shantyHide'],
  ['house','cottages','houseAwning','houseTerrace','houseVine','houseFig'],
  ['townhouse','townhousePergola','residence','townhouseGallery','townhouseLoggia','townhouseLoom'],
  ['villa','villaOlive','villaPool','villaTerrace','villaLaurel','villaOchre'],
  ['noble','nobleCrimson','nobleFountain','nobleGarden','noblePeacock','noblePomegranate']
]
export function homeSprite({i,j},level){
  const designs=homeDesigns[level]
  // Homes occupy two tiles. Offset each street and stagger successive runs of designs.
  const x=Math.floor(i/2),y=Math.ceil(j/2),count=designs.length
  const slot=x+2*y+Math.floor((x+y)/3)
  const name=designs[(slot%count+count)%count]
  const flip=random(i*73856093^j*19349663)()<.5
  return {name,flip}
}
const yardStock=['wood','stone','pottery','olives',...yardGoods]
const warehouseStock=Object.keys(materials).filter(k=>!yardGoods.includes(k))
// Each third of the available storage adds another object to the stack.
function storagePile(key,amount,limit){
  const fill=clamp(amount/limit,0,1)
  return {key,count:Math.ceil(3*fill)}
}
// City stock is shared. Spread a sample over connected courtyards in build order.
function storageDisplays(g,s){
  const displays=new Map()
  for(const [type,keys] of [['yard',yardStock],['warehouse',warehouseStock]]){
    const sites=g.buildings.filter(b=>b.type===type&&s.live.has(b))
    if(!sites.length)continue
    const goods=keys.filter(k=>g.stock[k]>0).sort((a,b)=>g.stock[b]-g.stock[a])
    sites.forEach((b,i)=>{
      const loads=type==='warehouse'?s.luxuries.slice(i*4,i*4+4)
        .filter(k=>g.luxuries[k]>0)
        .map(k=>storagePile(k,g.luxuries[k],crafts[k]?craftLimit:lot)):[]
      const slots=type==='warehouse'?6:4
      for(let j=i;j<goods.length&&loads.length<slots;j+=sites.length){
        const k=goods[j]
        loads.push(storagePile(k,g.stock[k],s.capacityByResource[k]??materialCapacity(s,k)))
      }
      displays.set(b,loads)
    })
  }
  return displays
}
export function spriteList(b,s,view){
  const {i,j}=center(b),{x,y}=point(i,j)
  const item=(name,w,dx=0,dy=0,base=.22,flip=false)=>{
    const angle=facing(name,view.turn,flip)
    const image=name===b.type&&b.buildLeft>0?angle.name+constructionStage(b):angle.name
    return {name,image,w,...view.project({x:x+dx,y:y+dy}),base,flip:angle.flip,b}
  }
  if(b.burned)return [item('ruin',size(b)*30)]
  if(wonders[b.type]){
    const phase=currentPhase(b)
    const name=b.tiles?b.type:phase?.image||b.type
    const shape=item(name,size(b)*2*DX,0,0,DY/(2*DX))
    // The temple steps run slightly uphill across the painting.
    if(shape.image==='olympion'){shape.slope=.075;shape.base=.25}
    return [shape]
  }
  // Each sanctuary's paving fills its footprint, whatever its stage.
  if(gods[b.type])return [item(sanctuaryArt(b.type,tierOf(b)),size(b)*2*DX,0,0,DY/(2*DX))]
  switch(b.type){
    case 'house':{
      const level=b.oldLevel??s.homes.get(b)?.level??b.level??1
      const {name,flip}=homeSprite(b,level)
      return [item(name,[56,63,63,69,74][level],0,1,.205,flip)]
    }
    case 'farm':return [item('wheat',81,-30,-1,.30),item('plot',78,2,-18,.29),item('wheat',75,2,15,.29),item('farm',75,28,3,.22)]
    case 'garden':return [item('cypress',33,-7,0,.1),item('olive',32,13,0,.1),item('pots',20,8,10,.12)]
    // The garden's walled edge is drawn to the footprint: its front corner post (89% down the art) lands on the tile's front tip.
    case 'park':return [item('park',69,0,0,.355)]
    case 'harbour':return [item('harbour',124,-26,13,.24)]
    case 'hall':{
      const square=[item('agora',160,0,0,.27)]
      if(s.local.fair)square.push(item('fair',37,-31,5,.22))
      return square
    }
    case 'largeBarracks':return [item('largeBarracks',160,0,0,.268)]
    case 'barracks':return [item('palaestra',96,0,0,.268)]
    case 'gymnasium':return [item('gymnasium',99,0,0,.26)]
    case 'physician':return [item('physician',96,0,0,.26)]
    case 'fishery':return [item('fishery',118,-25,13,.30)]
    // A 4 × 4 theatre keeps its original width. Larger ones fill their plot.
    case 'theatre':return [item('theatre',size(b)===4?129:size(b)*2*DX)]
    case 'market':return [item('market',99)]
    case 'yard':case 'warehouse':{
      const plot=item(b.type,size(b)*2*DX,0,0,DY/(2*DX))
      plot.image='empty-'+plot.image
      return [plot]
    }
    case 'kiln':return [item('kiln',97,0,0,.258)]
    case 'fountain':return [item('fountain',53,0,1,.21)]
    case 'beacon':return [item('beacon',70)]
    case 'orchard':return [item('orchard',105,0,0,.28)]
    case 'stoa':case 'vineyard':case 'silphium':case 'outpost':case 'lookout':case 'depot':case 'ropewalk':
      return [item(b.type,99,0,0,.265)]
    // The new trades fill their plots like the pottery workshop.
    case 'sheepfold':case 'olivePress':case 'blacksmith':case 'winery':case 'stables':
      return [item(b.type,98,0,0,.262)]
    case 'square':return [item('square',100,0,0,.255)]
    case 'tavern':return [item('tavern',66,0,0,.262)]
    case 'shipyard':case 'council':return [item(b.type,128,0,0,.262)]
    case 'road':return []
    default:{
      const decor=decorations[b.type]
      if(decor)return [item(b.type,decor.w,0,0,decor.base)]
      return [item(b.type,size(b)*32)]
    }
  }
}
// Match the ground plane of the two earthworks to the tile grid. They
// share a plot and switch paintings halfway through the foundation stage.
const groundHeights={trench:.59,footings:.68}
const spriteHeight=o=>o.h??o.w*(groundHeights[o.name]??art[o.image||o.name].height/art[o.image||o.name].width)
const spriteBottom=(o,x)=>o.y+o.w*o.base+(o.slope||0)*(o.flip?-1:1)*(x-o.x)
// A building's shadow follows its painting's silhouette. Blurring it on every
// frame is slow, so each painting is drawn once with its shadow into a canvas
// at the painting's own resolution, and that canvas is drawn from then on.
// The shadow falls down and to the right of the screen, so a mirrored
// building has its shadow baked on the other side.
const shadowed=new WeakMap()
function withShadow(img,w,h,flip){
  let sizes=shadowed.get(img)
  if(!sizes)shadowed.set(img,sizes=new Map())
  const id=(flip?'f':'')+Math.round(w*4)+'x'+Math.round(h*4)
  let baked=sizes.get(id)
  if(baked)return baked
  const k=Math.min(img.width,1024)/w,pad=Math.ceil(9*k)
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(w*k)+2*pad;canvas.height=Math.round(h*k)+2*pad
  const c=canvas.getContext('2d')
  c.imageSmoothingQuality='high'
  c.shadowBlur=4*k;c.shadowColor='#2c241a99'
  c.shadowOffsetX=(flip?-2:2)*k;c.shadowOffsetY=k
  c.drawImage(img,pad,pad,canvas.width-2*pad,canvas.height-2*pad)
  baked={canvas,pad:pad/k}
  sizes.set(id,baked)
  return baked
}
function sprite(c,o,shadow=true,paintings){
  const {name,x,y,w,base,flip}=o,key=o.image||name
  const img=paintings?.[key]??art[key]
  const h=spriteHeight(o)
  let baked=null
  c.save()
  if(shadow){
    const tree=['pine','olive','cypress','pots'].includes(name)
    if(o.b&&!coastal(name)&&!tree&&name!=='wheat'&&name!=='plot'){
      // A selection glow takes precedence over the shadow.
      if(!c.shadowBlur)baked=withShadow(img,w,h,flip)
    }else if(!coastal(name)){
      glow(c,x+w*.15,y+w*.07,w*.57,h*.29,'rgba(25,22,13,.58)',.08)
      if(tree)glow(c,x+h*.27,y+h*.085,h*.61,h*.21,'rgba(26,34,22,.58)',.24)
    }else glow(c,x+7,y+5,w*.58,w*.14,'rgba(10,49,58,.65)',flip?.48:-.48)
  }
  c.translate(x,y+w*base);if(flip)c.scale(-1,1)
  if(wonders[o.b?.type])c.imageSmoothingQuality='high'
  if(o.slope)c.transform(1,o.slope,0,1,0,0)
  if(baked){
    const {canvas,pad}=baked
    c.drawImage(canvas,-w/2-pad,-h-pad,w+2*pad,h+2*pad)
  }else c.drawImage(img,-w/2,-h,w,h)
  if(o.loads?.length){
    // Anchor each pile to the paving in the painted view, including mirrored sides.
    c.shadowBlur=0;c.shadowOffsetX=c.shadowOffsetY=0
    c.scale(w/100,w/100)
    const yard=name==='yard'
    const spots=yard?[[0,-31],[-21,-22],[21,-22],[0,-10]]:
      [[-29,-30],[29,-30],[0,-29],[-15,-21],[15,-21],[0,-11]]
    o.loads.forEach(({key,count},i)=>{
      const cargo=art[key]
      if(!cargo)return
      const [cx,cy]=spots[i],ratio=Math.min((yard?20:14)/cargo.width,(yard?17:13)/cargo.height)
      const width=cargo.width*ratio,height=cargo.height*ratio
      // Draw the back row first so the front object rests against it.
      const spread=count>1?width*.24:0
      if(count>=2)ellipse(c,cx-spread,cy-height*.30,width*.5,2,'#45260f66')
      ellipse(c,cx+spread,cy-height*.07,width*.5,2,'#45260f66')
      if(count===3)c.drawImage(cargo,cx-width/2,cy-height*1.65,width,height)
      if(count>=2)c.drawImage(cargo,cx-width/2-spread,cy-height*1.23,width,height)
      c.drawImage(cargo,cx-width/2+spread,cy-height,width,height)
    })
  }
  c.restore()
}
// These paintings already include their own ground or perimeter walls.
const unpaved=new Set(['garden','yard','barracks','largeBarracks','gymnasium','house','warehouse','market','kiln','stoa','theatre','sheepfold','square','olivePress','blacksmith','winery','stables','tavern','shipyard','council'])
function pave(c,b,rand){
  const {i,j}=center(b), {x,y}=point(i,j), n=size(b), road=b.type==='road'
  if(wonders[b.type]||gods[b.type]||coastal(b.type)||unpaved.has(b.type)||decorations[b.type])return
  c.save();c.translate(x,y);c.transform(DX,DY,-DX,DY,0,0)
  const edge=n/2
  if(!road){
    const hues=['#dfbd85','#d8b980','#d0a972','#dbb87d']
    // The Agora's steps open directly onto the surrounding roads.
    const inset=b.type==='hall'?0:.11
    c.fillStyle='#bf985f'
    c.fillRect(-edge+inset,-edge+inset,n-2*inset,n-2*inset)
    const pitch=(n-2*inset)/(n*3)
    for(let a=0;a<n*3;a++)for(let d=0;d<n*3;d++){
      c.fillStyle=hues[Math.floor(rand()*4)]
      c.fillRect(-edge+inset+a*pitch,-edge+inset+d*pitch,pitch-.01,pitch-.01)
    }
  }else{
    c.fillStyle=['#c39855','#c69860','#bc935b','#caa065'][Math.floor(rand()*4)]
    c.fillRect(-.51,-.51,1.02,1.02)
    for(let a=0;a<5;a++)for(let d=0;d<5;d++){
      const p=rand()
      c.fillStyle=p<.22?'#e4bf85':p<.67?'#eaca93':p<.82?'#f2d7a6':'#d9b683'
      c.beginPath()
      c.roundRect(-.5+a/5,-.5+d/5,.179+rand()*.023,.18+rand()*.018,.024)
      c.fill()
    }
  }
  c.restore()
}
function ground(c,g,s){
  const rand=random(209)
  for(const b of g.buildings) {
    const {i,j}=center(b),{x,y}=point(i,j),w=size(b)*DX
    if(coastal(b.type))continue
    glow(c,x,y,w*1.55,w*.85,b.type==='road'?'rgba(134,91,43,.70)':'rgba(128,85,37,.6)')
    for(let k=0;k<size(b)*9;k++){
      const u=(rand()-.5)*size(b)*1.19,v=(rand()-.5)*size(b)*1.19
      ellipse(c,x+(u-v)*DX,y+(u+v)*DY,rand()*3.6,rand()*1.65,rand()<.6?'#d7b06b9e':'#eed69a99')
    }
  }
  for(const b of g.buildings)pave(c,b,rand)
  // A worn margin blends the limestone paving into the grass.
  for(const b of s.roads.values()){
    for(const [u,v] of dirs){
      if(s.occ.has(key(b.i+u,b.j+v)))continue
      for(let k=0;k<24;k++){
        const d=rand()-.5,jitter=rand()*.32+.41
        const {x,y}=point(b.i+u*jitter+v*d,b.j+v*jitter-u*d)
        ellipse(c,x,y,.3+rand()*1.45,.3+rand()*.8,rand()<.42?'#b9944dbb':'#edc681aa')
      }
    }
  }
}
// Sparkles on the water. Only those on screen are drawn, and sparkles of
// similar brightness share one path, so the sea takes a few fills a frame
// instead of one for every sparkle.
const sparkleLevels=8
function sea(c,t,sparks,view,{x:cx,y:cy,rx,ry}){
  const glints=Array.from({length:sparkleLevels},()=>new Path2D())
  const stars=Array.from({length:sparkleLevels},()=>new Path2D())
  const used=new Set()
  for(const p of sparks){
    const k=Math.sin(t*1.9+p.a)
    if(k<.36)continue
    const {x,y}=view.project({x:p.x+Math.sin(t*.7+p.y)*3,y:p.y+Math.cos(p.a+t)*1.4})
    if(Math.abs(x-cx)>rx||Math.abs(y-cy)>ry)continue
    const level=Math.min(sparkleLevels-1,Math.floor((k-.36)/.64*sparkleLevels))
    used.add(level)
    glints[level].moveTo(x+p.w*Math.cos(-.12),y+p.w*Math.sin(-.12))
    glints[level].ellipse(x,y,p.w,.54,-.12,0,Math.PI*2)
    if(k>.93&&p.w>3.5){stars[level].moveTo(x+.53,y);stars[level].ellipse(x,y,.53,2.1,0,0,Math.PI*2)}
  }
  for(const level of used){
    // The middle brightness of each band, as (k-.36)*1.3 gave before.
    c.globalAlpha=Math.min(1,((level+.5)/sparkleLevels*.64)*1.3)
    c.fillStyle='#edffff';c.fill(glints[level])
    c.fillStyle='#fff';c.fill(stars[level])
  }
  c.globalAlpha=1
}
// Each fishing wharf keeps a boat at the end of its jetty. While the wharf
// is staffed and the sea is open, the boat sails out to its own fishing
// ground, works the nets there and sails home again. Wharves start their
// trips at different times, so the fleet comes and goes through the day.
const trip=60,leave=.2,arrive=.38,haul=.8
const smooth=k=>k*k*(3-2*k)
export function fishingBoats(g,s,view,t){
  const boats=[]
  for(const b of g.buildings){
    if(b.type!=='fishery'||b.burned)continue
    const {i,j}=center(b),c=point(i,j),rear=view.turn===1||view.turn===2
    const berth={x:c.x+(rear?-90:-86),y:c.y+(rear?46:42)}
    const seed=random(b.i*73856093^b.j*19349663)
    const x=berth.x-40-seed()*80
    const ground={x,y:Math.max(berth.y+100+seed()*60,shore(g.region,x)+70)}
    const working=s.live.has(b)&&s.catchSize>0
    const u=working?((t/trip+seed())%1):0
    // Bow toward the fishing ground on the way out, toward the jetty on the way home.
    let p=berth,heading=0,moving=0
    if(u>=leave&&u<arrive||u>=haul){
      const out=u<arrive,k=out?(u-leave)/(arrive-leave):(u-haul)/(1-haul)
      const [a,z]=out?[berth,ground]:[ground,berth],e=smooth(k),bend=Math.sin(e*Math.PI)*(out?22:-22)
      p={x:a.x+(z.x-a.x)*e+bend,y:a.y+(z.y-a.y)*e}
      heading=out?1:-1;moving=Math.sin(k*Math.PI)
    }else if(u>=arrive){
      const f=(u-arrive)/(haul-arrive)
      p={x:ground.x+Math.sin(f*Math.PI*2)*16,y:ground.y+Math.sin(f*Math.PI*4)*5}
      heading=1
    }
    const {x:px,y:py}=view.project(p)
    let flip=view.turn%2===1
    if(heading){
      const from=view.project(berth),to=view.project(ground)
      flip=(to.x-from.x)*heading>0
    }
    boats.push({sailing:true,name:'fishing',x:px,y:py,w:44,flip,moving,phase:i*1.7+j,stage:!u?'Moored':u<leave?'Moored':u<arrive?'Sailing out':u<haul?'Fishing':'Sailing home',b})
  }
  return boats
}
// Fishing boats are painted bow to the left and galleys bow to the right.
function sailingBoat(c,o,t){
  const {x,y,w,flip,moving,phase,name,alpha=1}=o,bob=Math.sin(t*1.25+phase),side=(flip?-1:1)*(name==='galley'?-1:1)
  c.save();c.globalAlpha=alpha
  glow(c,x+3,y-w*.07,w*.64,w*.21,'rgba(1,36,55,.85)',side*.29)
  // A widening wake trails off the stern while the boat is under way.
  for(let k=0;k<18*moving;k++){
    const r=k/18,u=(r+t*.5)%1
    ellipse(c,x+side*w*(.25+u*.7),y-w*.05+side*w*u*.18+Math.sin(k*91+t*2)*2*u,1.6+2*u,.7,'rgba(229,255,254,'+(.75*(1-u)*moving)+')',side*.3)
  }
  c.translate(x,y+bob*1.5);c.rotate(bob*.021)
  sprite(c,{name,x:0,y:0,w,base:.1,flip},false)
  if(o.stage==='Fishing'){
    if(flip)c.scale(-1,1)
    c.translate(7,-3)
    citizenFrame(c,art.waterfront,3,netFrame(t+phase),15)
  }
  c.restore()
}
// Each connected harbour keeps a galley at anchor off its jetty, clear of
// the visiting merchants moored at the jetty's end. While trade is
// open, the galley puts to sea, sails over the horizon and returns later.
const voyage=96,castOff=.4,offing=.58,sighted=.72,docked=.9
export function galleys(g,s,view,t){
  const ships=[]
  for(const b of g.buildings){
    if(b.type!=='harbour'||b.burned||b.buildLeft>0)continue
    const {i,j}=center(b),c=point(i,j),rear=view.turn===1||view.turn===2
    const berth={x:c.x+(rear?-54:-50),y:c.y+(rear?106:100)}
    const seed=random(b.i*83492791^b.j*29765723)
    const x=berth.x-60+seed()*120
    const sea={x,y:Math.max(berth.y+220,shore(g.region,x)+170)}
    const trading=s.live.has(b)&&s.portProfit>0
    const u=trading?((t/voyage+seed())%1):0
    if(u>=offing&&u<sighted)continue
    let p=berth,heading=0,moving=0,alpha=1
    if(u>=castOff&&u<offing||u>=sighted&&u<docked){
      const out=u<offing,k=out?(u-castOff)/(offing-castOff):(u-sighted)/(docked-sighted)
      const [a,z]=out?[berth,sea]:[sea,berth],e=smooth(k),bend=Math.sin(e*Math.PI)*(out?30:-30)
      p={x:a.x+(z.x-a.x)*e+bend,y:a.y+(z.y-a.y)*e}
      heading=out?1:-1;moving=Math.sin(k*Math.PI)
      alpha=clamp((out?1-k:k)*4,0,1)
    }
    const {x:px,y:py}=view.project(p)
    let flip=view.turn%2===1
    if(heading){
      const from=view.project(berth),to=view.project(sea)
      flip=(to.x-from.x)*heading<0
    }
    ships.push({sailing:true,name:'galley',x:px,y:py,w:84,flip,moving,alpha,phase:i*1.3+j,
      stage:u<castOff||u>=docked?'Moored':u<offing?'Putting to sea':'Coming home',b})
  }
  return ships
}
// Waterlines sampled along the lower edge of each hull, in scene units.
const keels={
  shipGreek:[-13,-9,-5,-3,-1,1,3,4,6,7,8,9,9,10,11,12,14],
  shipEgyptian:[-7,-3,0,3,5,7,8,10,11,12,13,13,14,13,9],
  shipEtruscan:[-5,-1,2,5,7,9,10,12,13,13,13,13,13,13,11],
  shipPunic:[-7,-3,1,3,5,7,8,9,10,11,11,11,11,12,13,14]
}
function merchantShip(c,ship,t,marked){
  const {x,y,w,flip,alpha,wake,name}=ship,bob=Math.sin(t*1.65)
  c.save()
  c.globalAlpha=alpha
  c.translate(x,y)
  if(flip)c.scale(-1,1)
  glow(c,-2,5,w*.62,w*.2,'#032f45f2',.36)
  for(let k=0;k<52;k++){
    const u=(k/52+t*.38)%1,r=1-u
    const dx=w*(.42-u*(.84+wake*.78))
    const dy=dx*.37+(k%2?1:-1)*(4+Math.sin(k*87+t*2)*3+wake*u*7)
    ellipse(c,dx,dy,2+3*wake,.8,'rgba(217,255,250,'+(r*.8)+')',.37)
  }
  c.rotate(bob*.012)
  c.save()
  if(marked){c.shadowColor='#ffea84';c.shadowBlur=12}
  sprite(c,{name,x:0,y:bob*.9,w,base:.18},false)
  c.restore()
  const edge=keels[name]
  for(let k=0;k<edge.length-1;k++){
    const u=(k*.73+t*(.28+wake))%1,dx=w*((k+4-u)/20-.5)
    const dy=edge[k]*u+edge[k+1]*(1-u)+bob*.9
    const slope=Math.atan2(edge[k+1]-edge[k],w/20)
    ellipse(c,dx,dy+.7,5,1.35,'#3d9da77a',slope)
    ellipse(c,dx,dy+Math.sin(k*13+t*3)*.8,1.1+(1-u)*2,.49+wake*.5,'#e0fffbcc',slope)
  }
  c.restore()
}

function etna(c,t,s,vent){
  const restless=s.weather||s.until===1
  c.save()
  if(restless)glow(c,vent.x-7,vent.y,26+3*Math.sin(t*3),5,'#ff8b32da')
  // Let the painted plume show through the drifting wisps.
  for(let k=0;k<42;k++){
    const age=(t*.16+k/42)%1
    const r=(3+age*15)*(restless?1.55:1)
    const x=vent.x+age*57+(Math.sin(k*23)*.57+Math.sin(t*1.4+age*7)*.25)*r
    const y=vent.y-age*62+Math.cos(k*11)*r*.3
    const color=k%3===0?(restless?'#968780':'#b6beca'):(restless?'#463d42':'#fff8ee')
    const wisp=c.createRadialGradient(x,y,0,x,y,r)
    wisp.addColorStop(0,color)
    wisp.addColorStop(1,color+'00')
    c.globalAlpha=Math.min(1,age*15)*(1-age*age)*(restless?.67:.38)
    ellipse(c,x,y,r,r,wisp)
  }
  c.restore()
}
function construction(c,o,t,g,s,view){
  const {x,y,w,b}=o,phase=currentPhase(b)
  if(!phase){
    if(b.dedicated&&g.turn===b.completed){
      // Gold petals and a ring of celebrants for the dedication season.
      for(let k=0;k<36;k++){
        const f=(k*.721+t*.33)%1
        ellipse(c,x+Math.sin(13*k+t*.7)*w*.49,y-w*(1.1-f),1.35,.7,k%3?'#ffdf75':'#ffedd2',t+k)
      }
    }
    return
  }
  const busy=!b.paused&&s.live.has(b)&&!g.militia.attacking&&g.pop>s.jobs
  if(b.phase===4){
    const z=w*.44
    const crane=facing('hoist',view.turn),img=art[crane.name],h=z*img.height/img.width
    const {i,j}=center(b),p=point(i,j)
    const at=view.project({x:p.x-w*.23,y:p.y})
    c.save()
    c.imageSmoothingQuality='high'
    c.translate(at.x,at.y)
    if(crane.flip)c.scale(-1,1)
    c.drawImage(img,-z/2,z*.06-h,z,h)
    c.restore()
  }
  if(!busy)return
  for(let k=0;k<5;k++){
    const u=(k*.38+t*.062)%2,dx=(1-Math.abs(u-1)-.5)*w*.87
    const worker=art[['labourer','mason','logger','person0','porter'][k]]
    const h=15
    c.save();c.translate(x+dx,y+w*.264-Math.abs(dx)*.51-Math.abs(Math.sin(t*5+k))*.7)
    c.scale(u>1?-1:1,1)
    ellipse(c,0,0,4,1.4,'#55342177')
    c.drawImage(worker,-5,-h,h*worker.width/worker.height,h)
    c.restore()
  }
}
// The wall paintings show one long stretch running lower left to upper
// right. Each tile draws the vertical slice of the painting that falls on
// it, so the stretch sorts correctly with the buildings around it. The
// ground line of each painting was measured from its silhouette.
export const wallRun=5
const wallArt={wall:[367,-.596],'back-wall':[364,-.608],wallTrench:[191,-.443],wallFoundations:[182,-.462],wallMasonry:[176,-.45],wallParapet:[200,-.45]}
function wallStrip(c,o){
  const img=art[o.image],[y0,slope]=wallArt[o.image]
  const sw=img.width/wallRun,scale=DX/sw,sx=o.k*sw
  const gy=y0+slope*(sx+sw/2-img.width/2)
  c.save();c.translate(o.x,o.y);if(o.flip)c.scale(-1,1)
  c.drawImage(img,sx,0,Math.min(sw+1,img.width-sx),img.height,-DX/2-.3,2-gy*scale,DX+.6,img.height*scale)
  c.restore()
}
export function wallShapes(g,s,view){
  const st=s.wall
  if(!st)return []
  const w=st.w,items=[],tiles=new Map(st.tiles.map(t=>[t.i+','+t.j,t]))
  const ends={nw:[w.i0,w.j0,w.j1-w.j0],ne:[w.i0,w.j0,w.i1-w.i0],se:[w.i1,w.j0,w.j1-w.j0],sw:[w.i0,w.j1,w.i1-w.i0]}
  for(const sec of st.sections){
    if(!sec.len)continue
    const [ai,aj]=along[sec.id],[oi,oj]=outward[sec.id],[si,sj,max]=ends[sec.id]
    const o=view.point(0,0),b=view.point(ai,aj)
    const flip=(b.x-o.x)*(b.y-o.y)>0
    const front=view.point(oi,oj).y>o.y
    // Count each slice from the end of the run nearest the viewer.
    const reverse=view.point(si,sj).y<view.point(si+ai*max,sj+aj*max).y
    for(let t=0;t<=max;t++){
      const tile=tiles.get((si+ai*t)+','+(sj+aj*t))
      if(!tile?.stage)continue
      const p=view.point(tile.i,tile.j)
      if(tile.kind==='gate'){
        if(tile.side===sec.id&&tile.stage>=5)items.push({name:'gatehouse',image:front?'gatehouse':'back-gatehouse',x:p.x,y:p.y+.5,w:70,base:.2656,flip:!flip,gate:true})
        continue
      }
      if(tile.kind!=='wall')continue
      const k=((reverse?max-t:t)%wallRun+wallRun)%wallRun
      items.push({strip:true,image:tile.stage>=5?(front?'wall':'back-wall'):wallImages[tile.stage],k,flip,x:p.x,y:p.y,w:DX})
    }
  }
  // Masons work at the edge of the stretch in progress.
  if(!st.reason&&!st.complete){
    const sec=[w.priority,'nw','ne','se','sw'].map(id=>st.sections.find(x=>x.id===id)).find(x=>x?.len&&x.fraction<1)
    const edge=sec&&sec.list[Math.min(sec.list.length-1,Math.floor(sec.fraction*sec.list.length))]
    if(edge)for(let k=0;k<3;k++){
      const p=view.point(edge.i+(k-1)*along[sec.id][0]*.9,edge.j+(k-1)*along[sec.id][1]*.9)
      items.push({wallWorker:true,image:['mason','labourer','porter'][k],x:p.x+5,y:p.y+6,k})
    }
  }
  return items
}
// Colour each tile of a route by what will be built there, or by the
// protection its side gives once work has begun.
export function drawRoute(c,view,tiles,scale,state){
  for(const t of tiles){
    if(t.kind==='open')continue
    const {x,y}=view.point(t.i,t.j)
    let fill
    if(state){
      const p=state.sections.find(s=>s.id===t.side)?.protection||0
      fill=t.kind==='blocked'?'#e0412bcc':p>=65?'#3fbf6fb0':p>=35?'#d8c04ab0':p>=10?'#e8913ab0':'#c9543ab0'
    }else fill=t.kind==='gate'?'#ffd56acc':t.kind==='blocked'?'#ed4129cc':'#38d6c2a8'
    diamond(c,x,y);c.fillStyle=fill;c.fill()
    c.strokeStyle='#0d1b22aa';c.lineWidth=.9/scale;c.stroke()
  }
}
function walker(c,o,t,marked){
  const {horse}=o
  c.save()
  if(o.opacity!==undefined)c.globalAlpha=o.opacity
  if(marked){
    ellipse(c,o.x,o.y,horse?17:7.3,horse?5:3.7,'#14405699');c.strokeStyle='#ffe287';c.lineWidth=.95;c.stroke()
  }
  ellipse(c,o.x+1,o.y,horse?14:4,1.35,'#3b2a1f80',.14)
  const picture=art[o.image]
  c.translate(o.x,o.y-Math.abs(Math.sin(t*6+o.k))*.63)
  if(o.flip)c.scale(-1,1)
  if(marked){c.shadowColor='#ffe170';c.shadowBlur=9}
  const h=horse?20:o.origin?19:17,w=picture.width/picture.height*h
  c.drawImage(picture,-w/2,-h,w,h)
  c.restore()
}
// The citizen sheets contain four rows of four poses.
function citizenFrame(c,sheet,row,col,size){
  const cell=sheet.width/4
  c.drawImage(sheet,col*cell,row*cell,cell,cell,-size/2,-size,size,size)
}
const mason={sheet:'citizens-at-work',shadow:8,row:2,size:14,rate:8,frames:[0,0,1,2,2,1,3,3]}
const carpenter={sheet:'citizens-at-work',shadow:8,row:3,size:16,rate:7,frames:[0,1,2,3,2,1]}
const farmer={row:0,size:17,rate:4,frames:[0,0,1,2,3,0]}
const potter={shadow:8,row:1,size:14,rate:3,frames:[0,1,1,2,3,3,2,1]}
const seller={row:2,size:17,rate:3,frames:[0,0,1,2,2,3,3,3,2,1,0,0]}
const buyer={row:3,size:17,rate:3,frames:[0,0,0,0,1,1,2,3,3,2,1,0]}
const shieldDrill={sheet:'training',row:0,size:18,rate:5,frames:[0,0,0,1,1,2,3,3,3,2,1,0]}
// The first blue pose carries a shield. Use the three unarmed poses for marching.
const marching={sheet:'training',row:1,size:18,rate:4,frames:[1,2,3,2]}
const discus={sheet:'training',row:2,size:16,rate:4,frames:[0,0,1,2,2,3,3,0]}
const weights={sheet:'training',row:3,size:16,rate:5,frames:[0,0,1,2,2,1,3,3,0]}
// Stagger the two pickers so one gathers fruit while the other fills a basket.
const olivePicker={sheet:'harvest',row:0,size:18,rate:4,frames:[0,0,1,2,2,1,3,3,0,0]}
const oliveGatherer={sheet:'harvest',row:1,size:18,rate:4,frames:[1,3,3,0,0,0,0,1,2,2]}
const grapePicker={sheet:'harvest',row:2,size:17,rate:4,frames:[0,0,1,1,2,3,3,3,3]}
const vintner={sheet:'harvest',row:3,size:17,rate:4,frames:[2,3,3,3,0,0,1,1,2]}
// Feet in fractions of the original painting. Rear walls hide the workshop
// and stalls. Only the farm's green plot needs hoeing.
const workplaces={
  orchard:[[olivePicker,.67,.61],[oliveGatherer,.33,.65]],
  'back-orchard':[[olivePicker,.66,.61],[oliveGatherer,.33,.64]],
  vineyard:[[vintner,.78,.60],[grapePicker,.18,.64]],
  'back-vineyard':[[grapePicker,.18,.48],[vintner,.74,.53]],
  gymnasiumFoundations:[[mason,.4,.63],[carpenter,.61,.52]],
  gymnasiumScaffold:[[mason,.4,.7],[carpenter,.61,.6]],
  'side-gymnasiumFoundations':[[carpenter,.39,.6]],
  'side-gymnasiumScaffold':[[mason,.34,.61]],
  'back-gymnasiumFoundations':[[mason,.49,.46]],
  councilFoundations:[[mason,.42,.65],[carpenter,.65,.53]],
  councilScaffold:[[mason,.52,.87]],
  'back-councilFoundations':[[carpenter,.42,.52]],
  harbourFoundations:[[carpenter,.66,.33]],
  harbourScaffold:[[carpenter,.46,.52]],
  'back-harbourFoundations':[[carpenter,.66,.64]],
  'back-harbourScaffold':[[carpenter,.4,.36]],
  shipyardFoundations:[[carpenter,.49,.57],[mason,.66,.68]],
  shipyardScaffold:[[carpenter,.52,.7],[mason,.69,.59]],
  'back-shipyardFoundations':[[carpenter,.5,.43]],
  theatreFoundations:[[mason,.37,.76],[carpenter,.52,.7]],
  theatreScaffold:[[mason,.37,.76],[carpenter,.52,.7]],
  'side-theatreFoundations':[[mason,.345,.655],[carpenter,.475,.56]],
  'side-theatreScaffold':[[mason,.345,.655],[carpenter,.475,.56]],
  'back-theatreFoundations':[[mason,.43,.56],[carpenter,.575,.49]],
  'back-theatreScaffold':[[mason,.43,.37],[carpenter,.55,.35]],
  largeBarracks:[[marching,.38,.56],[marching,.31,.62],[marching,.47,.62],[marching,.4,.68],[shieldDrill,.55,.65],[shieldDrill,.48,.71]],
  'side-largeBarracks':[[marching,.35,.56],[marching,.27,.62],[shieldDrill,.397,.62],[shieldDrill,.317,.68]],
  largeBarracksFoundations:[[mason,.4,.64],[carpenter,.55,.56]],
  'side-largeBarracksFoundations':[[mason,.31,.64],[carpenter,.43,.55]],
  'back-largeBarracksFoundations':[[mason,.38,.53]],
  largeBarracksScaffold:[[carpenter,.4,.64],[mason,.55,.56]],
  'side-largeBarracksScaffold':[[carpenter,.31,.64],[mason,.43,.55]],
  palaestra:[[marching,.45,.57],[marching,.35,.64],[shieldDrill,.54,.68],[shieldDrill,.44,.75]],
  'side-palaestra':[[marching,.39,.52],[marching,.255,.565],[shieldDrill,.17,.65],[shieldDrill,.39,.76]],
  gymnasium:[[discus,.39,.60],[weights,.67,.62],[weights,.52,.73]],
  'side-gymnasium':[[weights,.34,.46],[weights,.48,.49],[discus,.31,.59]],
  quarry:[[mason,.47,.93]], 'back-quarry':[[mason,.39,.52]],
  timber:[[carpenter,.59,.95]], 'back-timber':[[carpenter,.68,.88]],
  plot:[[farmer,.48,.61]],
  kiln:[[potter,.738,.747]], 'side-kiln':[[potter,.305,.72]],
  market:[[seller,.414,.716],[buyer,.537,.743]],
  'side-market':[[seller,.47,.62],[buyer,.58,.66]],
  // Customers at the tavern's tables, people in the square and workers at the new trades.
  tavern:[[buyer,.34,.8],[seller,.5,.86],[buyer,.62,.83]],
  square:[[buyer,.36,.6],[seller,.6,.64],[buyer,.47,.74]],
  'back-square':[[buyer,.4,.62],[seller,.58,.7]],
  blacksmith:[[{sheet:'workshop-workers',row:0,size:18,rate:8,frames:[0,0,1,2,3,3,2,1]},.517,.823]],
  olivePress:[[{sheet:'workshop-workers',row:1,size:17,rate:4,frames:[0,1,2,3,3,2,1,0]},.46,.78]],
  sheepfold:[[{sheet:'workshop-workers',row:2,size:16,rate:3,frames:[0,0,1,2,3,3,2,1]},.61,.75]],
  stables:[[{sheet:'workshop-workers',row:3,size:17,rate:5,frames:[0,1,2,3,2,1]},.55,.715]],
  lookout:[[{sheet:'colony-workers',row:0,size:15,rate:3,frames:[0,0,1,2,2,3,3,3,2,1]},.55,.44]],
  depot:[[{sheet:'colony-workers',row:1,size:16,rate:4,frames:[0,1,2,3,3,2,1,0]},.54,.61]],
  ropewalk:[[{sheet:'colony-workers',row:2,size:17,rate:5,frames:[0,1,2,3,3,2,1]},.485,.704]],
  shipyard:[[carpenter,.36,.78],[mason,.56,.7]],
  winery:[[vintner,.5,.78]]
}
const priest={sheet:'colony-workers',row:3,size:16,rate:3,frames:[0,0,1,2,3,3,1,0]}
for(const id of Object.keys(gods))workplaces['shrine-'+id]=[[priest,.405,.81]]
function drawWorkers(c,o,t){
  const offset=o.b.i*13+o.b.j*7
  c.save();c.translate(o.x,o.y+o.w*o.base)
  if(o.flip)c.scale(-1,1)
  for(const [{sheet='farm-and-market',shadow=4,row,size,rate,frames},x,y] of workplaces[o.image]){
    const tick=Math.floor(t*rate+offset)
    c.save();c.translate((x-.5)*o.w,(y-1)*spriteHeight(o))
    ellipse(c,1,-1,shadow,1.6,'#39211570')
    citizenFrame(c,art[sheet],row,frames[(tick%frames.length+frames.length)%frames.length],size)
    c.restore()
  }
  c.restore()
}
const hauling=[0,0,1,2,3,3,3,2,1]
function netFrame(t){
  return hauling[Math.floor(Math.abs(t)*4)%hauling.length]
}
// The rear paintings put the seaward end of each pier at the upper right.
function waterfront(c,o,t){
  const rear=o.image!==o.name
  const time=t+Math.abs(o.b.i*13+o.b.j*7)
  c.save();c.translate(o.x,o.y+o.w*o.base)
  if(o.flip)c.scale(-1,1)
  c.translate(-o.w/2,-spriteHeight(o))
  if(o.name==='fishery'){
    c.translate(o.w*(rear?.74:.48),spriteHeight(o)*(rear?.295:.665))
    ellipse(c,-3,-1,5,1.5,'#39211570')
    citizenFrame(c,art.waterfront,3,netFrame(time),18)
  }else{
    // Step towards the next crate, lift it, cross the pier and set it down.
    const returning=time%10>=5,u=time%5
    const step=clamp((u-1.4)/2.8,0,1)
    const progress=.16*Math.min(1,u/.6)+.84*step
    const along=returning?1-progress:progress
    const x=rear?.57+.29*along:.59-.41*along
    const y=rear?.43-.27*along:.49+.27*along
    c.translate(x*o.w,y*spriteHeight(o))
    if(rear===returning)c.scale(-1,1)
    const row=u<.6?2:u<1.4||u>=4.2?0:1
    const frame=row===0?Math.min(3,Math.floor(Math.min(u-.6,5-u)*5)):
      row===2?Math.floor(u*4/.6):Math.floor(step*20)%4
    ellipse(c,0,-1,4,1.5,'#39211570')
    citizenFrame(c,art.waterfront,row,frame,18)
  }
  c.restore()
}
// The audience and actors use the theatre painting's own coordinates.
function audienceSeats(rows){
  const {inner,outer,from,to}=rows,seats=[],order=random(7421)
  for(let r=0;r<6;r++){
    const f=r/5,[cx,cy,rx,ry]=inner.map((v,n)=>v+(outer[n]-v)*f)
    const count=[6,9,12,15,19,23][r]
    for(let n=0;n<count;n++){
      const a=(from+(to-from)*(n+.5)/count)*Math.PI/180
      const x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a)
      seats.push({x,y,order:order(),look:Math.floor(order()*4),flip:x>(rows.stage[0][0]+rows.stage[1][0])/2,back:y>rows.stage[1][1]-4})
    }
  }
  return seats
}
const seatCache={}
function audience(c,o,show,t){
  const rows=seating[o.image]
  if(!rows||!show.fill)return
  const img=art[o.image],h=spriteHeight(o)
  seatCache[o.image]??=audienceSeats(rows)
  const all=seatCache[o.image],count=Math.round(Math.min(all.length,show.seats*1.4)*show.fill)
  const taken=[...all].sort((a,b)=>a.order-b.order).slice(0,count).sort((a,b)=>a.y-b.y)
  c.save();c.translate(o.x,o.y+o.w*o.base);if(o.flip)c.scale(-1,1)
  c.translate(-o.w/2,-h);c.scale(o.w/img.width,h/img.height)
  const playing=show.phase==='playing'
  const size=Math.min(12*img.width/o.w,24)
  for(const seat of taken){
    const phase=seat.order*31
    const lean=show.laughing?.12*Math.sin(t*11+phase):show.applause?.09*Math.sin(t*8+phase):playing?.035*Math.sin(t*1.5+phase):0
    ellipse(c,seat.x+1,seat.y-1,size*.31,size*.09,'#3b2a1f66')
    c.save();c.translate(seat.x,seat.y);if(seat.flip)c.scale(-1,1)
    c.transform(1,0,lean,1,0,0)
    citizenFrame(c,art['citizens-at-work'],seat.back?1:0,seat.look,size)
    c.restore()
  }
  if(playing){
    // Two masked actors and a lyre player.
    rows.stage.forEach(([sx,sy],n)=>{
      // Actors keep the 17-pixel height of the walkers at any theatre size.
      const picture=art[['actor','actor','bard'][n]],ah=17*img.width/o.w,aw=picture.width/picture.height*ah
      const step=n<2?Math.sin(t*.7+n*2.4)*10:0,face=n<2?Math.cos(t*.7+n*2.4)<0:false
      c.save();c.translate(sx+step,sy-Math.abs(Math.sin(t*5+n))*1.2)
      if(face!==(n===1))c.scale(-1,1)
      ellipse(c,1,0,9,2.6,'#3b2a1f70')
      c.drawImage(picture,-aw/2,-ah,aw,ah)
      c.restore()
    })
  }
  c.restore()
}
function petals(c,centre,t,id){
  const {colours}=festivals[id]
  c.save()
  for(let n=0;n<56;n++){
    const drift=t*.92+n*93,fall=(n*.618+t*(.16+.024*(n%5)))%1
    const x=centre.x+Math.cos(n*31)*72+Math.sin(drift)*9
    const y=centre.y+30-Math.abs(x-centre.x)*.38+10*Math.sin(n*41)-(1-fall)*55
    c.globalAlpha=Math.min(1,fall*6,(1-fall)*8)
    ellipse(c,x,y,1.22,.32+.48*Math.abs(Math.sin(drift)),colours[n%3],drift*2)
  }
  c.restore()
}
function obscures(o,walker){
  if(walker.onPier&&o.b===walker.site)return false
  if(o.y<=walker.y||Math.abs(o.x-walker.x)>o.w*.43)return false
  return spriteBottom(o,walker.x)-spriteHeight(o)<walker.y-8
}
function weather(c,region,t,w,h){
  c.save();c.setTransform(1,0,0,1,0,0)
  // Fever and blockade have no weather of their own. The mistral drives
  // pale dust and leaves across the city.
  if(region==='propontis'||region==='iberia'){c.restore();return}
  const snow=region==='cimmeria',rain=region==='ionia',dust=region==='cyrene'||region==='liguria'
  c.fillStyle=snow?'#b8dcf846':rain?'#2a446246':region==='liguria'?'#dfe4d02a':dust?'#f0a24c30':'#4a354343'
  c.fillRect(0,0,w,h)
  c.strokeStyle='#bcdcf599';c.lineWidth=1.1
  for(let k=1;k<360;k++){
    const x=((k*.6374+Math.sin(k*123)+2+t*(rain?.19:dust?.115:.021))%1)*w
    const y=((k*.5182+Math.sin(k*98)+2+t*(rain?.52:dust?.004:.052))%1)*h
    if(rain){c.beginPath();c.moveTo(x,y);c.lineTo(x+4,y+12);c.stroke()}
    else ellipse(c,x,y,dust?9:1+k%3*.55,dust?.85:1+k%3*.55,snow?'#ffffffbb':region==='liguria'?'#eef0dc88':dust?'#fcde9588':'#68524baa')
  }
  c.restore()
}
export class Scene {
  constructor(canvas,mini){
    this.canvas=canvas;this.mini=mini
    this.ctx=canvas.getContext('2d',{alpha:false})
    this.bed=document.createElement('canvas')
    this.view=projection(0)
    this.zoom=1;this.x=514;this.y=483
    this.openings=new WeakMap()
    this.grid=false;this.plan=false;this.overlay=null;this.shapes=[];this.anim=0;this.resize();this.home()
  }
  resize(){
    this.w=innerWidth;this.h=innerHeight
    this.dpr=this.fast?1:Math.min(2,devicePixelRatio||1)
    this.canvas.width=this.w*this.dpr;this.canvas.height=this.h*this.dpr
    this.portrait=this.h>this.w
    this.base=this.portrait?Math.max(this.w/690,this.h/895):Math.max(this.w/1030,this.h/602)
    this.zoomTo(this.zoom)
  }
  // Fast graphics draw at one pixel per screen point, so a high-density screen
  // paints a quarter of the pixels, and leave out the sea sparkles and gulls.
  setFast(fast){
    this.fast=fast
    this.resize()
    this.groundId=null
  }
  pan(x,y){
    this.pivot=null
    const a=this.w/(2*this.scale),b=this.h/(2*this.scale)
    this.x=clamp(x,a,Math.max(a,this.view.width-a));this.y=clamp(y,b,Math.max(b,this.view.height-b))
  }
  panTo(target,dx=0,dy=0){
    const p=this.view.project(target)
    this.pan(p.x+dx,p.y+dy)
  }
  rotate(direction){
    // At the edge, one view may have to clamp further in than the next.
    // Keep the original centre and zoom until the player moves the camera.
    const pivot=this.pivot||{at:this.view.unproject(this.x,this.y),zoom:this.zoom}
    this.view=projection((this.view.turn+direction+4)%4)
    this.zoomTo(pivot.zoom)
    this.panTo(pivot.at)
    this.pivot=pivot
    this.layout()
  }
  home(){this.zoomTo(1);this.panTo({x:this.portrait?406:514,y:483})}
  seeEtna(){
    this.zoomTo(this.portrait?4.8:Math.max(2.15,2.9/this.base))
    this.panTo(vent,-this.w*.14/this.scale)
  }
  zoomTo(z,x=this.w/2,y=this.h/2){
    const at=this.viewPoint(x,y)
    this.zoom=clamp(z,Math.max(this.w/this.view.width,this.h/this.view.height)/this.base,5)
    this.scale=this.base*this.zoom
    if(Number.isFinite(at.x)) this.pan(at.x-(x-this.w/2)/this.scale,at.y-(y-this.h/2)/this.scale)
    else this.pan(this.x,this.y)
  }
  viewPoint(x,y){return {x:this.x+(x-this.w/2)/this.scale,y:this.y+(y-this.h/2)/this.scale}}
  world(x,y){
    const p=this.viewPoint(x,y)
    return this.view.unproject(p.x,p.y)
  }
  screen(x,y){return {x:(x-this.x)*this.scale+this.w/2,y:(y-this.y)*this.scale+this.h/2}}
  hit(x,y,people=true) {
    const z=this.viewPoint(x,y)
    const at=this.view.unproject(z.x,z.y)
    const lot=this.s.occ.get(signature(tile(at.x,at.y)))
    if(this.plan)return lot
    if(people){
      const radius=Math.max(5,9/this.scale)
      const citizen=this.walking?.filter(o=>Math.abs(z.x-o.x)<(o.horse?14:radius)&&Math.abs(z.y-o.y+8)<Math.max(9,radius))
        .sort((a,b)=>Math.hypot(z.x-a.x,z.y-a.y+8)-Math.hypot(z.x-b.x,z.y-b.y+8))
        .find(p=>p.k===this.trackedKey||!this.shapes.some(o=>o.b&&obscures(o,p)))
      if(citizen)return citizen
      const ship=this.ship
      if(ship&&this.visit&&ship.alpha>.3&&Math.hypot((z.x-ship.x)/(.46*ship.w),(z.y-ship.y+ship.w*.3)/(.44*ship.w))<1)
        return ship.trader||this.visit.site
    }
    for(let k=this.shapes.length-1;k>=0;k--){
      const o=this.shapes[k]
      if(!o.b) continue
      const h=spriteHeight(o)
      const u=(z.x-o.x)/o.w,v=(spriteBottom(o,z.x)-z.y)/h
      if(Math.abs(u)<.41&&v>.08&&v<.88&&Math.abs(u)+Math.abs(.5-v)*.65<.61)return o.b
    }
    return lot
  }
  updatePeople(g,s){
    this.locals=residents(s)
    for(const p of this.locals)p.path=p.path.map(this.view.project)
    this.walking=walk(this.locals,g.pop,this.anim,performance(g,s))
  }
  update(g,s){
    this.g=g;this.s=s
    const rand=random(65);this.sparks=[]
    for(let k=0;k<3200;k++){
      const x=rand()*1240,y=rand()*1024
      if(y>shore(g.region,x)+28)this.sparks.push({x,y,a:rand()*6.28,w:rand()*4+.26})
    }
    this.layout()
  }
  paintGround(){
    const {bed,view,g,s}=this
    const width=Math.ceil(view.width*2),height=Math.ceil(view.height*2)
    if(bed.width!==width||bed.height!==height){bed.width=width;bed.height=height}
    const c=bed.getContext('2d')
    c.setTransform(width/view.width,0,0,height/view.height,0,0)
    c.imageSmoothingQuality='high'
    this.groundSeason=g.turn%4
    this.cliffs=coast(c,art,g.region,view,this.groundSeason)
    this.groundVersion=(this.groundVersion||0)+1
    c.transform(...view.matrix)
    ground(c,g,s)
  }
  paintScreenGround(c,q){
    const {view}=this
    c.setTransform(q,0,0,q,this.canvas.width/2-this.x*q,this.canvas.height/2-this.y*q)
    // As before the ground was cached, the bed keeps the previous frame's low smoothing.
    c.imageSmoothingQuality='low'
    if(!view.turn&&this.g.region==='sicily')drawSyracuse(c,art,this.groundSeason)
    c.drawImage(this.bed,0,0,view.width,view.height)
    // Beyond the ground cache's resolution, resolve fine brushwork at screen scale.
    if(q>2){
      const left=this.x-this.w/(2*this.scale),top=this.y-this.h/(2*this.scale)
      const right=left+this.w/this.scale,bottom=top+this.h/this.scale
      c.save()
      clipGrass(c,this.g.region,view)
      c.scale(.16,.16)
      c.globalAlpha=Math.min(.55,(q-2)*.17)
      c.globalCompositeOperation='overlay'
      c.fillStyle=c.createPattern(art.terrainDetail,'repeat')
      c.fillRect(left/.16,top/.16,(right-left)/.16,(bottom-top)/.16)
      c.restore()
      // Draw only the cliffs and trees that reach the screen.
      drawCliffs(c,this.cliffs.filter(o=>o.x+o.w/2>left&&o.x-o.w/2<right&&o.y>top&&o.y-o.h<bottom))
    }
  }
  updateStorage(){
    const displays=storageDisplays(this.g,this.s)
    for(const o of this.shapes)if(o.name==='yard'||o.name==='warehouse')o.loads=displays.get(o.b)
  }
  layout(){
    const {g,s,view}=this,{point}=view
    this.miniId=null
    this.paintGround()
    this.updatePeople(g,s)
    this.shapes=s.scenery.map(o=>({...o,...view.project(o),name:g.region==='cimmeria'&&o.name==='pine'?'firs':o.name}))
    // Set the copper marker into the painted headland without a second hill.
    const headland=(i,j)=>!view.turn&&g.region==='sicily'&&i===29&&j===10
    for(const [i,j] of regions[g.region].hills){
      if(headland(i,j))continue
      this.shapes.push({...point(i,j),name:'hill',w:107,base:.19,flip:i%2===0})
    }
    for(const type of mines)for(const [i,j] of deposits(g.region,type)){
      const {x,y}=point(i,j)
      const marker=headland(i,j)?{x:x-4,y:y+17,w:26}:{x:x-8,y:y+10,w:33}
      this.shapes.push({...marker,name:type==='ironMine'?'ironOre':'copperOre',base:.14})
    }
    for(const b of g.buildings)this.shapes.push(...spriteList(b,s,view))
    this.shapes.push(...wallShapes(g,s,view))
    this.updateStorage()
    this.shapes.sort((a,b)=>a.y-b.y)
    this.groundTiles=[]
    for(let i=-44;i<66;i++)for(let j=-54;j<=36;j++){
      if(land(g.region,i,j))this.groundTiles.push({i,j,...point(i,j)})
    }
  }
  // Time each frame so ?fps and the performance check can report the cost of drawing.
  draw(options){
    const start=globalThis.performance.now()
    this.paint(options)
    const times=this.drawTimes??=[]
    times.push(globalThis.performance.now()-start)
    if(times.length>120)times.shift()
    this.drawCount=(this.drawCount||0)+1
  }
  paint({tool,preview,selected,hover,choices,survey}){
    const c=this.ctx,t=this.anim,g=this.g,s=this.s,q=this.scale*this.dpr
    // Keep the original footprints, hit areas and mirrored views in every season.
    const season=g.turn%4
    if(this.groundSeason!==season)this.paintGround()
    const paintings=[seasonalArt.spring,null,seasonalArt.autumn,
      g.region==='cimmeria'?seasonalArt.snow:seasonalArt.winter][season]
    const {view}=this,{point}=view
    // The ground only changes when the camera moves or the city is laid out
    // again, so it is kept at screen size and copied on the other frames.
    const ground=this.screenGround??=document.createElement('canvas')
    const id=[this.x,this.y,q,this.canvas.width,this.canvas.height,this.groundVersion].join()
    if(this.groundId!==id){
      if(ground.width!==this.canvas.width||ground.height!==this.canvas.height){
        ground.width=this.canvas.width;ground.height=this.canvas.height
      }
      this.paintScreenGround(ground.getContext('2d',{alpha:false}),q)
      this.groundId=id
    }
    c.setTransform(1,0,0,1,0,0)
    c.drawImage(ground,0,0)
    c.setTransform(q,0,0,q,this.canvas.width/2-this.x*q,this.canvas.height/2-this.y*q)
    if(g.region==='sicily')etna(c,t,s,view.project(vent))
    const ship=this.ship=this.plan?null:visitFrame(g,this.visit,view)
    if(!this.fast)sea(c,t,this.sparks,view,{x:this.x,y:this.y,rx:this.w/(2*this.scale)+8,ry:this.h/(2*this.scale)+8})
    if(this.plan||this.grid||tool&&tool!=='remove'){
      c.beginPath()
      for(const {x,y} of this.groundTiles){
        c.moveTo(x-DX,y);c.lineTo(x,y-DY);c.lineTo(x+DX,y)
      }
      c.strokeStyle='#4b422e63';c.lineWidth=.88/this.scale;c.stroke()
    }
    if(this.plan){
      for(const b of g.buildings){
        const a=center(b),{x,y}=point(a.i,a.j),n=size(b)
        const road=b.type==='road',connected=s.connected(b)
        diamond(c,x,y,n*DX,n*DY)
        c.fillStyle=road?(connected?'#ffe098':'#ed9263'):'#192f40ed'
        c.fill()
        c.strokeStyle=road?'#754b32':connected?'#e9c584':'#ff7656'
        c.lineWidth=(road?1:1.8)/this.scale
        c.stroke()
      }
    }
    if(this.overlay)this.coverage(c,'ranges')
    if(survey)drawRoute(c,view,survey.tiles,this.scale)
    else if(s.wall&&(this.overlay==='walls'||selected?.type==='wall'))drawRoute(c,view,s.wall.tiles,this.scale,s.wall)
    const focus=tool?preview?.target:selected||hover
    if(focus?.type){
      const {i,j}=center(focus),{x,y}=point(i,j)
      const gap=Math.min(3,5/this.scale)
      diamond(c,x,y,size(focus)*DX+gap,size(focus)*DY+gap*DY/DX)
      c.strokeStyle=tool?'#ff6a49':'#fff3a8';c.lineWidth=2.25/this.scale;c.stroke()
    }
    c.imageSmoothingQuality='medium'
    const show=this.plan?null:performance(g,s)
    this.walking=this.plan?[]:walk(this.locals,g.pop,t,show)
    if(ship?.trader)this.walking.push(ship.trader)
    const items=this.plan?[]:this.shapes.concat(this.walking)
    if(ship)items.push(ship)
    this.boats=this.plan?[]:[...fishingBoats(g,s,view,t),...galleys(g,s,view,t)]
    items.push(...this.boats)
    items.sort((a,b)=>a.y-b.y)
    const tracked=this.walking.find(o=>o.k===selected?.k)
    this.trackedKey=tracked?.k
    const rx=this.w/(2*this.scale)+120,ry=this.h/(2*this.scale)+265
    for(const o of items){
      // A tall wonder can still fill the screen after its base has left it.
      if(wonders[o.b?.type]){
        const bottom=o.y+o.w*o.base
        if(Math.abs(o.x-this.x)>this.w/(2*this.scale)+o.w/2+12||
          Math.abs(bottom-spriteHeight(o)/2-this.y)>this.h/(2*this.scale)+spriteHeight(o)/2+16)continue
      }else if(Math.abs(o.x-this.x)>rx||Math.abs(o.y-this.y)>ry)continue
      if(o===ship){
        merchantShip(c,o,t,focus===this.visit.site||focus?.k===this.visit.person.k)
        continue
      }
      if(o.sailing){sailingBoat(c,o,t);continue}
      if(o.strip){wallStrip(c,o);continue}
      if(o.wallWorker){
        const img=art[o.image],h=15,bob=Math.abs(Math.sin(t*5+o.k*2))
        c.save();c.translate(o.x,o.y-bob*.8);if(Math.sin(t*.4+o.k)<0)c.scale(-1,1)
        ellipse(c,0,0,4,1.4,'#55342177');c.drawImage(img,-h*img.width/img.height/2,-h,h*img.width/img.height,h);c.restore()
        continue
      }
      if(o.k!==undefined){
        if(o.k!==selected?.k&&!o.onPier)walker(c,o,t,o.k===hover?.k)
        continue
      }
      if(o.name==='trench'&&o.b.work>=requiredWorkers*2){
        o.name='footings';o.image=facing(o.name,view.turn).name
      }
      if(tracked&&obscures(o,tracked)){
        c.save();c.globalAlpha=.28;sprite(c,o,false,paintings);c.restore()
      }else if(focus&&focus===o.b){
        c.save();c.shadowColor=tool?'#f7421d':'#ffea84';c.shadowBlur=11;sprite(c,o,true,paintings);c.restore()
      }else sprite(c,o,true,paintings)
      if(wonders[o.b?.type])construction(c,o,t,g,s,view)
      if(o.b&&(s.staff>0||o.b.buildLeft>0)&&s.connected(o.b)){
        const picking=o.name==='vineyard'||o.name==='orchard'
        if(workplaces[o.image]&&(!picking||season===1||season===2))drawWorkers(c,o,t)
        if((o.name==='harbour'&&!o.b.buildLeft&&s.portProfit>0)||(o.name==='fishery'&&s.catchSize>0))waterfront(c,o,t)
      }
      if(o.b?.type==='theatre'&&show?.sites.includes(o.b))audience(c,o,show,t)
      if(this.openings.has(o.b)){
        const age=t-this.openings.get(o.b)
        if(age>=0&&age<1){
          c.save()
          c.globalAlpha=.5*(1-age)
          for(let k=-4;k<=4;k++){
            const x=o.x+k*(9+age*4),y=o.y+16-Math.abs(k)*3-age*(15+5*Math.cos(k))
            ellipse(c,x,y,6+age*9,4+age*6,'#f6dfbb')
          }
          c.restore()
        }
      }
    }
    if(s.festival&&!this.plan)petals(c,point(0,0),t,s.festival.id)
    if(ship?.trader?.onPier&&tracked!==ship.trader)walker(c,ship.trader,t,hover?.k===ship.trader.k)
    if(tracked)walker(c,tracked,t,true)
    if(choices.length){
      const port=coastal(tool),forest=tool==='timber'
      c.fillStyle=wonders[tool]?'#ffe69a36':mines.includes(tool)?'#ffb34d99':port?'#16d2ec80':forest?'#11624d70':'#28cbeb85'
      c.strokeStyle=forest?'#caffb588':'#ebffff';c.lineWidth=1/this.scale
      if(mines.includes(tool)){
        c.save()
        for(const [i,j] of deposits(g.region,tool)){
          const {x,y}=point(i,j)
          ellipse(c,x,y-54,17,17,'#112f40')
          c.strokeStyle='#ffcf71';c.lineWidth=1.2;c.stroke()
          c.drawImage(art[tool==='ironMine'?'ironOre':'copperOre'],x-12,y-65,24,22)
        }
        c.restore()
      }
      for(const {x,y} of choices){
        if(Math.abs(x-this.x)>rx||Math.abs(y-this.y)>ry)continue
        diamond(c,x,y);c.fill();c.stroke()
      }
    }
    for(const b of g.buildings) if(b.type!=='road'&&!s.connected(b)&&!b.burned){
      const {i,j}=center(b),{x,y}=point(i,j)
      const h=this.plan?y:y-size(b)*14
      ellipse(c,x,h,8,8,'#963f21');c.lineWidth=1;c.strokeStyle='#f5cb70';c.stroke()
      c.font='bold 12px sans-serif';c.fillStyle='white';c.textAlign='center';c.fillText('!',x,h+4)
    }
    if(this.overlay)this.coverage(c,'homes')
    if(preview){
      const p=preview, bad=p.error||tool==='remove'
      if(tool==='market'||tool==='fountain'||tool==='physician'||tool==='park'){
        const {i,j}=center(p),{x,y}=point(i,j)
        const radius=tool==='market'?10:9
        if(tool!=='park'){
          ellipse(c,x,y,DX*radius*Math.SQRT2,DY*radius*Math.SQRT2,'#82dbfe20')
          c.strokeStyle='#f4f5ceaa';c.lineWidth=1.25; c.stroke()
        }
        for(const b of s.homes.keys()){
          const h=center(b)
          if(tool==='park'?!neighbours(p,b):Math.hypot(h.i-i,h.j-j)>radius)continue
          const a=point(h.i,h.j)
          ellipse(c,a.x,this.plan?a.y:a.y-38,5,5,'#296845');c.strokeStyle='#ceffac';c.stroke()
        }
      }
      // The connecting road is shown in gold before it is paid for.
      for(const tile of p.route||[]){
        const {x,y}=point(tile.i,tile.j);diamond(c,x,y)
        c.fillStyle=p.error?'#ed412966':'#ffd36ab8';c.fill()
        c.strokeStyle='#fff1c2';c.lineWidth=1.1/this.scale;c.stroke()
      }
      for(const tile of p.tiles){
        const {x,y}=point(tile.i,tile.j);diamond(c,x,y)
        // An occupied site shows only the tiles in the way in red.
        const red=bad&&(tool==='remove'||!p.blocked?.length||p.blocked.includes(tile))
        c.fillStyle=red?'#ed412988':'#56efac88';c.fill()
        c.strokeStyle=red?'#ffbd95':'#eeffcd';c.lineWidth=1.3/this.scale;c.stroke()
      }
      if(tool!=='remove'&&tool!=='road'){
        c.globalAlpha=p.error?.5:.84
        for(const o of spriteList(p,s,view).sort((a,b)=>a.y-b.y))sprite(c,o,false,paintings)
        c.globalAlpha=1
      }
    }
    c.imageSmoothingQuality='low'
    if(!this.fast)gulls(c,t,this)
    if(s.weather)weather(c,g.region,t,this.canvas.width,this.canvas.height)
    this.drawMini()
  }
  // Coverage overlay: shade each working service's range, then mark every home served (green) or not (red).
  coverage(c,pass){
    const {point}=this.view
    if(overlays[this.overlay].walls){
      // Label each side with the protection it gives against raiders.
      if(pass!=='homes'||!this.s.wall)return
      for(const sec of this.s.wall.sections){
        if(!sec.len)continue
        const mid=sec.list[Math.floor(sec.list.length/2)],{x,y}=point(mid.i,mid.j)
        const text=sec.name+' · '+sec.protection+'%'
        c.font='bold 10px sans-serif';c.textAlign='center'
        const w=c.measureText(text).width+10
        c.fillStyle='#14232cdd';c.fillRect(x-w/2,y-46,w,15)
        c.fillStyle=sec.protection>=65?'#9ff0b4':sec.protection>=10?'#ffe08a':'#ffb1a0';c.fillText(text,x,y-35)
      }
      return
    }
    const {type,radius,colour,flag}=overlays[this.overlay],g=this.g,s=this.s
    if(pass==='ranges'){
      for(const b of g.buildings)if(b.type===type&&s.live.has(b)){
        const {x,y}=point(center(b).i,center(b).j)
        ellipse(c,x,y,DX*radius*Math.SQRT2,DY*radius*Math.SQRT2,colour+'47')
        c.strokeStyle='#1d160b99';c.lineWidth=4/this.scale;c.stroke()
        c.strokeStyle=colour;c.lineWidth=2/this.scale;c.stroke()
      }
      return
    }
    for(const [b,home] of s.homes){
      const {x,y}=point(center(b).i,center(b).j),ok=home[flag]
      const markerY=this.plan?y:y-38
      ellipse(c,x,markerY,5.5,5.5,ok?'#2f7d4a':'#a3301f')
      c.strokeStyle=ok?'#d6ffb8':'#ffc3a8';c.lineWidth=1.2;c.stroke()
      c.font='bold 8px sans-serif';c.fillStyle='white';c.textAlign='center';c.fillText(ok?'✓':'✕',x,markerY+2.8)
    }
  }
  // The minimap's landscape and buildings change only when the city, season
  // or bearing does, so they are kept in a canvas and only the view's
  // rectangle is drawn on every frame.
  drawMini(){
    const c=this.mini.getContext('2d'),g=this.g,n=this.mini.width
    const id=[g.region,g.turn%4,this.view.turn,g.buildings.length,n].join()
    if(!this.miniBase||this.miniId!==id){
      this.miniBase??=document.createElement('canvas')
      this.miniBase.width=this.miniBase.height=n
      this.paintMini(this.miniBase.getContext('2d'))
      this.miniId=id
    }
    c.setTransform(1,0,0,1,0,0)
    c.drawImage(this.miniBase,0,0)
    c.setTransform(n/this.view.width,0,0,n/this.view.height,0,0)
    const w=this.w/this.scale,h=this.h/this.scale
    c.lineWidth=13;c.strokeStyle='#312c2377';c.strokeRect(this.x-w/2,this.y-h/2,w,h)
    c.lineWidth=8;c.strokeStyle='#fff4c9';c.strokeRect(this.x-w/2,this.y-h/2,w,h)
  }
  paintMini(c){
    const g=this.g,n=c.canvas.width
    c.setTransform(n/this.view.width,0,0,n/this.view.height,0,0)
    c.save();c.transform(...this.view.matrix)
    c.drawImage(landscape(art,g.region,g.turn%4),0,0,W,H)
    c.fillStyle='#07274033';c.fillRect(0,0,W,H)
    for(const b of g.buildings){
      const {i,j}=center(b),{x,y}=point(i,j)
      c.fillStyle=wonders[b.type]?'#ffd563':b.type==='road'?'#f7d094':b.type==='hall'?'#fff3af':'#b55325'
      const w=size(b)*8
      c.fillRect(x-w,y-w*.72,w*2,w*1.44)
    }
    c.restore()
  }
}
