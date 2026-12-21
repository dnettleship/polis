// A developed city with every new building, all sixteen decorations and the
// city wall at a chosen stage. Shared by the simulation and browser tests.
import {createGame,analyse,plan,apply,size} from '../../src/game.js'
import {decorations} from '../../src/decor.js'
import {commitWall,bestMargin} from '../../src/walls.js'

// Place a building at the nearest legal plot to (i,j), spiralling outwards.
export function placeNear(g,type,i,j,{road=true,limit=14}={}){
  for(let r=0;r<=limit;r++)for(let a=-r;a<=r;a++)for(const b of [-r,r]){
    for(const [x,y] of [[i+a,j+b],[i+b,j+a]]){
      const p=plan(g,analyse(g),type,{i:x,j:y},{i:x,j:y},{autoRoad:road})
      if(p.error||road&&p.detached)continue
      apply(g,p)
      return g.buildings.find(o=>o.type===type&&o.i===x&&o.j===y)
    }
  }
  throw new Error('No room for '+type+' near '+i+','+j)
}
export const newBuildings=['sheepfold','winery','olivePress','blacksmith','tavern','square','council','stables']

export function constructionCity(){
  const g=createGame('ionia')
  Object.assign(g.stock,{coins:9000,wood:600,stone:600})
  g.best=210
  for(const [type,i,j] of [['harbour',-3,12],['gymnasium',4,2],['council',-7,0],['shipyard',4,10]])placeNear(g,type,i,j)
  return g
}

export function expansionCity({region='ionia',name='Kallipolis',wallPhase=null,progress=0}={}){
  const g=region==='ionia'?createGame('ionia',name,true):createGame(region,name)
  Object.assign(g.stock,{coins:20000,wood:3000,stone:3000,food:2000,iron:400,olives:120,bronze:200})
  g.pop=g.best=420
  const spots={sheepfold:[-14,-6],winery:[12,-12],olivePress:[8,-4],blacksmith:[-12,6],tavern:[-1,6],square:[10,0],council:[-12,-12],stables:[14,-4]}
  for(const type of newBuildings)placeNear(g,type,...spots[type])
  g.buildings.find(b=>b.type==='council').buildLeft=0
  const decor=Object.keys(decorations)
  decor.forEach((type,k)=>placeNear(g,type,-6+(k%8),9+Math.floor(k/8),{road:false}))
  if(wallPhase!==null){
    const s=analyse(g)
    commitWall(g,s.occ,size,bestMargin(g,s.occ,size))
    g.wall.phase=wallPhase
    for(const id of Object.keys(g.wall.work)){
      const need=wallPhase<5?Math.round(g.wall.bills[wallPhase].labour*g.wall.lengths[id]/g.wall.total):0
      g.wall.work[id]=Math.round(need*progress)
    }
    if(wallPhase>=5)g.wall.completed=g.turn
  }
  return g
}
export function save(g){
  return JSON.stringify({mode:'freeplay',current:0,saves:[],archives:[],games:[g]})
}
