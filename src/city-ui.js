import {offeringCost,buildings,date,mission,gods,legacyGods,sanctuaries,sanctuary,tierOf,nameOf,unlockedTier,sanctuaryArt,festivalPrice,festivalDuration,festivalHappiness,canHoldFestival,quakeInterval,disasterImpact} from './game.js'
import {festivals} from './festivals.js'
import {regions} from './world.js'
import {nextColony} from './campaign.js'
import {projectLink} from './wonder-ui.js'
import {gamesLink} from './games-ui.js'
import {icon,img,esc,button,eventBanner} from './icons.js'

export const artFor=id=>img(buildings[id]?.icon||id)

export function localYield(sim){
  const {coins,food,happiness}=sim.local
  const values=[happiness&&'+'+happiness+' happiness',food&&food+' food',coins&&coins+' drachmas']
  return 'This season · '+values.filter(Boolean).join(' · ')+(coins&&sim.staff<1?' at full staffing':'')
}
// Visitors who come to a building other than the Agora. The outlook offers
// to build it until one is connected.
export const hosts={cimmeria:['market','Build market'],propontis:['fishery','Build wharf'],liguria:['market','Build market'],iberia:['harbour','Build harbour']}
export function regionalOutlook(g,sim,scene,costMarkup){
  const {type,title,story}=sim.local,def=buildings[type]
  const site=g.buildings.find(b=>b.type===type)
  const guest=scene.locals.find(p=>p.visitor)
  const host=hosts[g.region]
  const visit=guest?button('guest',{ionia:'Meet poet',cyrene:'Visit fair',cimmeria:'Meet trader',propontis:'Meet trader',liguria:'Meet trader',iberia:'Meet merchant'}[g.region]):
    g.region==='sicily'?button('etna','See Etna'):
    host&&sim.constructionSites.some(b=>b.type===host[0])?'<small>Harbour under construction</small>':
    host?button('local-host',host[1]):''
  const working=g.buildings.filter(b=>b.type===type&&sim.live.has(b)).length
  const state=!site?costMarkup(def.cost):working?localYield(sim)+(working>1?' from '+working:''):site.burned?'Needs repairs':'Needs a road'
  return `<section class="local-life">
    <div class="local-scene local-story">${img('life-'+g.region)}
      <div class="row"><h4>${title}</h4>${visit}</div><p>${story}</p></div>
    <div class="local-scene">${artFor(type)}
      <div><h4>${def.name}</h4><p>${def.info}</p>
        <div class="row"><small>${state}</small>${site?button('specialty','Find in city'):''}${button('specialty-build',site?'Build another':'Build',!site)}</div></div></div>
  </section>`
}

// The region's bonus, hazard and protection, shared by several dialogs.
export function regionSummary(g,sim){
  const r=regions[g.region]
  const duration=sim.weather?sim.weatherLeft:sim.until
  const hazard=(sim.safe?'Protected · ':'')+(sim.weather?'':'In ')+duration+' season'+(duration===1?'':'s')+(sim.weather?' left':'')
  const {percent,resource}=disasterImpact(g,sim.safe,sim.shield)
  return `<div class="row"><h3>${r.name}</h3><span class="chip">${r.sea}</span></div>
    <p class="good">${r.bonus}</p><div class="row"><b>${r.event}</b><span class="chip">${hazard}</span></div><p>${r.risk} ${r.shield}</p>
    ${sim.weather?'':`<small>Expected loss · ${percent}% of ${resource==='coins'?'the treasury':'stored food'}</small>`}
    <div class="actions">${button('hazard',sim.weather?'View disaster report':'Hazard forecast')}</div>`
}

export const freeplayPanel=(g,sim)=>`${regionSummary(g,sim)}
      <p class="note">Founded in ${date({turn:g.founded})} · Single city</p>
      <div class="actions">${button('log','Regional outlook')}${button('routes','Trade routes',true)}</div>`

export const coloniesPanel=(data,g,sim)=>`${regionSummary(g,sim)}${button('log','Regional outlook')}<div class="rule" style="margin-top:22px"></div>
      ${data.games.map((city,i)=>`<div class="row subrow"><div><h4>${esc(city.name)}</h4><small>${regions[city.region].name} · ${date(city)} · ${city.pop} citizens</small></div>
      ${data.current===i?'<span class="chip">Current</span>':button('load-'+i,'Resume')}</div>`).join('')}
      <div class="actions">${button('routes','Trade routes')}${button('expand',icon('map')+' Found a new colony',true)}</div>`

const tips=[
      'Connect a granary from Food. Connect your patron’s shrine to the Agora under Temples. Build homes along roads near fountains.',
      'Use Industry to build a lumber yard near trees and a quarry on a hillside. Storage yards hold extra materials. Find olive groves under Food.',
      'Connect a sanctuary. Serve a house with a fountain, market, theatre and physician. Place a garden directly against one side. Connect a trade warehouse. Supply two kinds of luxury, one of them a craft: set a pottery workshop to make fine cups, oil flasks or glazed beads, or buy them under Trade routes.',
      'Place harbours on marked beaches and connect them to the road network. A lighthouse boosts trade.',
      'Expand housing, supply food and store the surplus in granaries. Check happiness in the city ledger.'
    ]
export function goalsPanel(g,sim){
  const m=mission(g,sim)
  return {title:m.title,body:`<p>Chapter ${g.stage+1} of 6 · ${m.gold} drachmas on completion</p>
      ${m.goals.map(([name,n,v])=>`<div class="row subrow"><b>${name}</b><span class="${n>=v?'good':''}">${n>=v?'Complete':n+' / '+v}</span></div>`).join('')}
      <p>${tips[g.stage]}</p><small>Only buildings with road access count towards goals.</small>
      <div class="actions">${button('wonders','Preview wonders')}${button('close','Continue',true)}</div>`}
}

export const chroniclePanel=(g,sim,scene,costMarkup)=>`${regionSummary(g,sim)}${regionalOutlook(g,sim,scene,costMarkup)}${gamesLink(g,sim)}
     <div class="row subrow">
       <div><b>Earthquake</b><br><small>Every 20 years · Next in ${date({turn:g.turn+quakeInterval-g.turn%quakeInterval})}</small></div>
       ${g.lastQuake?button('quake','Damage report'):''}
     </div>
     <p class="note">A regional hazard returns every four years. The calendar advances one season every 18 seconds at normal speed.</p><h3>Chronicles</h3>
     ${g.events.slice(0,7).map(e=>`<div class="subrow"><small>${e.date}</small><div>${esc(e.message)}</div></div>`).join('')}`

export const settingsPanel=(data,{sound,cityAmbience,fastGraphics,saved,cityMenu})=>`<div class="menu-buttons">${button('menu','Main menu',true)}${button('new','New game')}${button('save','Save game')}${button('load','Load game')}${button('guide','How to play')}${button('colonies',cityMenu)}${button('undo','Undo last build')}${button('sound','Sounds · '+(sound?'On':'Off'))}${sound?button('ambience','City sounds · '+(cityAmbience?'On':'Off')):''}${button('graphics','Graphics · '+(fastGraphics?'Fast':'Detailed'))}</div>
      <p class="note" id="savestatus">${saved?'Your cities are saved automatically in this browser on this device.':'This browser has blocked local saving. Progress is held only until you close this page.'}</p>
      <div class="actions">${button('close','Resume game',true)}</div>`

const festivalTime=event=>event.left+' season'+(event.left===1?'':'s')+' left'
export function eclipsePanel(g){
  const afford=g.stock.coins>=offeringCost
  return `${eventBanner('eclipse','6 April 648 BC')}
    <p class="festival-story">Day turns to twilight. Birds fall silent and stars appear above the harbour. Your citizens gather in the streets. The priests urge you to make an offering to Helios.</p>
    <p>Spend ${offeringCost} drachmas to raise happiness by 5 for a year. If you reassure the crowd for free, happiness falls by 5 for a year.</p>
    <p><small>The Greek poet Archilochus wrote of the sun vanishing at midday. His poem may describe this eclipse.</small></p>
    <div class="actions">${button('reassure','Reassure the people')}${afford?button('offer-helios','Make an offering',true):'<button class="action" disabled>Not enough drachmas</button>'}</div>`
}

export function festivalPanel(g,sim){
  const event=sim.festival,{id}=event,scene=festivals[id]
  const site=sanctuary(g,id),gift=gods[id].text(3*sanctuaries[site?tierOf(site):1].factor)
  return `${eventBanner('festival-'+id,esc(g.name)+' · '+date(g)+' · '+festivalTime(event))}
    <p class="festival-story">${scene.story}</p>
    <div class="festival-gifts">
      <div>${artFor(id)}<b>${sim.n(id)?'Triple blessing':'Blessing paused'}</b><small>${sim.n(id)?gift:'A working sanctuary connected to the Agora is required.'}</small></div>
      <div>${img('wreath')}<b>${g.favour[id]}/100</b><small>Favour</small></div>
      <div>${img('happiness')}<b>+${festivalHappiness}</b><small>Happiness</small></div>
    </div>
    <div class="actions">${button('close','Return to city')}${button('visit-festival','Visit the Agora',true)}</div>`
}

const blessingStates=['Displeased','No blessing','Blessing','Double blessing','Triple blessing']
function festivalPlan(g,sim,costMarkup){
  const price=festivalPrice(sim),active=sim.festival
  const short=Object.entries(price).filter(([k,v])=>v>g.stock[k]).map(([k,v])=>(v-g.stock[k])+(k==='coins'?' drachmas':' food'))
  return `<div class="festival-plan">
    ${active?`<div class="row"><div><h4>Festival of ${gods[active.id].name}</h4><small>${festivalTime(active)} · One festival at a time</small></div>${button('festival','View festival',true)}</div>`:
    `<div class="row"><h4>City festival</h4>${costMarkup(price)}</div>
    <p>Restore favour to 100. For ${festivalDuration} seasons, receive triple the usual blessing and gain ${festivalHappiness} happiness.</p>
    ${short.length?'<small class="bad">Need another '+short.join(' and ')+'.</small>':''}`}
    </div>`
}
const favourNote=sim=>`Favour starts at 60 and ${sim.wonder==='olympion'?'rises by 2':'falls by 3'} each season. At 80 the blessing doubles. Below 25 it becomes a penalty.`
const festivalButton=(g,sim,id)=>sim.festival?.id===id?button('visit-festival','Visit Agora'):
  `<button class="action ${canHoldFestival(g,sim,id)?'primary':''}" data-festival="${id}" ${canHoldFestival(g,sim,id)?'':'disabled'}>Hold festival</button>`

// A patron city has one sanctuary, which grows from shrine to great temple.
function patronPanel(g,sim,costMarkup){
  const id=g.patron,god=gods[id],site=sanctuary(g,id),tier=site?tierOf(site):-1
  const level=sim.blessing(id),stage=sanctuaries[Math.max(0,tier)]
  const state=!site?'No sanctuary yet':site.burned?'Ruined · Repair it to restore the blessing':!sim.n(id)?'Needs a road to the Agora':blessingStates[level+1]+' · '+g.favour[id]+'/100'
  const current=site&&sim.n(id)&&level>0?god.text(level*stage.factor):god.text(stage.factor)
  const next=sanctuaries[tier+1],unlocked=unlockedTier(g)
  const upgrade=next?`<div class="row subrow sanctuary-next">${img(sanctuaryArt(id,tier+1))}<div class="summary">
      <h4>${tier<0?'Build':'Upgrade to'} ${next.name.toLowerCase()}</h4>
      <small>${next.n} × ${next.n} tiles${tier>=0?' · Place it on a road, covering the old site or anywhere else':''} · ${god.text(next.factor)}</small>
      <div>${costMarkup(next.cost)}</div>
      ${unlocked<tier+1?`<small class="bad">Reach ${next.pop} citizens to unlock</small>`:''}</div>
      <button class="action ${unlocked>=tier+1&&!site?.burned?'primary':''}" data-dedicate="${id}" ${unlocked>=tier+1&&!site?.burned?'':'disabled'}>${tier<0?'Build':'Upgrade'}</button></div>`:
    '<p class="good">Your great temple is complete.</p>'
  return `${festivalPlan(g,sim,costMarkup)}
    <div class="row subrow deity patron-deity">${img('patron-'+id)}<div class="summary"><h4>${site?nameOf(site):god.name} · ${god.influence}</h4>
      <small>${current}</small>
      <div class="${level>0?'good':'bad'}">${state}</div></div>
      ${site&&!site.burned?festivalButton(g,sim,id):''}</div>
    ${upgrade}
    <p class="note">${god.name} is the patron of ${esc(g.name)}. One connected sanctuary lets homes grow beyond shanties. A shrine grants half the blessing and a great temple half as much again. Favour and festivals carry over when you upgrade. ${favourNote(sim)}</p>
    <div class="actions">${button('close','Return to city',true)}</div>`
}

export function templesPanel(g,sim,costMarkup){
  if(g.patron)return patronPanel(g,sim,costMarkup)
  return `${festivalPlan(g,sim,costMarkup)}
    ${legacyGods.map(id=>{
      const god=gods[id],temple=g.buildings.find(b=>b.type===id)
      const state=blessingStates[sim.blessing(id)+1]
      return `<div class="row subrow deity">${artFor(id)}<div class="summary"><h4>${god.name}</h4><small>${god.text(Math.max(1,sim.blessing(id)))}</small>
      <div class="${sim.blessing(id)>0?'good':'bad'}">${temple?temple.burned?'Ruined':!sim.n(id)?'Needs a road':state+' · '+g.favour[id]+'/100':g.favour[id]!=null?'Favour · '+g.favour[id]+'/100':''}</div></div>
      ${!temple?`<button class="action" data-dedicate="${id}">Build temple</button>`:festivalButton(g,sim,id)}</div>`
    }).join('')}
    <p>Temple · ${costMarkup(buildings.athena.cost)}</p>
    <p class="note">Connect one temple to the Agora to let homes grow beyond shanties. ${favourNote(sim)}</p>
    <div class="actions">${button('close','Return to city',true)}</div>`
}

// Current chapter goals, wonder and Games shortcuts and the next colony.
export function tasksPanel(data,g,sim,collapsed){
  const current=mission(g,sim)
  const event=sim.festival
  const feast=event?`<button class="project-link festival-link" data-action="festival">${artFor(event.id)}<span>Festival of ${gods[event.id].name}<small>${festivalTime(event)}</small></span>${icon('down')}</button>`:''
  const next=nextColony(data)
  const campaign=next?`<button class="project-link voyage" data-action="colonies" data-tip="Syracuse’s growth opens new regions">${img('vessel')}${next.ready?'Settle ':''}${regions[next.region].name}${next.ready?icon('down'):'<small>'+data.games[0].pop+' / '+next.population+'</small>'}</button>`:''
  return `<button class="task-head" aria-expanded="${!collapsed}" data-action="collapse">${img('scroll')}${current?.title||'The Age of Heroes'}${icon(collapsed?'down':'up')}</button>
    <div class="task-body" ${collapsed?'hidden':''}>${current?current.goals.map(([label,value,target],index)=>{
      const done=value>=target
      return `<button class="goal ${done?'done':''}" data-action="goals" data-tip="View objectives and rewards"><i>${done?icon('check'):''}</i>${label}${target>1&&!done?`<small>${value}/${target}</small>`:''}</button>`
    }).join(''):`<button class="goal done" data-action="goals"><i>${icon('check')}</i>All goals completed</button>`}${feast}${projectLink(g,sim)}${sim.n('gymnasium')||g.delegation||sim.olympicBonus?gamesLink(g,sim):''}${campaign}</div>`
}
