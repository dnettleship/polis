// Each painted keyframe includes the entire costume and equipment. Foot
// anchors are in original atlas pixels so the figure stays planted when
// changing stance. Cut each sheet along its own transparent gutters.
function atlas(sheet,columns,rows,height){
  return (row,feet)=>feet.map(([anchor,foot],i)=>({
    sheet,anchor,foot,height,left:columns[i],top:rows[row],
    w:columns[i+1]-columns[i],h:rows[row+1]-rows[row]
  }))
}
const columns=[0,356,722,1052,1448],rows=[0,358,720,1086]
const blue=atlas('blueRanks',columns,rows,332)
const red=atlas('redRanks',columns,rows,332)
const faction=atlas('factionRanks',[0,313,628,919,1254],[0,314,628,939,1254],300)
const mounted=atlas('nobleCavalry',[0,490,965,1536],[0,483,1024],470)
const citizen=atlas('citizenCavalry',[0,472,960,1536],[0,483,1024],470)
const citizenFrames=[...citizen(0,[[239,457],[713,455],[1226,447]]),...citizen(1,[[240,965],[719,975],[1224,972]])]
// The later sheets sit on a regular grid of 496 × 384 cells, one region per
// row. Each cell lists its column, then the foot anchor, in pose order.
function grid(sheet,height){
  return (row,cells)=>cells.map(([column,anchor,foot])=>({
    sheet,anchor,foot,height,left:column*496,top:row*384,w:496,h:384
  }))
}
const regionalMelee=grid('regionalMelee',325),regionalRanged=grid('regionalRanged',355)
export const cavalryModel=10
const frames=[
  blue(0,[[166,338],[533,335],[856,328],[1215,332]]),
  blue(1,[[163,701],[505,695],[871,700],[1219,695]]),
  blue(2,[[153,1072],[514,1068],[844,1067],[1197,1067]]),
  red(0,[[166,347],[529,348],[869,340],[1215,339]]),
  red(1,[[156,708],[501,704],[876,704],[1214,698]]),
  red(2,[[174,1080],[495,1074],[853,1072],[1191,1072]]),
  faction(0,[[140,307],[454,305],[776,309],[1068,307]]),
  faction(1,[[140,623],[454,621],[776,623],[1068,621]]),
  faction(2,[[140,933],[449,934],[747,932],[1042,931]]),
  faction(3,[[144,1250],[445,1250],[748,1250],[1042,1250]]),
  [...mounted(0,[[248,455],[724,452],[1235,452]]),...mounted(1,[[247,963],[731,971],[1230,969]])],
  // Melee: run, then run with the blade raised, crouch and lunge.
  regionalMelee(0,[[0,245,376],[3,1709,376],[2,1230,377],[1,666,376]]),
  regionalMelee(1,[[0,238,760],[3,1730,760],[2,1217,760],[1,684,760]]),
  regionalMelee(2,[[0,236,1144],[3,1709,1144],[2,1224,1144],[1,657,1144]]),
  // Skirmishers: run, throw, crouch, then the overhead wind-up as a thrust.
  regionalRanged(0,[[0,196,376],[1,672,376],[2,1234,376],[3,1738,376]]),
  regionalRanged(1,[[0,193,760],[1,681,761],[2,1225,761],[3,1738,761]]),
  regionalRanged(2,[[0,197,1144],[1,672,1144],[2,1228,1144],[3,1735,1144]])
]

// The model stays the same when a skirmisher changes stance.
export const raiderModels={
  ionia:{melee:2,ranged:6},
  sicily:{melee:3,ranged:7},
  cyrene:{melee:8,ranged:4},
  cimmeria:{melee:9,ranged:5},
  propontis:{melee:11,ranged:14},
  liguria:{melee:12,ranged:15},
  iberia:{melee:13,ranged:16}
}
function oval(c,x,y,w,h,paint){
  c.fillStyle=paint
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
export function glint(c,x,y,f){
  if(f<=0||f>=1)return
  c.save();c.translate(x,y)
  c.globalAlpha*=1-f
  for(let i=0;i<7;i++){
    c.rotate(2*Math.PI/7)
    c.strokeStyle=i%2?'#ffd053':'#fffce0';c.lineWidth=1.2
    c.beginPath();c.moveTo(0,1+4*f);c.lineTo(0,5+7*f+i%2*2);c.stroke()
  }
  oval(c,0,0,3*(1-f),3*(1-f),'#fff9bc')
  c.restore()
}
export function missile(c,shot){
  const {x,y,angle,kind,local}=shot
  c.save();c.translate(x,y);c.rotate(angle)
  const trail=c.createLinearGradient(-31,0,-3,0)
  trail.addColorStop(0,'#fff0');trail.addColorStop(1,local?'#d7f5ff':'#ffd58d')
  c.fillStyle=trail;c.fillRect(-31,-.8,27,1.6)
  if(kind==='arrow')c.scale(.67,.67)
  c.fillStyle='#582f19';c.fillRect(-10,-.55,22,1.25)
  c.fillStyle='#e3aa52';c.fillRect(-10,-.52,22,.44)
  c.fillStyle='#61413a';c.beginPath();c.moveTo(11,-1.4);c.lineTo(17,0);c.lineTo(11,1.4);c.fill()
  c.fillStyle='#e6d5bb';c.beginPath();c.moveTo(11,-1.4);c.lineTo(17,0);c.lineTo(11,0);c.fill()
  c.restore()
}

export function poseFor(a,t){
  if(a.unit===cavalryModel)return a.move?Math.floor(t*7.6+a.k)%4:a.engaged&&a.strike>.42?5:4
  if(a.kit==='bow'||a.kit==='dart')return a.cast>.6?1:0
  if(a.engaged)return a.strike>.47?3:2
  if(a.ranged)return 2
  if(a.move)return Math.floor(t*3.3+a.k*.4)%2
  return 2
}

export function spriteFor(a,t){
  return (a.citizenRider?citizenFrames:frames[a.unit])[poseFor(a,t)]
}

export function figure(c,art,a,t){
  const {x,y,right,unit,local,fade,fall,move,engaged,k}=a
  const {sheet,left,top,w,h,anchor,foot,height}=spriteFor(a,t)
  const riding=unit===cavalryModel
  const scale=(riding?40:unit===0?30:27)/height,beat=t*10.36+k*1.26
  const lift=riding?0:move*Math.abs(Math.sin(beat))*1.65
  c.save()
  c.globalAlpha=1-fade
  c.translate(x,y)
  const depth=1+a.row*.035
  c.scale(depth,depth)
  oval(c,1,0,riding?16:10,3.7,'#2c170f72')
  oval(c,0,0,riding?13:8.5,2.8,local?'#238cff76':'#f0372769')
  if(move||engaged){
    const p=(t*1.4+k*.38)%1
    oval(c,(right?-1:1)*(4+p*6),-p*4,2+4*p,1+2*p,'#edd9b35e')
  }
  c.scale(right?1:-1,1)
  c.translate(0,-lift+.35*Math.sin(beat*.52))
  if(fall){
    if(riding)c.translate(0,fall*4)
    else c.rotate(-1.32*fall)
    c.globalAlpha*=1-fall*fall
  }
  c.drawImage(art[sheet],left,top,w,h,(left-anchor)*scale,(top-foot)*scale,w*scale,h*scale)
  c.restore()
}
