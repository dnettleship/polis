// Automatic road connections. The search starts beside the new building and
// stops at the first road connected to the Agora, or at the Agora itself.
// Existing roads cost nothing to use, and each bend costs a little, so the
// cheapest route is short and straight. It never passes through buildings,
// water, hills or the city wall, except through its gates.
import {land,key,dirs} from './world.js'

export const roadPrice=2
const bounds={i0:-44,i1:65,j0:-54,j1:36}
const turnCost=.35,reuseCost=.05

class Heap{
  constructor(){this.items=[]}
  push(item){
    const a=this.items;a.push(item)
    for(let n=a.length-1;n>0;){
      const p=(n-1)>>1
      if(a[p][0]<=a[n][0])break
      ;[a[p],a[n]]=[a[n],a[p]];n=p
    }
  }
  pop(){
    const a=this.items,top=a[0],last=a.pop()
    if(a.length){
      a[0]=last
      for(let n=0;;){
        const l=2*n+1,r=l+1
        let m=n
        if(l<a.length&&a[l][0]<a[m][0])m=l
        if(r<a.length&&a[r][0]<a[m][0])m=r
        if(m===n)break
        ;[a[m],a[n]]=[a[n],a[m]];n=m
      }
    }
    return top
  }
  get size(){return this.items.length}
}

// The tiles along each side of a footprint.
export function border(i,j,n){
  const out=[]
  for(let d=0;d<n;d++)out.push({i:i-1,j:j+d},{i:i+n,j:j+d},{i:i+d,j:j-1},{i:i+d,j:j+n})
  return out
}

// footprint: {i,j,n}. Returns the new road tiles, [] when none are needed,
// or null when no route exists.
export function connection(g,s,footprint,limit=160){
  const {i,j,n}=footprint
  const inside=(a,b)=>a>=i&&a<i+n&&b>=j&&b<j+n
  const hall=g.buildings[0],hn=5
  const nextToHall=(a,b)=>{
    const di=a<hall.i?hall.i-a:a>=hall.i+hn?a-hall.i-hn+1:0
    const dj=b<hall.j?hall.j-b:b>=hall.j+hn?b-hall.j-hn+1:0
    return di+dj===1
  }
  const starts=border(i,j,n)
  if(starts.some(p=>s.live.has(s.roads.get(key(p.i,p.j)))))return []
  if(hall.type==='hall'&&starts.some(p=>p.i>=hall.i&&p.i<hall.i+hn&&p.j>=hall.j&&p.j<hall.j+hn))return []
  const passable=(a,b)=>{
    if(a<bounds.i0||a>bounds.i1||b<bounds.j0||b>bounds.j1||inside(a,b))return false
    if(!land(g.region,a,b))return false
    const o=s.occ.get(key(a,b))
    return !o||o.type==='road'
  }
  const goal=(a,b)=>s.live.has(s.roads.get(key(a,b)))||nextToHall(a,b)
  const best=new Map(),prev=new Map(),heap=new Heap()
  starts.forEach((p,k)=>{
    if(!passable(p.i,p.j))return
    // The first tile's direction leads away from the footprint.
    const dir=k%4===0?2:k%4===1?0:k%4===2?3:1
    const cost=s.roads.has(key(p.i,p.j))?reuseCost:1
    const id=key(p.i,p.j)+'|'+dir
    best.set(id,cost);prev.set(id,null)
    heap.push([cost,p.i,p.j,dir,id])
  })
  while(heap.size){
    const [cost,a,b,dir,id]=heap.pop()
    if(cost>best.get(id))continue
    if(cost>limit)break
    if(goal(a,b)){
      const route=[]
      for(let at=id;at;at=prev.get(at)){
        const [p]=at.split('|'),[x,y]=p.split(',').map(Number)
        if(!s.roads.has(p))route.push({i:x,j:y})
      }
      return route.reverse()
    }
    dirs.forEach(([u,v],d)=>{
      const x=a+u,y=b+v
      if(!passable(x,y))return
      const step=(s.roads.has(key(x,y))?reuseCost:1)+(d===dir?0:turnCost)
      const next=key(x,y)+'|'+d,c=cost+step
      if(c>=(best.get(next)??Infinity))return
      best.set(next,c);prev.set(next,id);heap.push([c,x,y,d,next])
    })
  }
  return null
}
