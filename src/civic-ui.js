// Panels for the council house and the controls and status lines shown when
// a new trade building is selected.
import {img,esc,button} from './icons.js'
import {policies,policyLeft,forgeModes,vessel,shipyardStatus,forgeIron,tavernCap} from './economy.js'
import {date,resourceNames} from './game.js'

const lots=cost=>Object.entries(cost).map(([k,n])=>`<span class="lot">${img(k)}${n} ${resourceNames[k]}</span>`).join('')

export function councilPanel(g,s){
  const current=s.policy,left=policyLeft(g),open=s.n('council')>0
  return `<p>The boule sets one standing policy for the city. Each has a benefit and a cost. You can change it every two years.</p>
    ${open?'':'<p class="bad">Connect the council house to the Agora by road to hold sessions. No policy applies until then.</p>'}
    <p><b>Current policy · ${policies[current].name}</b>${g.policy?' · adopted '+date({turn:g.policy.since}):''}<br>
    ${left?`<span class="note">The council can vote again in ${left} season${left===1?'':'s'}, in ${date({turn:g.turn+left})}.</span>`:'<span class="good">The council can vote now.</span>'}</p>
    <div class="policies">${Object.entries(policies).map(([id,p])=>`<button class="policy ${id===current?'active':''}" data-action="policy-${id}" aria-pressed="${id===current}" ${!open||left||id===current?'disabled':''}>
      ${img('policy-'+id)}
      <b>${p.name}</b><small class="good">${p.benefit}</small><small class="bad">${p.drawback}</small></button>`).join('')}
      ${img('council-meeting')}</div>
    <div class="actions">${button('close','Continue',true)}</div>`
}

// Extra lines for the inspection panel of the new buildings.
export function tradeDetails(b,g,s){
  const on=s.live.has(b),t=b.type
  if(t==='blacksmith'){
    const mode=b.mode||'tools',status=s.forges.get(b)
    return `<div class="furnaces">${Object.entries(forgeModes).map(([k,name])=>`<button data-action="forge-${k}" aria-pressed="${mode===k}">${k==='idle'?name:img(k==='arms'?'hoplite':'tools')+name}</button>`).join('')}</div>
      <small>${mode==='idle'?'The forge is cold.':forgeIron+' iron a season'}</small>
      <p class="${status&&!status.startsWith('Needs')?'good':'bad'}">${esc(status||'Connect a road to the Agora')}</p>
      <small>Tools · ${s.toolsUsed} of ${s.toolDemand} needed this season · ${Math.round((s.tools-1)*100)}% more output</small>`
  }
  if(t==='olivePress'){
    const status=s.forges.get(b)
    return `<p class="${status?.startsWith('Pressing')?'good':'bad'}">${esc(status||'Connect a road to the Agora')}</p><small>Olives · ${g.stock.olives} · Olive oil · ${g.stock.oliveOil} / ${s.capacityByResource.oliveOil}</small>`
  }
  if(t==='shipyard'){
    const status=shipyardStatus(g,b,on,s.staff)
    const busy=g.buildings.filter(o=>o.type==='shipyard'&&o.order!==undefined).length
    const can=on&&b.order===undefined&&(g.fleet||0)+busy<vessel.limit
    return `<p class="${status.startsWith('Building')?'good':''}">${status}</p>
      <small>Fleet · ${g.fleet||0} of ${vessel.limit} vessels · +${Math.round(vessel.income*100*s.fleet)}% harbour income${g.region==='ionia'?' · +'+vessel.defence*s.fleet+'% defence':''}</small>
      <div class="row subrow"><span>Commission a vessel · ${vessel.seasons} staffed seasons</span>${lots(vessel.cost)}<button class="action" data-action="commission" ${can?'':'disabled'}>Commission</button></div>`
  }
  if(t==='tavern'){
    return `<p>${s.tavernsPoured?'Serving wine · ':'No wine · '}Taverns add ${s.tavernJoy} of ${tavernCap} possible happiness.</p><small>Wine · ${g.stock.vintage} · Food · ${g.stock.food}</small>`
  }
  if(t==='winery')return `<small>Wine · ${g.stock.vintage} / ${s.capacityByResource.vintage} · ${s.delta.vintage>=0?'+':''}${s.storedDelta.vintage} next season</small>`
  if(t==='sheepfold')return `<small>Wool · ${g.stock.wool} / ${s.capacityByResource.wool}. Sell it at a market or ship it to Sparta, Corinth or Tyre.</small>`
  if(t==='stables')return `<small>Horses · ${g.stock.horses} · ${s.horsesBred} bred a season. Recruit riders under Defence.</small>`
  if(t==='square')return `<small>${s.plazas} homes enjoy a square nearby.</small>`
  if(t==='council')return `<p><b>${policies[s.policy].name}</b><br><small>${policies[s.policy].benefit} · ${policies[s.policy].drawback}</small></p>`
  return ''
}
