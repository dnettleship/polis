import {project,remainingCosts} from './wonders.js'

export const materials={
  ironOre:'Iron ore',copperOre:'Copper ore',iron:'Iron',copper:'Copper',bronze:'Bronze',
  tin:'Tin',gold:'Gold',silver:'Silver',ivory:'Ivory',panes:'Glass panes',
  limestone:'Limestone',cedarwood:'Cedar beams',papyrus:'Papyrus'
}
export const yardGoods=['ironOre','copperOre','iron','copper','bronze']
export const imports=Object.keys(materials).filter(k=>!yardGoods.includes(k)||k==='copper')
export const recipes={
  iron:{cost:{ironOre:10,wood:4},amount:5},
  copper:{cost:{copperOre:10,wood:4},amount:5},
  bronze:{cost:{copper:4,tin:1,wood:2},amount:5}
}
export const mines=['ironMine','copperMine']
export function initMaterials(g){
  for(const k in materials)g.stock[k]??=k==='iron'?30:0
}
export function capacity(s,k){
  return yardGoods.includes(k)?100+100*s.n('yard'):100*s.n('warehouse')
}
// Import a shipment at a time, then let automatic routes wait when the site's
// full outstanding bill is covered. The bronze workshop also needs raw inputs.
export function targetStock(g,key){
  const b=project(g)
  if(!b)return 10
  const left=remainingCosts(b)
  const batches=Math.ceil(Math.max(0,(left.bronze||0)-g.stock.bronze)/recipes.bronze.amount)
  return (left[key]||0)+batches*(recipes.bronze.cost[key]||0)
}
export function industry(g,s,productivity){
  const {n,staff,delta,live}=s
  const workshops=new Map()
  for(const k in materials)delta[k]=0
  for(const mine of mines){
    const key=mine==='ironMine'?'ironOre':'copperOre'
    const rate=(g.region==='cimmeria'&&mine==='ironMine')||(g.region==='sicily'&&mine==='copperMine')?16:12
    // Hades adds ore at each staffed mine. The yard's limit still applies.
    delta[key]=Math.max(0,Math.floor(n(mine)*(rate*productivity+(s.ore||0))*staff))
  }
  // Ligurian depots bring tin down the Rhône.
  delta.tin+=Math.floor((s.tin||0)*staff)
  for(const b of live){
    if(b.type!=='smelter')continue
    const k=b.mode||'iron',recipe=recipes[k]
    if(!recipe){workshops.set(b,'Furnace idle');continue}
    const amount=Math.floor(recipe.amount*staff*productivity)
    const needs=Object.keys(recipe.cost).find(r=>g.stock[r]+delta[r]<recipe.cost[r])
    if(!amount)workshops.set(b,'Needs workers')
    else if(needs)workshops.set(b,'Needs '+(materials[needs]||'timber').toLowerCase())
    else if(g.stock[k]+delta[k]+amount>capacity(s,k))workshops.set(b,'Storage full')
    else{
      for(const [r,v] of Object.entries(recipe.cost))delta[r]-=v
      delta[k]+=amount
      workshops.set(b,'Producing '+amount+' '+materials[k].toLowerCase()+' per season')
    }
  }
  return workshops
}

