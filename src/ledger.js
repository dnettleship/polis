import {date,prices,stocks,disasterImpact,gods,festivalHappiness,playHappiness} from './game.js'
import {regions} from './world.js'
import {button,esc,img} from './icons.js'
import {materials,capacity,yardGoods} from './metals.js'
import {goods} from './trade.js'
import {project,wonders} from './wonders.js'

const fmt=n=>n.toLocaleString('en-US')
const sign=n=>n>0?'+'+fmt(n):fmt(n)
const warehouseGoods=Object.keys(materials).filter(k=>!yardGoods.includes(k))

// Read the same quantities and storage limits as production and trade. In
// particular, imported copper occupies yard space and must only appear once.
export function inventory(g,s){
  function stock(k){
    const limit=materials[k]?capacity(s,k):s.capacityByResource[k]
    return {key:k,name:goods[k],held:g.stock[k],limit,change:s.storedDelta[k]}
  }
  const site=project(g)
  return {
    supplies:stocks.map(stock),metals:yardGoods.map(stock),imports:warehouseGoods.map(stock),
    luxuries:Object.entries(g.luxuries).map(([key,held])=>({key,held,use:s.luxuryUse[key]||0,seasons:s.luxurySeasons(key),active:s.luxuries.includes(key),noble:!!s.nobles&&s.nobleGoods.includes(key)})),
    dedicated:Object.entries(site?.delivered||{}).filter(([,n])=>n>0),
    projectName:site&&wonders[site.type].name
  }
}

export function ledger(g,s){
  const items=inventory(g,s),market=s.n('market')
  const {resource,percent,happiness}=disasterImpact(g,s.safe,s.shield)
  const emergency=s.weather?'−'+happiness+' happiness'+(s.danger?' · No new settlers':''):
    s.until===1?'Next season · −'+percent+'% '+(resource==='coins'?'treasury':'stored food'):''
  function section(title,rows,buy=false){
    return `<section>
      <div class="goods-row ledger-heading"><h4>${title}</h4><span>Held / limit</span><span>Net</span></div>
      ${rows.map(({key:k,name,held,limit,change})=>{
        const full=limit>0&&held>=limit
        const actions=buy&&market&&prices[k]?`<div class="ledger-market">
          <button class="action" data-buy="${k}" ${g.stock.coins<prices[k]*10||held+10>limit?'disabled':''}>Buy · ${prices[k]*10}</button>
          <button class="action" data-sell="${k}" ${held<10?'disabled':''}>Sell · ${prices[k]*5}</button></div>`:''
        return `<div class="goods-row" data-item="${k}">
          <span>${img(k)}${name}</span>
          <span class="balance ${held>limit?'bad':full?'at-limit':''}"><b>${fmt(held)}</b>${limit===undefined?'':' / '+fmt(limit)}</span>
          <span class="${change>0?'good':change<0?'bad':'note'}">${sign(change)}</span>${actions}
        </div>`
      }).join('')}</section>`
  }
  return `<div class="ledger-city">
    <h3>${esc(g.name)}</h3><span>${date(g)}</span>
    <span>${img('people')}${fmt(g.pop)} / ${fmt(s.capacity)} citizens</span>
    <span>${img('happiness')}${s.happiness}% happiness</span>
    <span>${g.prestige||0} prestige</span>
    </div>
    ${emergency?`<div class="row subrow"><b class="bad">${regions[g.region].event} · ${emergency}</b>${button('hazard',s.weather?'See impact':'Hazard forecast')}</div>`:''}
    <div class="ledger-grid">
      <div>${section('City stores',items.supplies,true)}
        <p class="note">${market?'Market prices are in drachmas for 10 units.':'Connect a market to buy and sell supplies.'} The city uses ${s.meals} food each season.</p>
        ${section('Ore & metal',items.metals)}
        <p class="note">Granaries hold food. Yards store timber, marble, pottery, olives, ore and metal.</p>
      </div>
      <div>${section('Trade warehouse',items.imports)}
        <section class="ledger-luxuries">
          <div class="row"><h4>Luxury stores</h4><small>${s.luxuries.length} / ${s.luxuryCapacity} guarded · +${s.luxuryBonus} happiness</small></div>
          ${s.villas?`<p class="note">${s.villas} villa${s.villas===1?'':'s'} use${s.villas===1?'s':''} ${s.villas/4} extra shares of the oldest luxury per season.</p>`:''}
          ${s.nobles?`<p class="note">Noble villas use an extra ${s.nobles/2} shares of each luxury marked Nobles per season.</p>`:''}
          ${s.grace?`<p class="note bad">Noble villas need a craft in ${s.grace} season${s.grace===1?'':'s'}.</p>`:''}
          ${items.luxuries.map(({key,held,use,seasons,active,noble})=>`<div class="row" data-luxury="${esc(key)}"><span>${img(key)}${esc(goods[key]||key)}${noble?' · Nobles':''}</span>
            <small class="${active?'':'bad'}">${held} shares · ${active?use+' a season · ':'Unguarded · '}${seasons} season${seasons===1?'':'s'} left</small></div>`).join('')||
            '<p class="note">No luxury goods held. Import them through Trade routes or make them at a pottery workshop.</p>'}
        </section>
        ${items.dedicated.length?`<section class="site-goods"><h4>Delivered to ${items.projectName}</h4>
          <p class="note">Already allocated to this stage and excluded from city stores.</p>
          <div class="row">${items.dedicated.map(([k,n])=>`<span>${img(k)}${goods[k]} · ${fmt(n)}</span>`).join('')}</div></section>`:''}
      </div>
    </div>
    <p class="note">Net shows local production less consumption next season, before trade, construction, raids or disaster losses. Goods above the storage limit stay available.</p>
    <details><summary>Citizens and services</summary>
      <p>${sign(s.growth)} citizens next season · ${Math.min(g.pop,s.jobs)} of ${s.jobs} jobs filled · ${g.militia.hoplite} hoplites · ${g.militia.peltast} peltasts · ${g.militia.cavalry||0} cavalry</p>
      <p>${s.health} homes have healthcare · ${s.nobles} noble villas</p>
      <p>${s.water} of ${s.homes.size} homes have water. ${s.trade} have a market nearby. ${s.plays?`Yearly plays · +${playHappiness} happiness · −${s.playCost} drachmas a season.`:s.n('theatre')?'The theatre needs more citizens before it can stage plays.':'A theatre can lift morale.'} ${s.staff<1?'A labour shortage is slowing production.':''}</p>
      ${s.festival?`<div class="row"><span>Festival of ${gods[s.festival.id].name} · +${festivalHappiness} happiness until ${date({turn:g.turn+s.festival.left})}</span>${button('festival','View festival')}</div>`:''}
      ${g.lastGames?`<div class="row"><span>${g.prestige} prestige${s.olympicBonus?' · +'+s.olympicBonus+' happiness until '+date({turn:g.lastGames.turn+4}):''}</span>${button('last-games','Olympic results')}</div>`:''}
    </details>
    <div class="actions">${button('metals','Metals & mining')}${button('routes','Trade routes')}${button('log','Regional outlook')}${button('close','Continue',true)}</div>`
}
