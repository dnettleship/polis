import {date,gods,sanctuaries} from './game.js'
import {regions} from './world.js'
import {specialties} from './regional.js'
import {expansion,nextColony,modes} from './campaign.js'
import {button,img,icon,esc} from './icons.js'

const list=names=>names.length>1?names.slice(0,-1).join(', ')+' and '+names.at(-1):names.join('')

export function modeChooser(){
  return `<div class="modes">
    <button class="mode-choice" data-action="campaign">
      ${img('campaign-syracuse')}
      <span class="mode-copy">
        <strong>Campaign</strong><b>Syracuse · Sicily · 650 BC</b>
        <span>Grow Syracuse and found colonies in ${list(expansion.map(t=>regions[t.region].name))}. Every city shares one calendar.</span>
        <span class="mode-start">Start campaign ${icon('down')}</span>
      </span>
    </button>
    <button class="mode-choice" data-action="freeplay">
      ${img('landscape-ionia')}
      <span class="mode-copy">
        <strong>Freeplay</strong><b>One city · Any region · 650 BC</b>
        <span>Choose a coast, name your city and build at your own pace. Trade with foreign cities throughout the Mediterranean.</span>
        <span class="mode-start">Choose a region ${icon('down')}</span>
      </span>
    </button>
  </div>`
}

export function campaignPanel(data){
  const capital=data.games[0],target=nextColony(data)
  const needed=target?target.population-capital.pop:0
  const journey=[{region:'sicily'},...expansion]
  const painting=!target?'campaign-completion':target.ready?'campaign-departure':null
  const status=!target?'Every region settled':target.ready?'Ready to settle '+regions[target.region].name:
    'Syracuse needs '+needed+' more '+(needed===1?'citizen':'citizens')+' to settle '+regions[target.region].name+'.'
  return `<div class="row"><h3>${date(capital)}</h3><span class="chip">${data.games.length} / ${journey.length} regions</span></div>
    <p class="${target&&!target.ready?'':'good'}">${status}</p>
    ${painting?`<div class="voyage-view">${img(painting)}</div>`:''}
    <div class="journey">${journey.map(({region,population},i)=>{
      const city=data.games[i],place=regions[region].name,ready=target?.region===region&&target.ready
      const description=city?`${esc(city.name)} · ${city.pop} citizens${city.prestige?' · '+city.prestige+' prestige':''}`:ready?'8 settlers ready to sail':
        data.peak>=population?'Population goal reached':`Reach ${population} citizens in Syracuse`
      const detail=city?'Founded '+date({turn:city.founded}):ready?regions[region].bonus:
        i>data.games.length?'Settle '+regions[journey[i-1].region].name+' first':''
      return `<div class="coast ${city?'settled':ready?'ready':'locked'}">
        ${img('landscape-'+region)}
        <div><h4>${place}</h4><div>${description}</div>${detail?'<small>'+detail+'</small>':''}</div>
        ${city?i===data.current?'<span class="chip">Current</span>':button('load-'+i,'Resume'):ready?button('expand','Settle',true):
          '<span class="chip">Locked</span>'}
      </div>`
    }).join('')}</div>
    <p class="note">The calendar advances wherever you play. Other cities keep trading from their stores while construction and population growth pause.</p>
    <div class="actions">${button('log','Regional outlook')}${button('routes','Trade routes')}</div>`
}

function naming(region){
  return `<label for="newname"><span>City name</span><input id="newname" type="text" maxlength="18" autocomplete="off" value="${regions[region].city}"><button class="round" data-action="randomname" aria-label="Random historic name" data-tip="Pick a historic Greek settlement from this region">${icon('dice')}</button></label>`
}

// The same blessing text appears in the chooser, the Temples panel and the guide.
export function patronBlessing(id){
  const god=gods[id]
  return `<b>${god.name} · ${god.influence}</b>
    <span class="patron-tiers">${sanctuaries.map(t=>`<span><small>${t.name}${t.pop?' · '+t.pop+' citizens':' · From founding'}</small>${god.text(t.factor)}</span>`).join('')}</span>`
}
export function patronPicker(chosen){
  return `<div class="patron-picker"><h4>Patron deity</h4>
    <div class="patrons">${Object.entries(gods).map(([id,god])=>`<button data-patron="${id}" aria-pressed="${id===chosen}" class="patron ${id===chosen?'active':''}" aria-label="${god.name}, ${god.influence}">${img('patron-'+id)}<b>${god.name}</b><small>${god.influence}</small></button>`).join('')}</div>
    <div class="patron-blessing" id="patron-blessing">${patronBlessing(chosen)}</div>
    <p class="note">You can raise sanctuaries only to your patron. Blessings shown at normal favour. The patron cannot be changed later.</p></div>`
}

export function foundSyracuse(patron){
  return `<div class="voyage-view">${img('campaign-ortygia')}</div>
    <div class="row"><h3>Syracuse · Sicily</h3><span class="chip">Spring, 650 BC</span></div>
    <p>Eight settlers from Corinth land on the island of Ortygia. Choose the god who will watch over the new city.</p>
    ${patronPicker(patron)}
    <div class="actions">${button('new','Back')}${button('start-campaign','Found Syracuse',true)}</div>`
}

export function expedition(region,capital,patron){
  const r=regions[region]
  return `<div class="voyage-view">${img('campaign-settlement')}</div>
    <div class="row"><h3>${r.sea}</h3><span class="chip">${date(capital)}</span></div>
    <p>${specialties[region].flavour} <span class="good">${r.bonus}</span></p>
    <p>${r.risk} ${r.shield}</p>
    ${naming(region)}
    ${patronPicker(patron)}
    <p class="note">8 settlers will found the colony this season. You can return to Syracuse at any time.</p>
    <div class="actions">${button('colonies','Back')}${button('settle','Found colony',true)}</div>`
}

export function chooseRegion(chosen,freeplay,patron){
  return `<div class="region-cards">
    ${Object.entries(regions).map(([id,t])=>`<button data-region="${id}" aria-pressed="${id===chosen}" class="region ${id===chosen?'active':''}">
      ${img('landscape-'+id)}
      <span class="info"><strong>${t.name}${icon('check')}</strong><span>${specialties[id].flavour}</span>
        <b>${specialties[id].name}</b><span class="good">${t.bonus}</span><span>${t.risk}</span><span class="note">${t.shield}</span></span></button>`).join('')}</div>
      ${patronPicker(patron)}
      <div class="row">${naming(chosen)}
      <div class="row">${freeplay?button('new','Back')+button('found','Start freeplay',true):button('colonies','My colonies')+button('settle','Found colony',true)}</div></div>
      <p class="note" style="margin:16px 0 0">Begin with 8 settlers, an Agora, a fountain and two shanties. Connect a shrine to upgrade them. ${freeplay?'This city has its own save and calendar.':'You can return to your other colonies at any time.'}</p>`
}

export function worldSummary(world,label){
  const city=world.games[world.current]
  const count=world.games.length
  const detail=world.mode==='freeplay'?regions[city.region].name:count+(count===1?' city':' cities')
  return `<div class="summary"><b>${esc(label||city.name)}</b><br><small>${modes[world.mode]} · ${label?esc(city.name)+' · ':''}${detail} · ${date(city)} · ${city.pop} citizens</small></div>`
}
