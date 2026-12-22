import {W,H,regions} from './world.js'

// The original landscapes have trees and cliffs painted directly into their
// margins. On other bearings, use the same shoreline but stand these features
// upright. Coordinates refer to the 768 × 512 landscape studies, widths to
// the game world. Only the flat ground receives the diamond-grid transform.
const scenery={
  ionia:{
    cypress:[[8,13,30],[46,68,28],[94,139,25],[167,13,22],[376,34,25],[515,62,29],[610,72,22],[696,151,30],[750,266,34],[744,321,32],[638,418,36],[519,417,24]],
    pine:[[68,74,54],[52,162,61],[85,185,56],[98,245,55],[89,253,45],[737,242,46],[478,392,72],[445,389,44],[645,429,56],[750,458,51]],
    headland:[[25,78,87],[46,181,115],[78,262,75],[315,4,98],[542,30,125],[727,146,123],[741,353,124],[753,440,146],[484,434,142],[574,456,86],[703,496,155]],
    limestoneCrag:[[206,0,85],[489,9,132],[617,25,184],[683,55,154],[756,82,171],[747,9,173],[458,422,110],[745,393,138],[636,468,133],[753,496,171]]
  },
  sicily:{
    cypress:[[1,100,26],[158,19,30],[241,15,24],[416,57,35],[676,120,28],[755,162,31],[158,193,25],[405,375,25],[650,441,37],[761,478,25]],
    pine:[[52,41,75],[115,182,63],[137,216,61],[442,390,65],[561,19,69],[732,196,54],[735,309,55],[717,387,60],[575,497,62]],
    basalt:[[71,222,116],[104,242,115],[122,247,94],[360,1,146],[496,19,131],[581,39,143],[632,72,144],[752,106,146],[415,410,143],[745,335,127],[703,422,109],[756,468,128],[645,490,134],[554,511,91]],
    etna:[[721,24.5,275]]
  },
  cyrene:{
    palms:[[25,52,51],[53,70,28],[85,120,42],[101,228,31],[126,222,47],[257,319,28],[295,366,55],[315,357,32],[464,436,40],[485,424,55],[703,425,45],[678,439,33],[752,464,51],[745,280,61],[740,177,35]],
    scrub:[[97,126,59],[115,231,75],[290,378,99],[493,440,98],[749,344,91],[728,119,125],[656,121,104],[494,75,118],[268,18,89],[76,19,107],[741,439,143],[685,452,104],[605,472,96]],
    mesa:[[117,0,111],[374,7,149],[451,25,114],[585,27,151],[649,55,191],[729,6,150],[760,95,154],[741,385,123],[680,490,147],[759,499,151]]
  },
  cimmeria:{
    firs:[[22,40,51],[59,110,33],[124,199,47],[246,14,42],[371,34,66],[639,98,39],[746,36,68],[749,151,75],[729,235,50],[737,333,60],[667,430,40],[611,426,54],[574,435,51],[196,288,42]],
    mound:[[533,73,125],[664,24,140],[747,481,122],[693,448,96],[44,14,72]],
    chalk:[[507,4,171],[592,34,113],[675,65,169],[752,97,168],[742,376,153],[653,464,149],[557,447,129],[747,503,156],[183,304,69],[41,145,68]]
  }
}
// Later regions keep the margins of the painting they follow, with local
// trees and rock: pine and cypress on the Bosporus, white limestone on the
// Ligurian coast and pine scrub on the Iberian shore.
const swap=(like,names)=>Object.fromEntries(Object.entries(scenery[like]).filter(([k])=>names[k]!==null).map(([k,v])=>[names[k]??k,v]))
scenery.propontis=swap('ionia',{})
scenery.liguria=swap('sicily',{basalt:'limestoneCrag',etna:null})
scenery.iberia=swap('cyrene',{palms:'pine',mesa:'limestoneCrag'})

export const vent={x:1442,y:49}

// Blend meadow underneath the upright silhouettes, keeping the original
// sand and surf around the headlands. This only runs when painting the bed.
function meadow(img){
  const patch=document.createElement('canvas')
  patch.width=patch.height=256
  const c=patch.getContext('2d')
  const fade=c.createRadialGradient(128,128,60,128,128,128)
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0')
  c.fillStyle=fade;c.fillRect(0,0,256,256)
  c.globalCompositeOperation='source-in'
  c.drawImage(img,640,320,256,256,0,0,256,256)
  return patch
}

// Colour sunlit grass and scrub, leaving blue water and neutral rock alone.
// Keep just the current season, shared with the minimap.
let current
export function landscape(art,region,season){
  const image=art[region]
  if(current?.image===image&&current.season===season)return current.canvas
  const canvas=tint(image,region,season)
  current={image,season,canvas}
  return canvas
}
function tint(image,region,season){
  const canvas=document.createElement('canvas')
  canvas.width=image.width;canvas.height=image.height
  const c=canvas.getContext('2d')
  c.drawImage(image,0,0,W,H)
  const pixels=c.getImageData(0,0,canvas.width,canvas.height),p=pixels.data
  const snow=region==='cimmeria'&&season===3
  const [dr,dg,db]=[[-23,9,7],[12,-4,-6],[32,-18,-5],[-12,-9,28]][season]
  for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2]
    const cover=Math.max(0,Math.min(1,(g-b-12)/65,(g-35)/80))
    const light=(r+g-290)*.32
    p[i]+=cover*(snow?217+light-r:dr)
    p[i+1]+=cover*(snow?227+light-g:dg)
    p[i+2]+=cover*(snow?241+light-b:db)
  }
  c.putImageData(pixels,0,0)
  return canvas
}

// These studies overlap at the beaches. Their feathered margins follow
// the original map coordinates. Draw below the roads at native resolution.
const syracuse=[
  ['syracuseNorth',0,246,432,360],['syracusePort',270,460,420,336],
  ['syracuseEast',576,646,432,360],['syracuseEtna',1032,0,504,354]
]
export function drawSyracuse(c,art,season){
  c.drawImage(landscape(art,'sicily',season),0,0,W,H)
  c.drawImage(art.syracuseSea,0,618,540,406)
  c.drawImage(art.syracuseChannel,0,444,388,314)
  c.drawImage(art.syracuseReef,382,706,438,318)
  current.studies??=new Map()
  for(const [name,x,y,w,h] of syracuse){
    if(!current.studies.has(name))current.studies.set(name,tint(art[name],'sicily',season))
    c.drawImage(current.studies.get(name),x,y,w,h)
  }
}

export function clipGrass(c,region,view){
  c.beginPath()
  for(const [x,y] of regions[region].land){
    const p=view?view.project({x,y}):{x,y}
    c.lineTo(p.x,p.y)
  }
  c.clip()
}

export function coast(c,art,region,view,season){
  if(!view.turn&&region==='sicily'){
    c.clearRect(0,0,W,H)
    return []
  }
  c.save();c.transform(...view.matrix)
  const base=landscape(art,region,season)
  c.drawImage(base,0,0,W,H)
  const patch=view.turn&&meadow(base),items=[]
  for(const [name,locations] of Object.entries(scenery[region])){
    const trees=['palms','cypress','pine','firs'].includes(name)
    if(!view.turn&&!trees)continue
    const img=region==='cimmeria'&&season===3?art['snow-'+name]||art[name]:art[name]
    for(const [u,v,w] of locations){
      const x=u*2,y=v*2,h=w*img.height/img.width
      const r=trees?Math.max(40,w):w*.68
      if(patch)c.drawImage(patch,x-r,y-r*.9,2*r,1.8*r)
      const p=view.project({x,y})
      // The location of Etna is its crater. Other features use the base.
      items.push({img,w,h,x:p.x,y:p.y+h*(name==='etna'?.92:trees?.21:.28),flip:u%2===0})
    }
  }
  clipGrass(c,region)
  c.scale(.5,.5)
  c.globalCompositeOperation='overlay'
  c.globalAlpha=.52
  c.fillStyle=c.createPattern(art.terrainDetail,'repeat')
  c.fillRect(0,0,W*2,H*2)
  c.restore()
  items.sort((a,b)=>a.y-b.y)
  drawCliffs(c,items,true)
  return items
}

export function drawCliffs(c,items,shadow=false){
  for(const {x,y,w,h,img,flip} of items){
    c.save();c.translate(x,y)
    if(flip)c.scale(-1,1)
    if(shadow){
      c.shadowColor='#2b301e88';c.shadowBlur=6;c.shadowOffsetX=5;c.shadowOffsetY=3
    }
    c.drawImage(img,-w/2,-h,w,h)
    c.restore()
  }
}
