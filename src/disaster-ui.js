import {buildings,date,disasterImpact,disasterDuration,repairCost,resourceNames} from './game.js'
import {regions} from './world.js'
import {button,esc,eventBanner,img} from './icons.js'

const disasters={
  ionia:{
    image:'galley',impact:'Trade and fishing stop',
    story:'Lightning splits the sky over the bay. Waves break across the quays as merchants haul their boats ashore.',
    relief:'The lighthouse guides ships into port. Trade and fishing continue.'
  },
  sicily:{
    title:'Etna erupts',image:'wheat',impact:'No wheat harvest',
    story:'Etna has erupted. A cloud of ash rolls down the slopes and settles over the wheat fields.',
    relief:'Grain set aside in the granary replaces the lost harvest.'
  },
  cyrene:{
    image:'farm',impact:'−75% farm and grove yields',
    story:'The stream beds have cracked in the heat. The last water in the wells lies beyond the reach of a bucket.',
    relief:'The fountains supply enough water to keep the farms and olive groves productive.'
  },
  cimmeria:{
    image:'people',impact:'Triple food consumption',
    story:'Snow buries the roads across the steppe. Families crowd around their hearths as the cold deepens.',
    relief:'The granaries have enough grain to see the city through the cold. Food consumption stays at its usual level.'
  },
  propontis:{
    image:'people',impact:'Half the workforce sick',
    story:'A merchant ship brought fever to the quays. It spreads from house to house, and the workshops fall quiet.',
    relief:'The physicians keep the sick apart. The fever burns out before it reaches the workshops.'
  },
  liguria:{
    image:'farm',impact:'−50% farm and grove yields',
    story:'The mistral roars down the Rhône valley. It strips the olive trees and flattens the wheat.',
    relief:'The cypress groves break the wind. The fields behind them stand.'
  },
  iberia:{
    image:'galley',impact:'Harbours and trade stop',
    story:'Punic galleys lie across the mouth of the bay. No merchant ship dares to leave or enter.',
    relief:'Guard ships crewed from the barracks escort the merchants past the blockade.'
  }
}

export function disasterPanel(g,s,costMarkup){
  const r=regions[g.region],event=disasters[g.region],need=r.needed||1
  const pharos=g.region==='ionia'&&s.wonder==='pharos'
  const guard=pharos?'pharos':r.guard
  const duration=s.weather?s.weatherLeft:s.until
  const period=duration+' season'+(duration===1?'':'s')
  const when=s.weather?period+' remaining':'In '+period
  const status=s.safe?'Protected':s.weather?'Active':'Forecast'
  const impact=disasterImpact(g,s.safe,s.shield)
  const hit=s.weather&&g.lastDisaster?.turn===g.turn+s.weatherLeft-disasterDuration?g.lastDisaster:null
  const loss=hit?'−'+hit.lost.toLocaleString('en-US')+' '+resourceNames[hit.resource].toLowerCase()+' ('+hit.percent+'%)':
    s.weather?'':'−'+impact.percent+'% '+(impact.resource==='coins'?'treasury':'stored food')
  const relief=pharos?'The Pharos keeps the harbour open through the storm.':event.relief
  const detail=s.weather?event.story:r.risk
  const action=s.safe?button('close','Return to city',true):
    button('close','Return to city')+button('plot-'+guard,'Build '+buildings[guard].name.toLowerCase(),true)
  return {
    title:s.weather&&event.title||r.event,
    body:`${eventBanner('disaster-'+g.region,r.name+' · '+date(g)+' · '+when)}
      <div class="row weather-city"><h3>${esc(g.name)}</h3><span class="chip ${s.safe?'good':s.danger?'bad':''}">${status}</span></div>
      <p>${detail}</p>
      <div class="weather-impact">
        ${loss?`<span>${img(impact.resource)}${loss}</span>`:''}
        ${s.safe?'':`<span>${img(event.image)}${event.impact}</span>`}
        <span>${img('happiness')}−${impact.happiness} happiness${s.safe?'':'<small>No new settlers</small>'}</span>
      </div>
      <div class="weather-guard">${img(buildings[guard].icon||guard)}
        <div><h4>${guard==='barracks'?'Barracks of either size':buildings[guard].name}</h4>
          ${s.safe?relief:r.shield+' '+(s.weather?'Connect now to bring settlers back and cut the happiness penalty to 5.':'Prepare early to cut losses to 10% and the happiness penalty to 5.')}
          ${pharos?'':`<div class="row"><small class="${s.safe?'good':''}">${s.guardCount} / ${need} connected</small>${s.safe?'':costMarkup(buildings[guard].cost)}</div>`}
        </div>
      </div>
      <div class="actions">${action}</div>`
  }
}

export const quakeRuins=g=>g.buildings.filter(b=>b.quake&&b.burned===g.lastQuake?.turn)
export function earthquakePanel(g,costMarkup){
  const event=g.lastQuake,ruins=quakeRuins(g),cost=repairCost(ruins)
  const canRepair=Object.entries(cost).every(([key,n])=>g.stock[key]>=n)
  const counts=new Map()
  for(const type of event.types)counts.set(type,(counts.get(type)||0)+1)
  const damage=Array.from(counts,([type,n])=>{
    const label=img(buildings[type].icon||type)+n+' × '+buildings[type].name.replace(/^Temple of /,'Sanctuary of ')
    return ruins.some(b=>b.type===type)?
      `<button data-action="ruin-${type}" title="Find a ruin in the city">${label} ›</button>`:
      `<span>${label}</span>`
  })
  const total=event.types.length
  const summary=total?total+(total===1?' building collapsed':' buildings collapsed'):'No buildings fell'
  return `${eventBanner('disaster-quake',regions[g.region].name+' · '+date(event))}
    <div class="row weather-city"><h3>${esc(g.name)}</h3><span class="chip ${total?'bad':'good'}">${summary}</span></div>
    <p>The ground shook and dust rose over the rooftops. The Agora and the roads are still standing.</p>
    <div class="quake-losses">${damage.join('')}</div>
    ${ruins.length?`<div class="weather-guard">${img('ruin')}<div><h4>Rebuild · ${ruins.length} remaining</h4>${costMarkup(cost)}
      <small>${canRepair?'Rebuild together or choose a building above to find it in the city.':'Supplies are short. Choose a building above to repair it individually.'}</small></div></div>`:
      total?'<p class="good">All earthquake ruins have been rebuilt or cleared.</p>':''}
    <div class="actions">${button('close','Return to city',!ruins.length||!canRepair)}
      ${ruins.length&&canRepair?button('rebuild','Rebuild all',true):''}</div>`
}
