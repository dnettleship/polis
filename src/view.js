import {DX,DY,W,H,point} from './world.js'

// A quarter turn swaps the two axes of the *tile* grid. In the painting
// each axis has a different scale, so a canvas rotation alone won't do.
const ratio=DX/DY
const matrices=[
  [1,0,0,1,0,0],
  [0,1/ratio,-ratio,0,H*ratio,0],
  [-1,0,0,-1,W,H],
  [0,-1/ratio,ratio,0,0,W/ratio]
]
export function projection(turn){
  const matrix=matrices[turn]
  const [a,b,c,d,tx,ty]=matrix
  const project=({x,y})=>({x:a*x+c*y+tx,y:b*x+d*y+ty})
  return {
    turn,matrix,project,
    width:turn%2?H*ratio:W,height:turn%2?W/ratio:H,
    point:(i,j)=>project(point(i,j)),
    unproject:(x,y)=>({x:d*(x-tx)-c*(y-ty),y:a*(y-ty)-b*(x-tx)})
  }
}

// Corner entrances and L-shaped courtyards need a distinct profile.
// For gabled buildings the two views of each end share one painting.
const profiles=new Set([
  'agora','palaestra','largeBarracks','gymnasium','stoa','theatre','warehouse','colossus','library',
  'villaOlive','villaTerrace','noble','nobleCrimson','nobleFountain','park','market','kiln','yard'
])
const facesRight=new Set([
  'apollo','greatTemple-apollo','physician','farm','ironMine','copperMine','timber','townhousePergola','residence',
  'townhouseGallery','nobleGarden','fountain','vineyard','orchard','hoist'
])
// These are individual trees and patches of crops in a multi-part plot.
const details=new Set(['cypress','olive','pots','wheat','plot','decorAltar','decorWell','decorFruitStall','decorOliveBench','decorAmphorae','decorFruitBaskets','decorLogs','decorHaystack','decorCypress','decorPergola','decorFlowers','decorPool','decorBrazier','decorHelmet','decorTrough','decorBanner'])
export function facing(name,turn,flip=false){
  // A mirrored home starts with the opposite handedness.
  const angle=flip?(4-turn)%4:turn
  if(angle===0)return {name,flip}
  if(details.has(name))return {name,flip:flip!==(angle===1||angle===2)}
  if(angle===2)return {name:'back-'+name,flip}
  if(profiles.has(name))return {name:'side-'+name,flip:flip!==(angle===3)}
  const rear=(angle===1)!==facesRight.has(name)
  return {name:rear?'back-'+name:name,flip:!flip}
}
