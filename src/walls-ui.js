// Panels for the Great City Wall: the survey bar, the project plans and the
// gallery card beside the wonders.
import {img,esc,button} from './icons.js'
import {wallSides,sideNames,wallProtection,wallUnlock,wallBills,approachText,knownApproaches,wallPrestige,wallHappiness} from './walls.js'
import {resourceNames,date} from './game.js'
import {materials} from './metals.js'

const label=k=>materials[k]||resourceNames[k]
const lots=cost=>Object.entries(cost).map(([k,n])=>`<span class="lot">${img(k)}${n} ${label(k)}</span>`).join('')
const progress=value=>`<div class="progress" role="progressbar" aria-label="Construction" aria-valuenow="${value}"><div style="width:${value}%"></div></div>`
const stageNames=['Not started','Excavated','Foundations','Masonry','Parapets','Complete']

export const wallStory='The citizens dig a ditch around the city, then raise a wall of dressed limestone with a parapet walk and gatehouses where the roads leave. When the last gate swings shut, no raiding band will dare an attack.'

// The card shown beside the four wonders.
export function wallCard(g){
  const open=Math.max(g.best??0,g.pop)>=wallUnlock
  return `<button data-action="wall" class="wall-card">
    <div class="monument-art">${img('wall')}</div>
    <div class="monument-caption"><small>${open?'Around the city':'Unlocks at '+wallUnlock+' citizens'} · Five stages</small>
      <h3>Great City Wall</h3><p>Each finished side turns raiders away. A complete wall ends raids and tribute for good. Builds beside any wonder.</p><b>${g.wall?'Manage project':'View plans'} &nbsp;›</b></div>
  </button>`
}

// The bar shown while the player previews a route.
export function surveyBar(plan,canAfford){
  const blocked=plan.blocked.length
  return `<strong>Great City Wall</strong>
    <span class="survey-facts">${plan.total} sections · ${plan.gates} ${plan.gates===1?'gate':'gates'}${blocked?` · <b class="bad">${blocked} blocked</b>`:''}</span>
    <button class="find" data-action="wall-narrow" aria-label="Narrow the route">− Narrow</button>
    <button class="find" data-action="wall-widen" aria-label="Widen the route">+ Widen</button>
    <button class="find primary" data-action="wall-commit" ${plan.total&&canAfford?'':'disabled'}>Begin works</button>
    <button aria-label="Cancel survey" data-action="cancel">✕</button>`
}

export function wallPlans(g,s,plan){
  const bills=plan?plan.bills:wallBills(90,4)
  const open=Math.max(g.best??0,g.pop)>=wallUnlock
  const seasons=bills.reduce((n,p)=>n+p.seasons,0)
  return `<div class="wall-plans">
    <div class="wall-hero">${img('wall')}${img('gatehouse')}</div>
    <p>${wallStory}</p>
    <p class="note">The wall follows a rectangle around your houses and civic buildings. The sea and the hills need no wall. Each road that crosses it becomes a gatehouse, and buildings on the line leave gaps until you clear them. Mines, quarries, lumber yards and harbours stay outside.</p>
    <table class="wall-table"><thead><tr><th>Stage</th><th>Fastest</th><th>Raids stopped on a finished side</th></tr></thead><tbody>
      ${bills.map((p,k)=>`<tr><td>${k+1} · ${p.name}</td><td>${p.seasons} seasons</td><td>${wallProtection[k+1]}%</td></tr>`).join('')}</tbody></table>
    <p class="note">About ${Math.ceil(seasons/4)} years with a full crew of 30 spare citizens, more for a long wall. The bill grows with the length of the wall. ${plan?'This route needs':'A typical route needs'} ${lots(sum(bills))}.</p>
    <p class="note">Completing the wall adds ${wallPrestige} prestige and ${wallHappiness} happiness, and the city never again faces a raid or a tribute demand. It can stand beside a dedicated wonder.</p>
    <div class="actions">${open?button('survey-wall','Survey the route',true):`<span class="bad">Reach ${wallUnlock} citizens to begin.</span>`}${button('wonders','Wonders')}</div>
  </div>`
}
function sum(bills){
  const total={}
  for(const p of bills)for(const [k,n] of Object.entries(p.cost))total[k]=(total[k]||0)+n
  return total
}

export function wallPanel(g,s){
  const st=s.wall,w=g.wall
  if(!st)return wallPlans(g,s)
  const bill=st.bill
  const weakest=st.active.filter(x=>x.protection<100).sort((a,b)=>a.protection-b.protection)
  const eta=st.complete?'Complete':st.seasons===Infinity?'No spare workers':'About '+st.seasons+' seasons at this pace'
  return `<div class="wall-plans">
    <div class="row"><h3>${st.complete?'The walls stand complete':'Stage '+(w.phase+1)+' of 5 · '+esc(bill.name)}</h3><span class="chip">${st.percent}%</span></div>
    ${progress(st.percent)}
    <div class="wall-facts">
      <span>${img('people')}<b>${st.complete?0:st.crew}</b> of 30 workers</span>
      <span>${img('defence')}<b>${st.complete?'100%':st.protection+'%'}</b> weakest side</span>
      <span>${img('wall')}<b>${st.covered}%</b> of the perimeter at this stage</span>
      <span>${img('scroll')}${eta}</span>
    </div>
    ${st.reason&&!st.complete?`<p class="bad">${esc(st.reason)}</p>`:''}
    ${st.complete?`<p class="good">Finished in ${date({turn:w.completed})}. No band can breach the walls. Raids and tribute demands have ended.</p>`:''}
    <table class="wall-table"><thead><tr><th>Side</th><th>Stage</th><th>Built</th><th>Protection</th><th></th></tr></thead><tbody>
      ${st.sections.map(x=>x.len?`<tr class="${w.priority===x.id?'chosen':''}"><td>${x.name}<small>${x.len} sections${x.gates?' · '+x.gates+(x.gates===1?' gate':' gates'):''}${x.blocked?' · <b class="bad">'+x.blocked+' blocked</b>':''}</small></td>
        <td>${stageNames[x.stage]}</td><td>${Math.round(x.fraction*100)}%</td><td class="${x.protection>=65?'good':x.protection>=10?'':'bad'}">${x.protection}%</td>
        <td>${st.complete?'':`<button class="action" data-action="wall-priority-${x.id}" aria-pressed="${w.priority===x.id}">${w.priority===x.id?'First':'Build first'}</button>`}</td></tr>`:
        `<tr class="note"><td>${sideNames[x.id]}</td><td colspan="4">Open sea or hills · no wall needed</td></tr>`).join('')}
    </tbody></table>
    ${st.complete?'':`<section><h4>This stage’s bill</h4><div class="wall-bill">${Object.entries(bill.cost).map(([k,n])=>{
      const got=w.delivered[k]||0
      return `<div class="${st.shortage.includes(k)?'bad':''}">${img(k)}<span>${label(k)}<small>${got} delivered · ${Math.max(0,n-got)} to go · ${g.stock[k]||0} in store</small></span></div>`}).join('')}</div>
      <p class="note">Supplies arrive a share at a time each season. Prioritise deliveries to send as much as possible now.</p></section>`}
    <section><h4>Approaches</h4>
      <p>${approachText[g.region]??'Raiders scout the walls'}. They usually strike the ${knownApproaches(g.region).map(id=>sideNames[id].toLowerCase()).join(' or ')} side.</p>
      ${weakest.length?`<p class="note">Vulnerable · ${weakest.map(x=>x.name+' '+x.protection+'%').join(' · ')}</p>`:''}
      ${g.militia.repelled?`<p class="good">${date({turn:g.militia.repelled.turn})} · The walls turned back the ${esc(g.militia.repelled.band)} at the ${sideNames[g.militia.repelled.approach].toLowerCase()} approach.</p>`:''}
      ${g.militia.breach&&g.militia.breach.turn>(g.militia.repelled?.turn??-1)?`<p class="bad">${date({turn:g.militia.breach.turn})} · Raiders broke through the ${sideNames[g.militia.breach.approach].toLowerCase()} approach (${g.militia.breach.protection}% protection).</p>`:''}
    </section>
    <div class="actions">
      ${st.complete?'':button('wall-rush',w.rush?'Normal deliveries':'Prioritise deliveries')+button('wall-pause',w.paused?'Resume work':'Pause work')}
      ${button('wall-view','Show on map')}${button('wall-overlay','Defence overlay')}${st.complete?'':button('wall-abandon','Abandon')}${button('close','Continue',true)}
    </div>
  </div>`
}
