import {capacity,imports,materials} from './metals.js'
import {chart} from './chart.js'
import {esc,img,icon} from './icons.js'
import {regions} from './world.js'
import {buildings,cargo,stocks,crafts,lot,analyse} from './game.js'
import {merchants,goods,portIssue,trading,otherEnd,routeFor,toggleRoute} from './trade.js'

const amount=(g,k)=>`<span title="${goods[k]}">${img(k)}${g.stock[k].toLocaleString('en-US')}</span>`
const cityRegion=city=>city.buildings?regions[city.region].name:city.region
const stock=(g,s)=>`${s.luxuries.length} / ${s.luxuryCapacity} kinds · +${s.luxuryBonus} happiness`
const seasons=n=>n+' season'+(n===1?'':'s')

// Shares held, the city's seasonal use and how long that lasts.
export function luxuryLine(g,s,k){
  if(!s.luxuries.includes(k))return g.luxuries[k]+' shares · Unguarded'
  return g.luxuries[k]+' shares · '+s.luxuryUse[k]+' a season · '+seasons(s.luxurySeasons(k))+' left'+(s.nobleGoods.includes(k)&&s.nobles?' · Nobles':'')
}
export function luxuryStores(g,s){
  return `<div class="stock-luxuries"><b>Luxury goods</b> · ${stock(g,s)}
    ${Object.entries(g.luxuries).map(([k])=>`<div>${img(k)} ${goods[k]} <small>${luxuryLine(g,s,k)}</small></div>`).join('')}
  </div>`
}
// Selling the last lot of a noble good can cost villas their status.
function saleWarning(home,s,good){
  if(!s.nobles||!s.nobleGoods.includes(good)||(home.luxuries[good]||0)>lot)return ''
  const left={...home.luxuries};delete left[good]
  const lost=s.nobles-analyse({...home,luxuries:left}).nobles
  return lost>0?' · Selling ends '+lost+' noble villa'+(lost===1?'':'s'):''
}

function portSelector(data,city,id){
  const option=(k,label)=>`<option value="${k}" ${id===k?'selected':''}>${esc(label)}</option>`
  const others=data.games.filter(g=>g!==data.games[data.current])
  return `<div class="partner">
    ${img(city.buildings?'agora':id)}
    <div><h3>${esc(city.name)} ${icon('down')}</h3>
    <small>${cityRegion(city)} · ${city.buildings?'Your colony':'Trading city'}</small></div>
    <select aria-label="Trading partner" id="partner">
      ${others.length?`<optgroup label="Your colonies">${others.map(g=>option(g.id,g.name+' · '+cityRegion(g)+' · #'+(data.games.indexOf(g)+1))).join('')}</optgroup>`:''}
      <optgroup label="Trading cities">${Object.entries(merchants).map(([k,c])=>option(k,c.name+' · '+c.region)).join('')}</optgroup>
    </select>
  </div>`
}

function terms(data,fleet,view){
  const {id,buy}=view,home=data.games[data.current],local=fleet.lookup(home.id),city=fleet.lookup(id)
  const issue=portIssue(local,city)
  const build=k=>`<button class="action" data-outfit="${k}">Build ${buildings[k].name.toLowerCase()}</button>`
  const portHelp=local.sim.n('harbour')||local.sim.constructionSites.some(b=>b.type==='harbour')?'':build('harbour')
  function offer(good,buying,desc){
    const order=buying?{from:id,to:home.id,good}:{from:home.id,to:id,good}
    const {price,error,blocked}=fleet.quote(order),auto=routeFor(data,order)
    const action=buying?'Buy':'Sell',luxury=!!merchants[order.from]?.offers[good]
    const feedback=error&&!blocked&&error!=='In stock'
    return `<div class="offer">
      ${img(good)}<div><b>${goods[good]}</b><small class="${feedback?'bad':''}">${feedback?esc(error):desc}</small></div>
      <button class="action cargo" data-ship="${good}" data-buying="${buying}" ${error?'disabled':''}
        aria-label="${action} ${goods[good]} for ${price} drachmas">${action} ${img('coins')}${price}</button>
      <button class="repeat" data-repeat="${good}" data-buying="${buying}" aria-pressed="${!!auto}" ${!auto&&blocked?'disabled':''}
        aria-label="${auto?'Stop':'Start'} automatic ${action.toLowerCase()} route for ${goods[good]}" title="${auto?'Stop route':luxury?'Reorder when empty':crafts[good]?'Sell one lot each season and keep '+lot+' shares':materials[good]?'Supply the current project':'Trade 10 each season'}">Auto</button>
    </div>`
  }
  const s=local.sim
  return portSelector(data,city,id)+
    (issue?`<div class="trade-alert">${esc(issue)} ${portHelp}</div>`:'')+
    (city.offers?`
      ${city.supplies?`<h4>Project supplies · 10 per cargo</h4>
        ${Object.keys(city.supplies).map(k=>offer(k,true,home.stock[k]+' / '+capacity(local.sim,k)+' in store')).join('')}
        <small>Supplies keep indefinitely. Auto fills the project’s remaining needs or keeps 10 on hand before construction.</small>`:''}
      ${Object.keys(city.offers).length?'<h4>Luxury imports</h4>':''}
      ${Object.keys(city.offers).map(k=>offer(k,true,crafts[k]?lot+' shares a lot · '+(home.luxuries[k]?luxuryLine(home,s,k):'None held'):home.luxuries[k]?seasons(s.luxurySeasons(k))+' left':'Up to 4 seasons')).join('')}
      ${city.buys?`<h4>Luxury exports · ${lot} shares a lot</h4>
        ${Object.keys(city.buys).map(k=>offer(k,false,(home.luxuries[k]||0)+' shares held'+saleWarning(home,s,k))).join('')}`:''}
      <h4>Export to ${city.name} · 10 per cargo</h4>
      ${city.wants.map(k=>offer(k,false,home.stock[k]+' in store')).join('')}
      ${!s.luxuryCapacity?`<div class="trade-alert">Imports need a connected trade warehouse. ${build('warehouse')}</div>`:''}
      <p class="note">Auto exports 10 goods per season.${Object.keys(city.offers).length?' Luxury routes reorder when supplies run out.':''}</p>
      ${s.luxuryCapacity&&Object.keys(city.offers).length?'<p class="note">Villas need one kind of luxury. Noble villas need two, one of them fine cups, oil flasks or glazed beads. Crafts top up to 8 shares. Auto sales keep 4 shares at home.</p>':''}`:`
      <div class="trade-tabs">
        <button data-flow="sell" aria-pressed="${!buy}">Sell to colony</button>
        <button data-flow="buy" aria-pressed="${buy}">Buy from colony</button>
      </div>
      <div class="stock-pair"><span>Stock · Yours / Theirs</span>${amount(city,'coins')}</div>
      ${cargo.map(k=>offer(k,buy,home.stock[k]+' / '+city.stock[k])).join('')}
      <h4>Crafts · ${lot} shares a lot</h4>
      ${Object.keys(crafts).map(k=>offer(k,buy,(home.luxuries[k]||0)+' / '+(city.luxuries[k]||0)+' shares'+(buy?'':saleWarning(home,s,k)))).join('')}
      <p class="note">10 units per shipment. Auto trades each season you play either colony. Sellers keep one season’s food and 20 each of timber and marble on automatic routes.</p>
      <button class="action" data-action="load-${data.games.findIndex(g=>g.id===id)}">Visit ${esc(city.name)}</button>`)
}

function ledger(data,fleet,routes,s){
  const g=data.games[data.current]
  return `<h4>Automatic routes</h4>
    ${routes.map(r=>{
      const id=otherEnd(r,g.id),partner=fleet.lookup(id),q=fleet.quote(r,true)
      const wait=q.error==='In stock'?'Restocks in '+seasons(s.luxurySeasons(r.good)):q.error
      return `<div class="route-entry">
        <button data-port="${id}">${img(r.good)}<span><b>${r.from===g.id?'To':'From'} ${esc(partner.name)}</b>
        <small>${q.item} · ${q.price} drachmas · ${r.deliveries||0} delivered</small>
        <small class="${wait&&!['In stock','Supplied'].includes(q.error)?'bad':'good'}">${esc(wait||(merchants[r.from]?'Next season':'Each season'))}</small></span></button>
        <button class="action" data-stop="${data.routes.indexOf(r)}">Stop</button>
      </div>`}).join('')||'<p class="note">Select a city, then choose Auto next to a good to start a regular shipment.</p>'}
    <p class="note">Routes wait if supplies, storage or funds run short. Storms in Ionia halt unprotected routes.</p>`
}

function warehousing(g,s){
  return `<div class="warehouse-summary">${img('warehouse')}<div><h4>Trade warehouses</h4><small>${s.n('warehouse')} connected · ${s.n('warehouse')*2} guards</small></div></div>
    ${luxuryStores(g,s)}
    <div class="stock-luxuries"><b>Project supplies</b> · No expiry
      ${imports.map(k=>`<div>${img(k)} ${goods[k]} <small>${g.stock[k]} / ${capacity(s,k)}</small></div>`).join('')}</div>
    <p class="note">Each warehouse protects four kinds of luxury. Two guards keep the building and its contents safe from raids while it has road access.</p>
    <p class="note">One kind supplies villas. Noble villas need two, one of them a craft from a pottery workshop. Each kind gives +3 happiness, up to +12. Each cargo or batch holds 4 shares. The city uses 1 share of each kind per season. Each villa takes another quarter share of the oldest kind. Each noble villa takes half a share of each of its two goods.</p>
    <button class="action" data-outfit="warehouse">Build trade warehouse</button>`
}

export function openTrade(data,modal,refresh,chime,partner){
  const home=data.games[data.current]
  const view={id:partner||data.games.find(c=>c!==home)?.id||'carthage',tab:'trade',zoom:false,buy:false}
  const group=region=>`<h4>${regions[region].name}</h4>`+data.games.map((city,i)=>city.region!==region?'':`
    <div class="row subrow"><div>${esc(city.name)} · #${i+1}<br><small>${city.pop} citizens · ${city.stock.coins} drachmas</small></div>
    ${city===home?'<span class="chip">Current</span>':`<button class="action" data-port="${city.id}">Trade</button>`}</div>`).join('')
  function render(note=''){
    const fleet=trading(data),s=fleet.lookup(home.id).sim
    const routes=data.routes.filter(r=>otherEnd(r,home.id))
    const tabs={trade:'Trade',routes:'Routes · '+routes.length,stores:'Stores'}
    const scroll=modal.scrollTop,offersScroll=note?modal.querySelector('.trade-content')?.scrollTop:0
    modal.innerHTML=`<div class="trade-head">
      ${img('vessel')}<h2>Trade routes</h2>
      <div class="treasury"><strong>${esc(home.name)}</strong>${stocks.map(k=>amount(home,k)).join('')}</div>
      <button class="close" aria-label="Close" data-action="close">${icon('close')}</button>
      </div>
      <div class="trade-grid">
        <div class="map-column">
          ${chart(data,view)}
          <div class="trade-key"><span>★ Your city</span><span ${data.mode==='freeplay'?'hidden':''}>Colonies</span><span>Trading cities</span><span>Routes</span><button data-action="colonies">${data.mode==='freeplay'?'My city':data.mode==='campaign'?'Campaign':'My colonies'} ${icon('down')}</button></div>
        </div>
        <section class="trade-side">
          <div class="trade-tabs">${Object.entries(tabs).map(([k,label])=>`<button data-ledger="${k}" aria-pressed="${view.tab===k}">${label}</button>`).join('')}</div>
          ${home.voyage?`<button class="harbour-link" data-action="port-call">${img('vessel')}<span>Ship from ${esc(home.voyage.origin)}</span>View harbour ${icon('target')}</button>`:''}
          <div class="trade-content">
          ${view.tab==='trade'?terms(data,fleet,view):view.tab==='routes'?ledger(data,fleet,routes,s):view.tab==='stores'?warehousing(home,s):group(view.tab)}
          <div role="status" class="trade-note">${esc(note)}</div>
          </div>
          ${view.tab==='trade'?`<button class="depot" data-ledger="stores">${img('warehouse')}<span><b>Luxury stores</b><small>${stock(home,s)}</small></span>${icon('down')}</button>`:''}
        </section>
      </div>`
    modal.scrollTop=scroll
    if(offersScroll)modal.querySelector('.trade-content').scrollTop=offersScroll
    modal.querySelector('#partner')?.addEventListener('change',e=>select(e.target.value))
    for(const button of modal.querySelectorAll('button:not([data-action]):not([data-outfit])')){
      button.onclick=()=>handle(button.dataset)
    }
  }
  function select(id){
    view.id=id;view.tab='trade';view.buy=false
    if(!['athens','sparta','thebes','corinth'].includes(id))view.zoom=false
    render()
  }
  function handle(d){
    let note=''
    if(d.port)return select(d.port)
    if(d.ledger||d.group)view.tab=d.ledger||d.group
    else if(d.chartZoom!==undefined)view.zoom=!view.zoom
    else if(d.flow)view.buy=d.flow==='buy'
    else if(d.stop!==undefined){note=toggleRoute(data,data.routes[+d.stop]);refresh()}
    else if(d.ship||d.repeat){
      const buying=d.buying==='true',good=d.ship||d.repeat
      const order={from:buying?view.id:home.id,to:buying?home.id:view.id,good}
      if(d.repeat)note=toggleRoute(data,order)
      else{
        const {price,item,error}=trading(data).ship(order)
        note=error||(buying?'Bought ':'Sold ')+item+' for '+price+' drachmas.'
        if(!error)chime([523,659,784],.14,'coins')
      }
      refresh()
    }
    render(note)
  }
  modal.className='panel trade-dialog'
  render()
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
