import {constructionDuration,constructionStage,buildings,levels,gods,nameOf,tierOf,sanctuaries,nextGames,date,resourceNames,repairCost,signature,crafts,lot,supplyCraft,supplySecond} from './game.js'
import {goods} from './trade.js'
import {wonders} from './wonders.js'
import {mines} from './metals.js'
import {thoughts} from './people.js'
import {voiceLine} from './voices.js'
import {facing} from './view.js'
import {homeSprite} from './render.js'
import {smelterControls,siteInfo} from './wonder-ui.js'
import {icon,img,esc,button,closeButton} from './icons.js'
import {localYield} from './city-ui.js'
import {tradeDetails} from './civic-ui.js'
import {isDecor} from './decor.js'
import {sideNames} from './walls.js'

const fmt=n=>n.toLocaleString('en-US')
const plural=(n,word)=>n+' '+word+(n===1?'':'s')

// Choose between ordinary pottery and one of the three crafts.
function craftControls(b,sim){
  const chosen=crafts[b.craft]?b.craft:'pottery',status=sim.crafting.get(b)
  const recipe=crafts[chosen]
  const cost=recipe?Object.entries(recipe.cost).map(([r,n])=>n+' '+goods[r].toLowerCase()).join(' and ')+' → '+lot+' shares':'5 pottery and local sales each season'
  return `<div class="furnaces">${['pottery',...Object.keys(crafts)].map(k=>`<button data-action="craft-${k}" aria-pressed="${chosen===k}">${img(k)}${goods[k]}</button>`).join('')}</div>
    <small>${cost}</small>
    ${recipe?`<p class="${status?.startsWith('Making')?'good':'bad'}">${esc(status||'Connect a road to the Agora')}</p>`:''}`
}
// The advice a villa shows when it lacks only its luxuries.
export function nobleAdvice(sim){
  if(sim.grace||sim.nobleGoods.length===2)return ''
  return sim.luxuries.some(k=>crafts[k])?supplySecond:supplyCraft
}

// The side panel for a selected walker or building.
export function inspectPanel(selected,{g,sim,scene,costMarkup,cityMenu}){
  if(selected.k!==undefined){
    const p=scene.walking?.find(o=>o.k===selected.k)||selected
    const mood=thoughts(g,sim,p),line=voiceLine(p)
    const language={Egyptian:'egy-Latn',Etruscan:'ett-Latn',Punic:'xpu-Latn'}[p.tongue]||'grc'
    return `${closeButton('deselect')}<div class="person">${img(p.image)}<div><h3>${p.name}</h3><small>${esc(p.job)} · ${mood.feeling}</small></div></div>
      ${line?`<p class="voice-line" lang="${language}">${esc(line[0])}<small lang="en">${p.origin?p.tongue+' · ':''}${esc(line[2])}</small></p>`:''}
      <h4>${p.festival?'Festival of '+gods[p.festival].name+' · ':p.visitor?sim.local.title+' · ':''}${p.place}</h4><p id="activity">${mood.activity}</p>
      ${p.visitor&&sim.local.verse?`<h4>This season’s verse</h4><p>${sim.local.story}</p>`:`<h4>${p.origin?'On trade':p.festival?'At the festival':p.visitor?'On the visit':'On the ruler'}</h4><p>“${mood.opinion}”</p>`}
      <div class="actions">${p.origin?button('speak','Talk again',true)+button('locate','Find trader')+button('visit','See harbour'):p.festival?button('next-guest','Next guest',true)+button('visit-festival','See Agora'):button('locate',p.visitor?'Find visitor':'Find citizen',true)+button('visit',p.visitor?'See '+p.place:p.site.type==='house'?'See home':'See workplace')}</div>`
  }
  const b=selected,t=b.type,def=buildings[t],on=sim.connected(b),home=sim.homes.get(b)
  if(t==='wall'){
    const st=sim.wall,tile=st?.tiles.find(x=>x.i===b.i&&x.j===b.j),sec=st?.sections.find(x=>x.id===tile?.side)
    return `${closeButton('deselect')}<div>${img(st?.complete?'wall':'wallMasonry')}</div><h3>Great City Wall</h3>
      ${sec?`<p>${sec.name} side · ${['Not started','Excavated','Foundations','Masonry','Parapets','Complete'][tile.stage||0]} here<br>Stops ${sec.protection}% of raids on this approach.</p>`:''}
      <div class="actions">${button('wall','Manage the wall',true)}${button('wall-overlay','Defence overlay')}</div>`
  }
  if(b.burned){
    return `${closeButton('deselect')}<h3>Ruined ${nameOf(b).toLowerCase()}</h3><p>${b.quake?'Collapsed in the earthquake.':'Damaged in the raid.'} Repair it to restore service.</p>${costMarkup(repairCost([b]))}<div class="actions">${button('fix','Repair',true)}${button('destroy','Clear ruins')}</div>`
  }
  if(wonders[t]){
    return `${closeButton('deselect')}<h3>${def.name}</h3>${siteInfo(g,sim)}
      <div class="actions">${button('wonders',b.dedicated?'View legacy':'Manage project',true)}</div>`
  }
  let text=def.info,name=nameOf(b)
  if(gods[t]){
    // Show the blessing this sanctuary grants now, at its own size.
    const level=sim.blessing(t),factor=sanctuaries[tierOf(b)].factor
    text='Lets homes across the city grow beyond shanties. At normal favour, grants '+gods[t].text(factor)+'.'
    if(on&&level!==1)text+='<br><br>'+(level>1?'Now granting ':'Displeased · Reversing ')+gods[t].text(Math.abs(level)*factor)
  }
  if(t==='hall')text+='<br><br>Treasury · '+fmt(g.stock.coins)+' drachmas'
  if(on&&t==='kiln'&&crafts[b.craft])text='Makes '+goods[b.craft].toLowerCase()+' for villas instead of ordinary pottery. Each batch adds '+lot+' shares to the luxury stores, up to 8.'
  if(on&&(t==='kiln'||t==='orchard')){
    const good=t==='kiln'?'pottery':'olives'
    text+='<br><br>'+resourceNames[good]+' in store · '+g.stock[good]+' / '+sim.capacityByResource[good]
  }
  if(t==='gymnasium'&&on)text+='<br><br>'+(g.delegation?'Team at Olympia':'Next Games')+' · '+date({turn:nextGames(g)})
  if(gods[t]&&on){text+='<br><br>Favour · '+g.favour[t]+'/100'}else if(t==='fishery'&&on){text='Fishing boats supply '+sim.catchSize+' food per season at full staffing.'}else if(on&&(t==='yard'||t==='granary')){
    text+='<br><br>'+Object.keys(sim.capacityByResource).filter(k=>(k==='food')===(t==='granary')).map(k=>resourceNames[k]+' · '+g.stock[k]+' / '+sim.capacityByResource[k]).join('<br>')
  }else if(t==='warehouse'&&on){
    text+='<br><br>Two guards on duty · '+sim.luxuries.length+' / '+sim.luxuryCapacity+' kinds in the city'
  }else if(home&&on){
    name=levels[home.level]
    text=`Level ${home.level+1} of 5 · Space for ${home.max} citizens<br>${[['Temple connected to the Agora',sim.temple],['Fountain within 9 tiles',home.wet],['Market within 10 tiles',home.market],['Theatre in the city',sim.n('theatre')],['Villa · 1 luxury in store',sim.luxuries.length>=1],[sim.grace?'Noble villa · 2 different luxuries':'Noble villa · 2 luxuries, one a craft',sim.nobleGoods.length===2],['Garden next door',home.park],['Physician within 9 tiles',home.care]].map(([label,ok])=>'<span class="'+(ok?'good':'')+'">'+(ok?'✓ ':'○ ')+label+'</span>').join('<br>')}`
    if(home.level===3)text+='<br>Uses a quarter share of '+goods[sim.luxuries[0]].toLowerCase()+' each season.'+(home.care&&home.park&&nobleAdvice(sim)?' '+nobleAdvice(sim):'')
    if(home.level===4)text+='<br>Uses half a share each of '+sim.nobleGoods.map(k=>goods[k].toLowerCase()).join(' and ')+' every season. '+(g.militia.sponsors?.includes(signature(b))?
      'This household fields one rider. He leaves if the villa downgrades.':'This household can sponsor one rider. '+(sim.n('stables')&&sim.n('largeBarracks')?'Recruit in Defence.':'You need connected stables and a completed Large Barracks.'))
    if(home.level>=3&&sim.grace)text+='<br><span class="bad">Noble villas need a craft in '+plural(sim.grace,'season')+'. '+supplyCraft+'</span>'
  }else if(sim.idle.has(b)) text='This yard has run out of trees. Plant a sacred grove or an olive grove beside it to resume logging.'
  else if(!on) text='Connect a road along one side of this building to the Agora. It cannot serve the city yet.'
  if(isDecor(t))text=def.info
  if(t==='road')text=on?'Citizens can reach the Agora along this road.':'Extend this road to the Agora network.'
  if(def.region&&on)text+='<br><br>'+localYield(sim)
  const locals=scene.walking.filter(p=>p.site===b&&!p.festival&&!p.origin)
  const call=scene.visit?.site===b&&scene.ship?scene.visit:null
  if(call&&scene.ship.trader)locals.unshift(scene.ship.trader)
  const design=home?homeSprite(b,home.level):{name:def.icon||t}
  const hero=t==='road'?design:facing(design.name,scene.view.turn,design.flip)
  if(b.buildLeft>0){
    const stage=constructionStage(b)
    const opening={
      theatre:'After opening, the theatre can join the next annual play.',
      largeBarracks:'Recruitment opens when work finishes.',
      gymnasium:'When the gymnasium opens, you can send athletes to Olympia.',
      council:'You can choose a policy once the council house opens.',
      harbour:'Trade and harbour income begin when the jetty is ready.',
      shipyard:'When the shipyard opens, you can commission a vessel.'
    }
    hero.name+=stage
    text=(on?'':'Work paused. Connect a road to the Agora.<br>')+
      (stage==='Foundations'?'Foundations · Season 1 of 2':'Scaffolding · Season 2 of 2')+
      `<br><progress id="construction-progress" aria-label="Construction" max="${constructionDuration}" value="${constructionDuration-b.buildLeft}"></progress><br><small id="construction-time">${Math.ceil(b.buildLeft)}s remaining at normal speed</small><br>`+
      opening[t]
  }
  const picture=img(hero.name).replace('<img ',hero.flip?'<img class="hero flipped" ':'<img class="hero" ')
  return `${closeButton('deselect')}<div>${picture}</div><h3>${name}</h3>
    <div style="text-align:center" class="${on?'good':'bad'}">${on?t==='hall'?esc(g.name):isDecor(t)?'Decoration':'Connected':sim.idle.has(b)?'Needs trees':'No road access'}</div>
    ${call?`<div class="port-call">${img(call.ship)}<span>${esc(call.origin)} · ${scene.ship.stage}<small>${call.manifest}</small></span></div>`:''}
    <p>${text}</p>${def.jobs&&!b.buildLeft?`<small>${def.jobs} jobs · ${on?Math.round(sim.staff*100):0}% staffed</small>`:''}
    ${t==='smelter'?smelterControls(b,sim):''}
    ${t==='kiln'?craftControls(b,sim):''}
    ${b.buildLeft>0?'':tradeDetails(b,g,sim)}
    ${!on&&t!=='road'&&!isDecor(t)&&!['park','garden'].includes(t)?'<div class="actions">'+button('connect-road','Connect road',true)+'</div>':''}
    ${sim.festival&&(t==='hall'||t===sim.festival.id)?`<h4>Festival of ${gods[sim.festival.id].name}</h4><div class="actions">${button('festival','View festival')}${button('next-guest','Meet a guest',true)}</div>`:''}
    ${mines.includes(t)||['smelter','yard'].includes(t)?'<div class="actions">'+button('metals','Metals & mining')+'</div>':''}
    ${locals.map(local=>`<button class="meet" data-action="meet" data-walker="${local.k}">${img(local.image)}<span>Meet ${local.name}<small>${esc(local.job)}</small></span>${icon('target')}</button>`).join('')}
    <div class="actions">${b.buildLeft>0?'':t==='hall'?button('colonies',cityMenu,true):t==='gymnasium'?button('olympics','Olympic Games',true):(t==='barracks'||t==='largeBarracks')?button('defence','Recruit',true):gods[t]?button('temples','Festivals',true):t==='market'?button('stock','Trade',true):t==='council'?button('council','Policies',true):t==='stables'?button('defence','Recruit riders',true):['warehouse','harbour','kiln','orchard'].includes(t)||home&&home.level>=2?button('routes','Trade routes',true):''}${t==='hall'?button('ledger','Ledger')+button('goals','Goals'):button('destroy','Demolish')}</div>`
}
