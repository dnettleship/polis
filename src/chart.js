import {icon,img,esc} from './icons.js'
import {project} from './wonders.js'
import {merchants,port} from './trade.js'

// Coordinates are in the original painting. Move the crowded Greek labels
// inland on the overview, then separate the cities in the Aegean close-up.
const sites={
  kition:[1111,610],sardis:[1014,325],carthage:[124,601],memphis:[1080,858],tyre:[1290,677],caere:[179,252],
  thebes:[530,220],corinth:[440,390],athens:[653,376],sparta:[555,554],
  ionia:[920,480],sicily:[193,442],cyrene:[565,760],cimmeria:[1210,137],
  propontis:[831,180],liguria:[-78,154],iberia:[-281,325]
}
const aegean={thebes:[609,390],corinth:[562,461],athens:[679,466],sparta:[603,547],ionia:[845,461]}

// Lanes converge at sea, so voyages turn around Sicily and the Peloponnese
// and pass through the Bosporus instead of crossing the mainland.
const west=[396,632],cape=[636,619],sound=[734,598],east=[875,659],aegeanSea=[757,500]
// The western extension starts at x = -512. Sail west of Sardinia.
const gulf=[-154,313],sardinia=[-44,476],channel=[126,494],strait=[177,562],africa=[273,610]
const lanes={
  caere:[[179,252],[142,335],[113,437],channel,strait,africa,west,cape,sound],
  carthage:[[124,601],[181,578],[279,617],west,cape,sound],
  sicily:[[256,510],[293,580],west,cape,sound],
  cyrene:[[565,735],[561,684],cape,sound],
  corinth:[[562,461],[510,430],[474,495],[513,574],cape,sound],
  sparta:[[603,547],cape,sound],
  athens:[[679,466],[713,515],aegeanSea,sound],
  thebes:[[609,390],[681,410],[748,470],aegeanSea,sound],
  ionia:[[845,461],[781,513],aegeanSea,sound],
  cimmeria:[[1210,137],[1082,175],[966,235],[947,312],[855,338],[769,383],[744,453],aegeanSea,sound],
  propontis:[[862,262],[880,300],[855,338],[769,383],[744,453],aegeanSea,sound],
  liguria:[[-76,178],gulf,sardinia,channel,strait,africa,west,cape,sound],
  iberia:[[-251,301],gulf,sardinia,channel,strait,africa,west,cape,sound],
  kition:[[1111,610],[1080,675],east,sound],
  sardis:[[1007,382],[881,414],[817,435],aegeanSea,sound],
  tyre:[[1290,677],[1199,710],[1010,676],east,sound],
  memphis:[[1080,858],[1078,764],[1028,714],east,sound]
}
function course(a,b){
  const left=[...lanes[a]],right=[...lanes[b]]
  if(a===b){
    const [x,y]=left[0]
    return `M${x} ${y} c-190 140 190 140 0 0`
  }
  while(left.length>1&&right.length>1&&left.at(-2)===right.at(-2)){left.pop();right.pop()}
  if(left.at(-1)===sound&&[left,right].every(side=>[cape,east].includes(side.at(-2)))){
    // Pass south of Crete on the long journey between Africa and the Levant.
    left.pop();right.pop()
    const side=left.at(-1)===cape?left:right
    side.pop();side.push([620,683],[754,706])
  }else right.pop()
  const points=left.concat(right.reverse())
  let path='M'+points[0]
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i],[u,v]=points[i+1]
    path+=' Q'+x+' '+y+' '+(x+u)/2+' '+(y+v)/2
  }
  return path+' L'+points.at(-1)
}
const position=([x,y])=>`left:${(x+512)/20.48}%;top:${y/10.24}%`
const keyOf=(data,id)=>merchants[id]?id:port(data,id).region
const rose=`<svg class="rose" viewBox="-60 -64 120 128" aria-hidden="true">
  <circle r="39" fill="#dba85288" stroke="#764225" stroke-width="2"/><circle r="35" fill="none" stroke="#764225" stroke-dasharray="1 4.5" stroke-width="4"/>
  ${Array.from({length:8},(_,i)=>`<g transform="rotate(${45*i}) scale(${i%2?.55:1})"><path d="M-9 0L0 -48 9 0" fill="#ffeab1" stroke="#5c351f" stroke-width="1.6"/><path d="M0 0V-48L9 0" fill="#723a24"/></g>`).join('')}
  <circle r="8" fill="#f4ca6a" stroke="#764225" stroke-width="3"/><text y="-51" text-anchor="middle" fill="#572f1a" font-size="15" font-family="Cinzel">N</text></svg>`

export function chart(data,{id,zoom}){
  const home=data.games[data.current]
  const groups={}
  for(const city of data.games)(groups[city.region]??=[]).push(city)
  const target=keyOf(data,id)
  const links=new Set(data.routes.map(r=>[keyOf(data,r.from),keyOf(data,r.to)].sort().join(' ')))
  const preview=[home.region,target].sort().join(' ')
  const line=(pair,selected=false)=>{
    const d=course(...pair.split(' '))
    return `<g class="lane${selected?' voyage':''}${links.has(pair)?' scheduled':''}"><path d="${d}"/><path d="${d}"/></g>`
  }
  const spots=zoom?aegean:sites
  const markers=Object.entries(spots).map(([key,xy])=>{
    const list=groups[key],npc=merchants[key]
    if(!list&&!npc)return ''
    const current=home.region===key,active=key===target
    const city=npc||(current?home:list.find(c=>c.id===id)||list[0])
    const dest=npc?key:city.id
    const action=list?.length>1?`data-group="${key}"`:current?'data-action="colonies"':`data-port="${dest}"`
    const label=esc(city.name)
    const monument=npc?null:project(city)
    return `<button class="port-pin ${npc?'foreign':'owned'} ${current?'capital':''}" style="${position(xy)}"
      ${action} aria-pressed="${active}" title="${label}${list?.length>1?' · '+list.length+' colonies':current?' · Your city':''}">
      ${img(npc?key:monument?.dedicated?monument.type:'agora')}<span>${current?'★ ':''}<b>${label}</b>${list?.length>1?' +'+(list.length-1):''}</span></button>`
  }).join('')
  const pointers=Object.entries(spots).map(([key,[x,y]])=>{
    if(!merchants[key]&&!groups[key])return ''
    const [u,v]=lanes[key][0]
    if(Math.hypot(x-u,y-v)<55)return ''
    return `<path d="M${x} ${y} L${u} ${v}"/><circle cx="${u}" cy="${v}" r="6"/>`
  }).join('')
  return `<div class="sea-chart${zoom?' focus-greece':''}">
    <div class="atlas">
      ${img('mediterranean')}
      <svg class="sea-lanes" viewBox="-512 0 2048 1024" aria-hidden="true">
        <g class="sea-labels"><text x="1180" y="247">Black Sea</text><text x="383" y="686">Mediterranean Sea</text>
        <text class="land-label" x="1180" y="418">Anatolia</text><text class="land-label" x="491" y="918">Libya</text>
        <text class="land-label" x="953" y="955">Egypt</text></g>
        ${[...links].filter(l=>l!==preview).map(l=>line(l)).join('')}${line(preview,true)}
        <g fill="#fff1ad" stroke="#5d3218" stroke-width="3">${pointers}</g>
      </svg>
      ${markers}
    </div>
    ${rose}<button class="zoom-sea" data-chart-zoom>${icon(zoom?'minus':'plus')}${zoom?'All seas':'Greece'}</button>
  </div>`
}
