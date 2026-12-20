import {img,esc,icon} from './icons.js'
import {wonders,project,projectStatus,dedicationGoals,remainingCosts,totalTime,requiredWorkers} from './wonders.js'
import {capacity,materials,recipes,yardGoods,imports} from './metals.js'
import {merchants,tradingPartners} from './trade.js'
import {resourceNames,buildings,date} from './game.js'
import {wallCard} from './walls-ui.js'

const label=k=>materials[k]||resourceNames[k]
const control=(id,text,primary=false,disabled=false)=>`<button class="action ${primary?'primary':''}" data-action="${id}" ${disabled?'disabled':''}>${text}</button>`
const qty=(k,n)=>`<span class="lot" title="${label(k)}">${img(k)}${n} ${label(k)}</span>`
const line=cost=>Object.entries(cost).map(([k,n])=>qty(k,n)).join('')
const year=type=>totalTime(type)/4
const progress=value=>`<div class="progress" role="progressbar" aria-label="Construction" aria-valuenow="${value}"><div style="width:${value}%"></div></div>`

export function projectLink(g,s){
  const status=projectStatus(g,s)
  const text=status?(status.b.dedicated?'City legacy':status.p?status.percent+'% · '+status.p.name:'Dedication festival'):'Wonders'
  return `<button class="project-link" data-action="wonders" data-tip="The Age of Heroes · Wonders (M)">${img(status?.b.type||'wreath')}<span>${text}</span>${icon('down')}</button>`
}

function suppliers(g,keys){
  return Object.entries(merchants).filter(([,c])=>keys.some(k=>c.supplies?.[k])).map(([id,c])=>{
    const cargo=keys.filter(k=>c.supplies?.[k]).map(k=>`<span>${img(k)}${label(k)} · ${g.stock[k]}</span>`).join('')
    return `<button class="material-port" data-action="import-${id}">${img(id)}<div><b>${c.name}</b>${cargo}</div>${icon('down')}</button>`
  }).join('')
}
export function smelterControls(b,s){
  const chosen=b.mode||'iron',status=s.workshops.get(b)
  return `<div class="furnaces">${[...Object.keys(recipes),'idle'].map(k=>`<button data-action="make-${k}" aria-pressed="${chosen===k}">${k==='idle'?'Idle':img(k)+label(k)}</button>`).join('')}</div>
    <small>${recipes[chosen]?line(recipes[chosen].cost):''}</small>
    <p class="${status?.startsWith('Producing')?'good':chosen==='idle'?'':'bad'}">${status||'Connect a road to the Agora'}</p>`
}

export function metalPanel(g,s){
  const foundries=g.buildings.filter(b=>b.type==='smelter'&&!b.burned)
  const stock=k=>{
    const n=s.storedDelta[k]
    return `<div class="stock-item">${img(k)}<span>${label(k)}<b>${g.stock[k]} / ${capacity(s,k)}</b></span><small class="${n<0?'bad':'good'}">${n>0?'+':''}${n}</small></div>`
  }
  return `<div class="works-grid">
    <section><h3>Metalworking</h3><p class="note">Each mine must sit on its own deposit in the outer hills. Pick a mine to reveal the sites.</p>
      <div class="works-tools">${['ironMine','copperMine','smelter'].map(k=>`<button data-outfit="${k}">${img(k)}<b>${buildings[k].name}</b></button>`).join('')}</div>
      ${Object.entries(recipes).map(([k,r])=>`<div class="recipe"><div>${line(r.cost)}</div><span>→</span>${qty(k,r.amount)}</div>`).join('')}
      <p class="note">Select a smelter to choose its output. Full staffing yields one batch each season. Each hoplite requires 5 iron.</p>
      ${foundries.map((b,i)=>`<div class="row subrow"><span>${label(b.mode||'iron')||'Idle'} · ${s.workshops.get(b)||'No road'}</span>${control('furnace-'+i,'Find smelter')}</div>`).join('')}
    </section>
    <section><h3>Stores</h3><p class="note">On hand, capacity and output next season</p>
      <div class="metal-stock">${yardGoods.map(stock).join('')}</div>
      <p class="note">Each storage yard adds 100 of each ore and metal. Imported tin, gold and silver need a trade warehouse.</p>
      <div class="material-ports">${suppliers(g,['copper','tin','gold','silver'])}</div>
      <div class="actions">${control('wonders','Wonders')}${control('routes','Trade routes')}</div>
    </section></div>`
}

export function gallery(g){
  return `<p class="wonder-intro">${g.stage===5?'The five chapters are complete. Choose one monument for '+esc(g.name)+'.':'Preview your city’s legacy. Complete the first five chapters to begin construction.'}</p>
  <div class="wonder-gallery">${Object.entries(wonders).map(([type,w])=>`<button data-action="design-${type}">
    <div class="monument-art">${img(type)}</div>
    <div class="monument-caption"><small>${year(type)} years · ${w.site}</small>
      <h3>${w.name}</h3><p>${w.benefit}</p><b>View plans &nbsp;›</b></div>
  </button>`).join('')}${wallCard(g)}</div>
  <p class="wonder-intro">For the dedication, reach 500 citizens and 85% happiness, maintain routes to three trading partners and set aside 100 food.</p>
  <div class="actions">${control('metals','Metals & mining')}${control('routes','Trade routes')}${control('close','Return to city')}</div>`
}
export function siteInfo(g,s){
  const status=projectStatus(g,s)
  const {b,p,percent,crew,reason,shortage}=status
  if(b.dedicated)return `<p class="good">Dedicated to ${wonders[b.type].patron}</p><p>${wonders[b.type].benefit}</p>`
  return `<p>${p?'Stage '+(b.phase+1)+' of 5 · '+p.name:'Ready for dedication'} · ${percent}%</p>${progress(percent)}
    <p>${reason||crew+' of '+requiredWorkers+' builders'}</p>
    ${p?`<div class="bill">${Object.entries(p.cost).map(([k,n])=>qty(k,(b.delivered[k]||0)+' / '+n)).join('<br>')}</div>`:''}
    ${shortage.length?`<p class="bad">Needs ${shortage.map(label).join(', ').toLowerCase()}</p>`:''}`
}
function stageList(type,b){
  return wonders[type].phases.map((p,i)=>{
    const active=b?.phase===i,done=b?.phase>i
    const count=(k,n)=>active?(b.delivered[k]||0)+' / '+n:n
    return `<div class="stage-entry ${active?'active':''} ${done?'finished':''}">${img(p.image)}
      <div><div class="row"><b>${done?'✓':i+1+'.'} ${p.name}</b><small>${p.seasons/4} ${p.seasons===4?'year':'years'}</small></div>
        <div>${Object.entries(p.cost).map(([k,n])=>qty(k,count(k,n))).join('')}</div></div></div>`
  }).join('')
}
export function blueprint(data,g,s,type){
  const w=wonders[type],b=project(g),st=projectStatus(g,s)
  const left=remainingCosts(b||{type}),partners=tradingPartners(data)
  const keys=imports.filter(k=>left[k]||left.bronze&&['tin','copper'].includes(k))
  const need=st?.shortage.map(label).join(', ')
  const goals=dedicationGoals(g,s,partners)
  const ready=st?.connected&&!st.p&&!g.militia.attacking&&goals.every(([,n,t])=>n>=t)
  const action=b?`<div class="actions">${control('view-site','Find site')}${st.p?control('pause-site',b.paused?'Resume':'Pause',true)+control('priority',b.priority?'Use regular deliveries':'Prioritise deliveries'):control('dedicate-site','Hold dedication',true,!ready)}</div>`:
    `<div class="actions">${control('wonders','All wonders')}${control('plot-'+type,'Choose site · 250 drachmas',true,g.stage!==5||g.stock.coins<250)}</div>`
  return `<div class="works-grid">
    <section>
      <div class="monument-art hero-art">${img(type)}</div>
      <p class="wonder-intro"><small>After dedication</small><br>${w.benefit}</p>
      ${st?`<div class="row"><b>${st.reason||st.crew+' / 30 builders'}</b><strong>${st.percent}%</strong></div>${progress(st.percent)}
        <p class="note">${st.p?'Stage '+(b.phase+1)+' · '+st.p.name+' · At least '+Math.ceil(st.total-st.elapsed)+' more season'+(st.total-st.elapsed>1?'s':''):'Construction complete'}${need?'<br><span class="bad">Still needed · '+need+'</span>':''}</p>`:
        `<p class="note">${w.site} · ${w.n} × ${w.n} tiles · ${year(type)} years minimum · 30 builders<br>${g.stage!==5?'Construction unlocks after chapter five.':g.stock.coins<250?'Save 250 drachmas to mark out a site.':'One wonder per colony. Connect the site to the Agora by road.'}</p>`}
      ${action}
      ${b?`<p class="note">${b.priority?'The site takes all available supplies for this stage.':'Supplies arrive gradually each season.'} Builders come from citizens without another job. Delivered goods stay on site.</p>`:''}
    </section>
    <section><h3>Construction stages</h3>${stageList(type,b)}
      ${b?`<h4 class="ritual">Dedication festival</h4><div class="goals-list">${goals.slice(1).map(([text,n,t])=>`<div class="${n>=t?'good':''}">${n>=t?'✓':'○'} ${text} · ${n} / ${t}</div>`).join('')}</div>
      <p class="note">Each partner needs an Auto route with at least one delivery. Keep those routes open for the festival.</p>`:''}
    </section></div>
    ${keys.length?`<h3 class="ritual">Project supplies</h3>
     <p class="note">Select a supplier to order 10 units or set up an automatic route. Numbers show your stock. Connect a harbour and a trade warehouse to the Agora.</p>
     <div class="material-ports">${suppliers(g,keys)}</div>`:''}
    ${left.bronze?`<p class="note">Cast bronze at a smelter with copper and imported tin. ${Math.ceil(Math.max(0,left.bronze-g.stock.bronze)/5)} more batches at standard output. Copper can also be mined locally.</p>`:''}
    <div class="actions">${control('metals','Metals & mining')}${control('routes','Trade routes')}${b?control('cancel-site','Abandon site'):''}</div>`
}

export function celebration(g){
  const b=project(g),w=wonders[b.type]
  return `<div class="dedication"><div class="monument-art">${img(b.type)}</div><section>
    ${img('wreath')}<small>${esc(g.name)} · ${date({turn:b.completed})}</small>
    <h3>${w.name}</h3><p>${w.story}</p>
    <strong>${w.benefit}</strong>
    <p class="note">${b.completed-b.started} seasons of construction · Dedicated to ${w.patron}<br>All six chapters complete</p>
    <div class="actions">${control('view-site','Visit wonder',true)}${control('close','Keep building')}</div>
  </section></div>`
}
