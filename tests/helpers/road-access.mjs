import {analyse,sites,size,signature,buildings} from '../../src/game.js'
import {key,dirs,land,cells} from '../../src/world.js'

// Search from the Agora along existing roads, then through buildable land.
// Return the shortest extension to a free side of any candidate footprint.
export function approach(g,type,options=sites(g,analyse(g),type)){
  const s=analyse(g),n=size({type,n:buildings[type].n})
  const edges=new Map()
  for(const {i,j} of options)for(let a=0;a<n;a++){
    for(const [u,v] of [[i+a,j-1],[i+a,j+n],[i-1,j+a],[i+n,j+a]]){
      edges.set(key(u,v),{i,j})
    }
  }
  const queue=s.queue.map(({i,j})=>({i,j})),seen=new Set(queue.map(signature))
  for(const entry of queue){
    const {i,j}=entry,site=edges.get(key(i,j))
    if(site){
      const path=[]
      for(let p=entry;p.last;p=p.last)path.unshift({i:p.i,j:p.j})
      return {site,path}
    }
    for(const [di,dj] of dirs){
      const a=i+di,b=j+dj,id=key(a,b)
      if(seen.has(id)||s.occ.has(id)||!land(g.region,a,b))continue
      seen.add(id)
      queue.push({i:a,j:b,last:entry})
    }
  }
}

export function freePlots(g,type){
  const s=analyse(g),n=size({type,n:buildings[type].n})
  return cells(-19,-24,54).filter(({i,j})=>cells(i,j,n).every(p=>land(g.region,p.i,p.j)&&!s.occ.has(signature(p))))
}
