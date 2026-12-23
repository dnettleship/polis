import {date,buildings,bands,defence,repairCost,resourceNames,recruits,raiderRoles,canRecruit,militiaSize,unitPower,fortuneLimit,unlocked,riderPlaces} from './game.js'
import {sideNames} from './walls.js'
import {regions} from './world.js'
import {button,img,eventBanner,esc} from './icons.js'
import {battleFrame,drawBattlefield} from './battle.js'

const fmt=n=>n.toLocaleString('en-US')
const stories={
  ionia:['Red sails have entered the bay.','The last red sail disappears beyond the headland.'],
  sicily:['The hill clans are crossing the olive groves below Etna.','The hill clans have withdrawn into the foothills of Etna.'],
  cyrene:['A cloud of dust rises above the coastal road.','The riders have vanished beyond the red dunes.'],
  cimmeria:['Riders have appeared on the steppe above the harbour.','The riders have turned back across the steppe.'],
  propontis:['Thracian war bands are coming down from the hills behind the walls.','The Thracians have gone back into the hills.'],
  liguria:['Salyan warriors are crossing the limestone hills above the city.','The Salyes have withdrawn into the hills.'],
  iberia:['Iberian warriors have come down the river valley.','The warriors have gone back up the valley.']
}
const panorama=(g,caption)=>eventBanner('raid-'+g.region,regions[g.region].name+' · '+caption)
// The first four coasts share four-row sheets. The later three have their
// own three-row sheets, in the same order as the regions.
const scenes={ionia:0,sicily:1,cyrene:2,cimmeria:3,propontis:0,liguria:1,iberia:2}
export function aftermathScene(region,kind){
  const later=!!regions[region].like,name=kind==='victory'?'Victory':'Loss'
  return {sheet:(later?'regional':'raid')+name,rows:later?3:4,row:scenes[region]}
}
const unitNames={hoplite:'Hoplites',peltast:'Peltasts',cavalry:'Noble cavalry',citizenRider:'Citizen riders'}
const unitIcon=k=>k==='cavalry'||k==='citizenRider'?`<span class="cavalry-icon">${img(k==='citizenRider'?'citizenCavalry':'nobleCavalry')}</span>`:img(k)

function aftermath(g,result){
  const {sheet,rows,row}=aftermathScene(g.region,result.kind)
  return `<div class="event-view aftermath" data-region="${g.region}" style="--scene:${row};--rows:${rows}">${img(sheet)}</div>
    <div class="event-when">${regions[g.region].name} · ${esc(g.name)} · ${date(result)}</div>`
}

export function battlefieldPanel(g,controls){
  const m=g.militia,band=bands[g.region]
  return `<div class="battle-muster">
      <div class="battle-side">${unitIcon(m.cavalry?(m.sponsors?.[0]?.startsWith('stables:')?'citizenRider':'cavalry'):m.hoplite||!m.peltast?'hoplite':'peltast')}<div>City militia<b id="militia-count"></b></div></div>
      <small>${regions[g.region].name} · ${date(g)}</small>
      <div class="battle-side enemy">${img(band.image)}<div>${band.name}<b id="raider-count"></b></div></div>
    </div>
    <canvas id="battlefield" width="1600" height="800" role="img" aria-label="The militia and ${band.name} on the field outside ${esc(g.name)}"></canvas>
    <div class="battle-progress"><div></div></div>
    <div class="battle-controls">
      <div role="group" aria-label="Battle speed">${controls}</div>
      <strong role="status"></strong>
      ${button('defence','City defence')}
    </div>`
}

// Keep the labels outside the painting so that even large armies are visible.
export function paintBattle(modal,g,art,paused){
  const frame=battleFrame(g)
  if(!frame)return
  const {kind,f,roster,allies}=frame
  drawBattlefield(modal.querySelector('#battlefield'),art,g,frame)
  const update=(selector,value)=>{
    const el=modal.querySelector(selector)
    if(el.textContent!==value)el.textContent=value
  }
  const loss=frame.losses
  const count=(n,lost)=>fmt(n-lost)+(lost?'  (−'+lost+')':'')
  update('#militia-count',count(allies,loss?militiaSize(loss):0))
  update('#raider-count',count(roster.raiders,loss?.raiders||0))
  const resolved=kind!=='attack'
  const phase=resolved?(kind==='victory'?'Raid repelled':'Defences breached'):
    !allies?'Unopposed advance':f<.25?'Forming ranks':f<.55&&(roster.peltast||roster.raiders>1)?'Volley':f<.68?'Advance':'Close combat'
  update('.battle-controls strong',paused?'Paused · '+phase:phase)
  modal.querySelector('.battle-progress div').style.transform='scaleX('+(resolved?1:f)+')'
  if(resolved){
    const button=modal.querySelector('.battle-controls [data-action="defence"]')
    if(button){
      button.dataset.action='raid-report'
      button.textContent='View report'
      button.classList.add('primary')
    }
  }
  return frame
}

function raidReport(result){
  if(!result?.losses)return ''
  const v=result.volley
  const row=(key,label)=>`<tr><th scope="row">${label}</th><td>${result[key]}</td><td class="${result.losses[key]?'bad':''}">${result.losses[key]}</td><td>${result[key]-result.losses[key]}</td></tr>`
  return `<section class="raid-report">
    <div class="row"><h4>Last raid · ${result.kind==='victory'?'Victory':'Defeat'}</h4><small>${date(result)}</small></div>
      ${result.fortune&&result.power?`<small class="raid-fortune">Fortune ${result.fortune>0?'+':'−'}${Math.abs(result.fortune)}% · Defence ${result.power} → ${fmt(result.power*(100+result.fortune)/100)} vs ${result.force}</small>`:''}
    <table aria-label="Raid casualties">
      <thead><tr><th>Forces</th><th>Started</th><th>Lost</th><th>Survived</th></tr></thead>
      <tbody>${row('hoplite','Hoplites')}${row('peltast','Peltasts')}${result.cavalry?row('cavalry','Cavalry'):''}${row('raiders','Raiders')}</tbody>
    </table>
    ${v?`<small class="raid-volley">Lost during volleys · Militia ${militiaSize(v)} · Raiders ${v.raiders}</small>`:''}
  </section>`
}

function repairs(g,costMarkup){
  const ruins=g.buildings.filter(b=>b.burned)
  if(!ruins.length)return ''
  return `<div class="row subrow repairs">${img('ruin')}<b>${ruins.length} ${ruins.length===1?'ruin':'ruins'}</b>${costMarkup(repairCost(ruins))}${button('repairall','Repair all')}</div>`
}

// What the wall and the city's arms add to its defence.
function fortifications(g,s,d){
  const m=g.militia
  const wall=d.fortified?`<div class="row subrow wall-defence">${img('gatehouse')}<div class="summary"><b>The Great City Wall is complete</b><small>No band can breach the walls. Raids and tribute demands have ended for good.</small></div>${button('wall','City wall')}</div>`:
    s.wall?`<div class="row subrow wall-defence">${img('wall')}<div class="summary"><b>City wall · ${sideNames[d.approach]} approach · ${d.wallProtection}%</b><small>The next band is expected from the ${sideNames[d.approach].toLowerCase()}. The defences there turn back ${d.wallProtection}% of attacks.${m.repelled?' Last turned back a band in '+date({turn:m.repelled.turn})+'.':''}</small></div>${button('wall','City wall')}</div>`:
    `<div class="row subrow wall-defence">${img('wall')}<div class="summary"><b>No city wall</b><small>Build the Great City Wall to turn raiders back before they reach the city.</small></div>${button('wall','City wall')}</div>`
  const edge=d.edge?`<small class="good">Arms, horses${g.region==='ionia'?', the fleet':''} and policy add ${d.edge}% to every soldier.</small>`:''
  return wall+edge
}
export function defencePanel(g,s,costMarkup,note){
  const m=g.militia,d=defence(g,s),band=d.band
  const citizens=(m.sponsors||[]).filter(id=>id.startsWith('stables:')).length
  const deadline=m.attacking?date(g)+' · One season to respond':d.fortified?'Protected by the city wall':d.peace?'Truce until '+date({turn:m.peace}):'Next raid · '+date({turn:m.next})
  const imminent=m.attacking||(!d.peace&&d.remaining<=3)
  const target=resourceNames[band.target].toLowerCase()
  const roles=raiderRoles(band,d.raiders),fallen=m.rangedLosses?.raiders||0
  const melee=roles.melee-fallen
  const fighters=(band.melee==='axe'?'axe':'swords')+(melee===1?'man':'men')
  const ranged=(band.ranged==='bow'?'archer':'skirmisher')+(roles.ranged===1?'':'s')
  return `${panorama(g,deadline)}
    ${!m.attacking&&m.outcome?.losses?`<button class="last-raid" data-action="raid-report">${img('scroll')}Last raid · ${m.outcome.kind==='victory'?'Victory':'Defeat'}<span>View report ›</span></button>`:''}
    <div class="raid-band">${img(band.image)}
      <div><h3>${band.name}</h3>
      ${imminent?`<div>${stories[g.region][0]}</div>`:''}
      <small>${d.raiders-fallen} ${d.raiders-fallen===1?'raider':'raiders'} · ${melee} ${fighters} and ${roles.ranged} ${ranged} · Targeting ${target}</small></div>
    </div>
    ${note?`<p class="repair-note" role="status">${esc(note)}</p>`:''}
    ${repairs(g,costMarkup)}
    ${fortifications(g,s,d)}
    <div class="raid-muster">
      <div class="row"><b>Militia · ${d.total} / ${d.limit}</b><strong class="${d.close?'uncertain':d.power>=d.force?'good':'bad'}">${m.rangedLosses?'Mustered defence':'Defence'} ${d.power} vs ${d.force}</strong></div>
      <div class="raid-meter"><div style="width:${Math.min(100,100*d.power/d.force)}%"></div></div>
      ${d.close?`<small class="uncertain">Close contest · Fortune can shift defence by ±${fortuneLimit}%.</small>`:''}
      ${['barracks','largeBarracks'].map(k=>{
        const b=buildings[k],open=unlocked(g,k)
        return `<div class="row subrow">${img(b.icon||k)}<div class="summary"><b>${b.name} · ${s.n(k)} connected</b>
          <small>${b.places} places${open?k==='largeBarracks'?' · Two seasons':'':' · Reach '+b.unlock+' citizens'}</small>
          ${costMarkup(b.cost)}</div><button class="action" data-action="${k}" aria-label="Build ${b.name}" ${open?'':'disabled'}>Build</button></div>`
      }).join('')}
      ${Object.entries(recruits).map(([k,cost])=>{
        const citizen=k==='citizenRider',unit=citizen?'cavalry':k
        const count=citizen?citizens+'/'+(s.n('stables')*riderPlaces):k==='cavalry'?((m.cavalry||0)-citizens)+'/'+s.nobles:m[k]||0
        let hint=''
        if(unit==='cavalry'&&!s.n('stables'))hint+=' · Connect stables'
        if(k==='cavalry'&&!s.n('largeBarracks'))hint+=' · Complete and connect a Large Barracks'
        if(k==='cavalry'&&!s.nobles)hint+=' · Needs a noble villa'
        return `<div class="row subrow">
        ${unitIcon(k)}<div class="summary"><b>${unitNames[k]} · ${count}</b>
        <small>+${unitPower(band,unit)} defence each${hint}</small></div>
        ${costMarkup(cost)}<button class="action" data-recruit="${k}" aria-label="Recruit ${unitNames[k].toLowerCase()}" ${canRecruit(g,d,k,s)?'':'disabled'}>Recruit</button></div>`}).join('')}
      <div class="row subrow">${img('stables')}<div class="summary"><b>Stables · ${s.n('stables')} connected</b><br>${costMarkup(buildings.stables.cost)}</div>${button('stables','Build stables')}</div>
      <div class="row raid-stock"><small>In reserve</small>${costMarkup({coins:g.stock.coins,wood:g.stock.wood,iron:g.stock.iron})}</div>
    </div>
    <div class="row tribute"><div><b>Tribute · Four years of peace</b>
      <small>${d.peace?'Truce in effect':'Next demand rises to '+fmt(Math.ceil(m.price*1.5))+' drachmas.'}</small></div>
      <button class="action" data-action="tribute" ${d.peace||d.fortified||m.price>g.stock.coins?'disabled':''}>Pay ${fmt(m.price)} drachmas</button></div>
    <div class="actions">${button('metals','Metals & mining')}${m.attacking?button('watch','Watch the raid',true):button('close','Return to city',true)}</div>
    <details><summary>Militia and recruitment</summary><p>Connect either barracks to recruit infantry and, with stables, citizen riders. Each stables supports two citizen riders. Noble cavalry also needs a completed Large Barracks. Population permits one per six citizens, with a minimum of four. Each noble villa can sponsor one rider within that limit. If it downgrades, its rider leaves. Fortune can raise or lower defence by up to ${fortuneLimit}% each raid.</p></details>`
}

export function raidOutcome(g,costMarkup){
  const m=g.militia,r=m.outcome,won=r.kind==='victory'
  const story=won?stories[g.region][1]+' The buildings and stores are safe.':
    r.stolen?`${r.burned} ${r.burned===1?'building was':'buildings were'} burned. The Agora survived.`:esc(m.last)
  const losses=r.stolen?Object.entries(r.stolen).filter(([,n])=>n>0):[]
  return `${aftermath(g,r)}
    <div class="raid-band">${img(won?'wreath':'fire')}<div><h3>${bands[g.region].name}</h3>${story}</div></div>
    ${losses.length?`<div class="raid-loot">${losses.map(([k,n])=>`<span>${img(k)}<b>−${fmt(n)}</b><small>${resourceNames[k]}</small></span>`).join('')}</div>`:''}
    ${r.luxuriesLost?`<p class="bad">Unguarded luxury goods lost · ${r.luxuriesLost}</p>`:''}
    ${raidReport(r)}
    ${r.dismissal?`<p class="repair-note">${esc(r.dismissal)}</p>`:''}
    ${won?'':repairs(g,costMarkup)}
    <div class="actions">${button('defence','City defence')}${button('close','Return to city',true)}</div>`
}

export function peacePanel(g,amount){
  return `${panorama(g,g.name+' · '+date(g))}
    <div class="raid-band">${img('branch')}<div><h3>Four years of peace</h3>
    The ${bands[g.region].name} accepted ${fmt(amount)} drachmas. Your truce lasts until ${date({turn:g.militia.peace})}.</div></div>
    <p class="note">The next tribute will cost ${fmt(g.militia.price)} drachmas.</p>
    <div class="actions">${button('defence','City defence')}${button('close','Return to city',true)}</div>`
}
