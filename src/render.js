import {point,tile,land,key,dirs,clamp,shore,random,regions,W,H,DX,DY} from './world.js'
import {projection,facing} from './view.js'
import {coast,vent} from './coast.js'
import {wonders,currentPhase,requiredWorkers} from './wonders.js'
import {mines} from './metals.js'
import {residents,walk} from './people.js'
import {visitFrame} from './visits.js'
import {festivals} from './festivals.js'
import {gulls} from './gulls.js'
import {performance,seating} from './theatre.js'
import {size,center,signature,neighbours,coastal,gods,deposits} from './game.js'

export const art={}
export async function loadArt(){
  await Promise.all(Object.entries(ART).map(async ([id,url])=>{
    const img=new Image()
    img.src=url
    await img.decode()
    art[id]=img
  }))
}
function diamond(c,x,y,w=DX,h=DY){
  c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.lineTo(x-w,y);c.closePath()
}
function ellipse(c,x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill()
}
function glow(c,x,y,w,h,color,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h)
  const gradient=c.createRadialGradient(0,0,.15,0,0,1)
  gradient.addColorStop(0,color);gradient.addColorStop(1,'rgba(40,31,12,0)')
  ellipse(c,0,0,1,1,gradient);c.restore()
}
export const overlays={
  water:{label:'Water',type:'fountain',radius:9,colour:'#5cc8f5',flag:'wet'},
  market:{label:'Markets',type:'market',radius:10,colour:'#ff9a3c',flag:'market'},
  health:{label:'Physicians',type:'physician',radius:9,colour:'#ef8fb0',flag:'care'}
}
const homeDesigns=[
  ['shanty','shantyStraw','shantyClay','shantyReed'],
  ['house','cottages','houseAwning','houseTerrace','houseVine'],
  ['townhouse','townhousePergola','residence','townhouseGallery','townhouseLoggia'],
  ['villa','villaOlive','villaPool','villaTerrace'],
  ['noble','nobleCrimson','nobleFountain','nobleGarden']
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
export function spriteList(b,s,view){
  const {i,j}=center(b),{x,y}=point(i,j)
  const item=(name,w,dx=0,dy=0,base=.22,flip=false)=>{
    const angle=facing(name,view.turn,flip)
    return {name,image:angle.name,w,...view.project({x:x+dx,y:y+dy}),base,flip:angle.flip,b}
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
    // Centre the stepped bases on the plot. Athena and Apollo face opposite
    // directions and their stairs project past different sides of the plinth.
    case 'athena':case 'apollo':{
      const athena=b.type==='athena'
      const temple=athena?item('hall',112,1,0,.212):item('apollo',108,-2,0,.22)
      if(temple.image===temple.name)temple.slope=athena?.085:-.15
      if(athena)temple.h=111
      return [temple]
    }
    case 'demeter':return [item('demeter',111,0,0,.19)]
    case 'poseidon':return [{...item('poseidon2',128,0,0,DY/(2*DX)),h:114}]
    case 'barracks':return [item('palaestra',96,0,0,.268)]
    case 'gymnasium':return [item('gymnasium',99,0,0,.26)]
    case 'physician':return [item('physician',96,0,0,.26)]
    case 'fishery':return [item('fishery',118,-25,13,.30)]
    case 'theatre':return [item('theatre',129)]
    case 'market':return [item('market',99)]
    // Fit the painted perimeter wall to the 3×3 plot, including its front corner.
    case 'yard':return [{...item('yard',100,1,0,.274),h:81}]
    case 'warehouse':return [item('warehouse',104,0,0,.244)]
    case 'kiln':return [item('kiln',97,0,0,.258)]
    case 'fountain':return [item('fountain',53,0,1,.21)]
    case 'beacon':return [item('beacon',70)]
    case 'orchard':return [item('orchard',105,0,0,.28)]
    case 'stoa':case 'vineyard':case 'silphium':case 'outpost':
      return [item(b.type,99,0,0,.265)]
    case 'road':return []
    default:return [item(b.type,size(b)*32)]
  }
}
// Match the ground plane of the two earthworks to the tile grid. They
// share a plot and switch paintings halfway through the foundation stage.
const groundHeights={trench:.59,footings:.68}
const spriteHeight=o=>o.h??o.w*(groundHeights[o.name]??art[o.image||o.name].height/art[o.image||o.name].width)
const spriteBottom=(o,x)=>o.y+o.w*o.base+(o.slope||0)*(o.flip?-1:1)*(x-o.x)
// Contact edges in the original paintings' pixel coordinates. The far edges
// sit behind the columns, so only the bottom steps cast a visible shadow.
const polygon=points=>c=>{for(const [u,v] of points)c.lineTo(u,v)}
const templeSteps={
  hall:polygon([[12,281],[33,287],[35,295],[171,327],[183,323],[224,334],[364,261],[224,215]]),
  apollo:polygon([[4,323],[147,434],[178,430],[198,445],[417,408],[405,393],[431,387],[431,370],[406,347],[154,291]]),
  poseidon2:polygon([[1,404],[305,576],[609,403],[305,265]]),
  demeter:c=>c.ellipse(225,382,197,65,0,0,2*Math.PI)
}
function templeShadow(c,img,steps,w,h){
  const scale=Math.abs(c.getTransform().a)
  c.save()
  c.translate(-w/2,-h);c.scale(w/img.width,h/img.height)
  c.beginPath();steps(c);c.closePath()
  c.fillStyle='#443021cc'
  c.shadowColor='#412914c9';c.shadowBlur=2*scale;c.shadowOffsetY=.55*scale
  c.fill()
  c.shadowColor='#50371b80';c.shadowBlur=6*scale;c.shadowOffsetX=2*scale;c.shadowOffsetY=1.5*scale
  c.fill()
  c.restore()
}
function sprite(c,o,shadow=true){
  const {name,x,y,w,base,flip}=o,img=art[o.image||name]
  const h=spriteHeight(o),steps=templeSteps[o.image||name]
  if(shadow&&!steps){
    const tree=['pine','olive','cypress','pots'].includes(name)
    if(o.b&&(wonders[o.b.type]||name==='agora'||name==='yard'||o.b.type==='barracks'||o.b.type==='gymnasium')){
      // Keep the shadow tight to the stepped marble edge, even at maximum zoom.
      c.save()
      c.shadowBlur=4*c.getTransform().a
      c.shadowColor='#2c241a99'
      c.shadowOffsetX=2*c.getTransform().a
      c.shadowOffsetY=c.getTransform().a
      if(wonders[o.b.type])diamond(c,x,y+w*.025,w*.42,w*.195)
      else diamond(c,x,y,w*.465,w*.235)
      c.fillStyle='#ae9171';c.fill()
      c.restore()
    }else if(!coastal(name)){
      glow(c,x+w*.15,y+w*.07,w*.57,h*.29,'rgba(25,22,13,.58)',.08)
      if(tree)glow(c,x+h*.27,y+h*.085,h*.61,h*.21,'rgba(26,34,22,.58)',.24)
    }else glow(c,x+7,y+5,w*.58,w*.14,'rgba(10,49,58,.65)',flip?.48:-.48)
  }
  c.save();c.translate(x,y+w*base);if(flip)c.scale(-1,1)
  if(wonders[o.b?.type])c.imageSmoothingQuality='high'
  if(o.slope)c.transform(1,o.slope,0,1,0,0)
  if(steps&&shadow)templeShadow(c,img,steps,w,h)
  c.drawImage(img,-w/2,-h,w,h);c.restore()
}
function pave(c,b,rand){
  const {i,j}=center(b), {x,y}=point(i,j), n=size(b), road=b.type==='road'
  if(wonders[b.type]||coastal(b.type)||['garden','yard','barracks','gymnasium','poseidon','hall','house'].includes(b.type))return
  c.save();c.translate(x,y);c.transform(DX,DY,-DX,DY,0,0)
  const edge=n/2
  if(!road){
    const marble=!!gods[b.type]
    const hues=marble?['#eedabc','#f6e6ce','#ead4b8','#f1dfc6']:['#dfbd85','#d8b980','#d0a972','#dbb87d']
    const inset=marble?.04:.11
    c.fillStyle=marble?'#bd9972':'#bf985f'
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
function sea(c,t,sparks,view){
  for(const p of sparks){
    const k=Math.sin(t*1.9+p.a)
    if(k<.36)continue
    const {x,y}=view.project({x:p.x+Math.sin(t*.7+p.y)*3,y:p.y+Math.cos(p.a+t)*1.4})
    c.globalAlpha=(k-.36)*1.3
    ellipse(c,x,y,p.w,.54,'#edffff',-.12)
    if(k>.93&&p.w>3.5)ellipse(c,x,y,.53,2.1,'#fff')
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
  c.restore()
}
// Each connected harbour keeps a galley at anchor off its jetty, clear of
// the visiting merchants moored at the jetty's end. While trade is
// open, the galley puts to sea, sails over the horizon and returns later.
const voyage=96,castOff=.4,offing=.58,sighted=.72,docked=.9
export function galleys(g,s,view,t){
  const ships=[]
  for(const b of g.buildings){
    if(b.type!=='harbour'||b.burned)continue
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
// The audience on the theatre's rows and the actors in the orchestra,
// drawn in the painting's own pixels so they turn and mirror with it.
// Seated citizens are the walkers' own sprites, cut off at the waist.
// Only figures with empty hands go to the play.
const spectators=['person4','aristocrat','priestess','weaver','labourer','healer','person5']
const seatedHeight=15,seatedShown=.5
function audienceSeats(rows){
  const {inner,outer,from,to}=rows,seats=[]
  for(let r=0;r<6;r++){
    const f=r/5,[cx,cy,rx,ry]=inner.map((v,n)=>v+(outer[n]-v)*f)
    const count=9+r*2
    for(let n=0;n<count;n++){
      const a=(from+(to-from)*(n+.5)/count)*Math.PI/180,order=random(Math.imul(r*1000+n+1,2654435761))
      seats.push({x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a),order:order(),look:Math.floor(order()*spectators.length),flip:order()<.5})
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
  // Citizens keep the size they have in the streets.
  const size=seatedHeight*img.width/o.w
  taken.forEach((seat,n)=>{
    const lift=show.laughing||show.applause?Math.abs(Math.sin(t*13+n*1.7))*3:playing?Math.sin(t*1.3+n)*.6:0
    const picture=art[spectators[seat.look]],sh=picture.height*seatedShown
    const ph=size*seatedShown,pw=size*picture.width/picture.height
    ellipse(c,seat.x+1.5,seat.y,pw*.42,3.2,'#3b2a1f55')
    c.save();c.translate(seat.x,seat.y-lift);if(seat.flip)c.scale(-1,1)
    c.drawImage(picture,0,0,picture.width,sh,-pw/2,-ph,pw,ph)
    c.restore()
  })
  if(playing){
    // Two masked actors and a lyre player.
    rows.stage.forEach(([sx,sy],n)=>{
      const picture=art[['actor','actor','bard'][n]],ah=44,aw=picture.width/picture.height*ah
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
  const snow=region==='cimmeria',rain=region==='ionia',dust=region==='cyrene'
  c.fillStyle=snow?'#b8dcf846':rain?'#2a446246':dust?'#f0a24c30':'#4a354343'
  c.fillRect(0,0,w,h)
  c.strokeStyle='#bcdcf599';c.lineWidth=1.1
  for(let k=1;k<360;k++){
    const x=((k*.6374+Math.sin(k*123)+2+t*(rain?.19:dust?.115:.021))%1)*w
    const y=((k*.5182+Math.sin(k*98)+2+t*(rain?.52:dust?.004:.052))%1)*h
    if(rain){c.beginPath();c.moveTo(x,y);c.lineTo(x+4,y+12);c.stroke()}
    else ellipse(c,x,y,dust?9:1+k%3*.55,dust?.85:1+k%3*.55,snow?'#ffffffbb':dust?'#fcde9588':'#68524baa')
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
    this.grid=false;this.plan=false;this.overlay=null;this.shapes=[];this.anim=0;this.resize();this.home()
  }
  resize(){
    this.w=innerWidth;this.h=innerHeight
    this.dpr=Math.min(2,devicePixelRatio||1)
    this.canvas.width=this.w*this.dpr;this.canvas.height=this.h*this.dpr
    this.portrait=this.h>this.w
    this.base=this.portrait?Math.max(this.w/690,this.h/895):Math.max(this.w/1030,this.h/602)
    this.zoomTo(this.zoom)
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
    coast(c,art,g.region,view)
    c.transform(...view.matrix)
    ground(c,g,s)
  }
  layout(){
    const {g,s,view}=this,{point}=view
    this.paintGround()
    this.updatePeople(g,s)
    this.shapes=s.scenery.map(o=>({...o,...view.project(o),name:g.region==='cimmeria'&&o.name==='pine'?'firs':o.name}))
    for(const [i,j] of regions[g.region].hills){
      this.shapes.push({...point(i,j),name:'hill',w:107,base:.19,flip:i%2===0})
    }
    for(const type of mines)for(const [i,j] of deposits(g.region,type)){
      const {x,y}=point(i,j)
      this.shapes.push({x:x-8,y:y+10,w:33,name:type==='ironMine'?'ironOre':'copperOre',base:.14})
    }
    for(const b of g.buildings)this.shapes.push(...spriteList(b,s,view))
    this.shapes.sort((a,b)=>a.y-b.y)
    this.groundTiles=[]
    for(let i=-44;i<66;i++)for(let j=-54;j<=36;j++){
      if(land(g.region,i,j))this.groundTiles.push({i,j,...point(i,j)})
    }
  }
  draw({tool,preview,selected,hover,choices}){
    const c=this.ctx,t=this.anim,g=this.g,s=this.s,q=this.scale*this.dpr
    const {view}=this,{point}=view
    c.setTransform(q,0,0,q,this.canvas.width/2-this.x*q,this.canvas.height/2-this.y*q)
    c.drawImage(this.bed,0,0,view.width,view.height)
    if(g.region==='sicily')etna(c,t,s,view.project(vent))
    const ship=this.ship=this.plan?null:visitFrame(g,this.visit,view)
    sea(c,t,this.sparks,view)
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
        const road=b.type==='road',connected=s.live.has(b)
        diamond(c,x,y,n*DX,n*DY)
        c.fillStyle=road?(connected?'#ffe098':'#ed9263'):'#192f40ed'
        c.fill()
        c.strokeStyle=road?'#754b32':connected?'#e9c584':'#ff7656'
        c.lineWidth=(road?1:1.8)/this.scale
        c.stroke()
      }
    }
    if(this.overlay)this.coverage(c,'ranges')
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
      if(o.k!==undefined){
        if(o.k!==selected?.k&&!o.onPier)walker(c,o,t,o.k===hover?.k)
        continue
      }
      if(o.name==='trench'&&o.b.work>=requiredWorkers*2){
        o.name='footings';o.image=facing(o.name,view.turn).name
      }
      if(tracked&&obscures(o,tracked)){
        c.save();c.globalAlpha=.28;sprite(c,o,false);c.restore()
      }else if(focus&&focus===o.b){
        c.save();c.shadowColor=tool?'#f7421d':'#ffea84';c.shadowBlur=11;sprite(c,o);c.restore()
      }else sprite(c,o)
      if(wonders[o.b?.type])construction(c,o,t,g,s,view)
      if(show&&o.b?.type==='theatre'&&s.live.has(o.b))audience(c,o,show,t)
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
    for(const b of g.buildings) if(b.type!=='road'&&!s.live.has(b)&&!b.burned){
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
      for(const {i,j} of p.tiles){
        const {x,y}=point(i,j);diamond(c,x,y)
        c.fillStyle=bad?'#ed412988':'#56efac88';c.fill()
        c.strokeStyle=bad?'#ffbd95':'#eeffcd';c.lineWidth=1.3/this.scale;c.stroke()
      }
      if(tool!=='remove'&&tool!=='road'){
        c.globalAlpha=p.error?.5:.84
        for(const o of spriteList(p,s,view).sort((a,b)=>a.y-b.y))sprite(c,o,false)
        c.globalAlpha=1
      }
    }
    c.imageSmoothingQuality='low'
    gulls(c,t,this)
    if(s.weather)weather(c,g.region,t,this.canvas.width,this.canvas.height)
    this.drawMini()
  }
  // Coverage overlay: shade each working service's range, then mark every home served (green) or not (red).
  coverage(c,pass){
    const {point}=this.view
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
  drawMini(){
    const c=this.mini.getContext('2d'),g=this.g,n=this.mini.width
    c.setTransform(n/this.view.width,0,0,n/this.view.height,0,0)
    c.save();c.transform(...this.view.matrix)
    c.drawImage(art[g.region],0,0,W,H)
    c.fillStyle='#07274033';c.fillRect(0,0,W,H)
    for(const b of g.buildings){
      const {i,j}=center(b),{x,y}=point(i,j)
      c.fillStyle=wonders[b.type]?'#ffd563':b.type==='road'?'#f7d094':b.type==='hall'?'#fff3af':'#b55325'
      const w=size(b)*8
      c.fillRect(x-w,y-w*.72,w*2,w*1.44)
    }
    c.restore()
    const w=this.w/this.scale,h=this.h/this.scale
    c.lineWidth=13;c.strokeStyle='#312c2377';c.strokeRect(this.x-w/2,this.y-h/2,w,h)
    c.lineWidth=8;c.strokeStyle='#fff4c9';c.strokeRect(this.x-w/2,this.y-h/2,w,h)
  }
}
