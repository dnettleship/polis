import {DY,tile,regions,clamp} from './world.js'
import {buildings,toolFor,nameOf,resourceNames,createGame,analyse,apply,plan,complete,exchange,date,sites,needsConstruction,advanceConstruction,seasonLength,center,depositIndex,gods,record,festival,coastal,defence,tribute,recruit,repair,sendAthletes,advanceVolleys,reconcileCavalry,playHappiness,crafts,unlocked,unlockOf,commissionVessel,setPolicy,size} from './game.js'
import {decorations,isDecor} from './decor.js'
import {survey,bestMargin,commitWall,wallSides} from './walls.js'
import {wallPanel,wallPlans,surveyBar} from './walls-ui.js'
import {councilPanel} from './civic-ui.js'
import {forgeModes} from './economy.js'
import {roadPrice,connection} from './roads.js'
import {Scene,loadArt,overlays,art} from './render.js'
import {icon,img,esc,button,closeButton} from './icons.js'
import {tradingPartners} from './trade.js'
import {scheduleVisit,nextVisitDue} from './visits.js'
import {modeChooser,campaignPanel,chooseRegion,expedition,foundSyracuse,patronBlessing} from './campaign-ui.js'
import {eclipseDue,resolveEclipse,modes,prepareWorld,newWorld,nextColony,selectCity,settle,seasonReport,snapshot,switchWorld,restoreSave} from './campaign.js'
import {openTrade} from './trade-ui.js'
import {ledger} from './ledger.js'
import {retreatDuration} from './battle.js'
import {defencePanel,raidOutcome,peacePanel,battlefieldPanel,paintBattle} from './raid-ui.js'
import {disasterPanel,earthquakePanel,quakeRuins} from './disaster-ui.js'
import {gallery,blueprint,metalPanel,celebration} from './wonder-ui.js'
import {project,wonders,dedicate} from './wonders.js'
import {mines,recipes} from './metals.js'
import {specialties} from './regional.js'
import {gamesPanel,gamesResults,selectedAthletes,updateEntry} from './games-ui.js'
import {guide} from './guide.js'
import {held,panDirection,bindKeys,bindPointer} from './input.js'
import {saveForm,savedGames,deleteEntry,savesTab} from './saves-ui.js'
import {storage,backupKey,readSaves} from './storage.js'
import {inspectPanel} from './inspect-ui.js'
import {speak,hush} from './voices.js'
import {soundscape,ambience,effect,audioContext,output,battleSounds} from './sounds.js'
import {female} from './people.js'
import {eclipsePanel,artFor,freeplayPanel,coloniesPanel,goalsPanel,chroniclePanel,settingsPanel,templesPanel,festivalPanel,tasksPanel,hosts} from './city-ui.js'

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const map=$('#map'), mini=$('#mini'), modal=$('#modal')
const watching=()=>modal.open&&modal.classList.contains('battle-dialog')
const fmt=n=>n.toLocaleString('en-US')
const sign=n=>n>0?'+'+n:String(n)
const categories=[
  ['road','Road','road'],['house','Housing','house'],['food','Food','farm',['farm','fishery','orchard','granary','sheepfold','winery']],
  ['services','Services','fountain',['fountain','park','physician','council']],['industry','Industry','quarry',['timber','quarry','yard','kiln','olivePress','blacksmith','ironMine','copperMine','smelter']],
  ['trade','Trade','market',['market','harbour','warehouse','beacon','shipyard']],['temples','Temples','hall'],['culture','Culture','theatre',['theatre','gymnasium','garden','tavern','square']],
  ['decor','Decor','decorFlowers',Object.keys(decorations)],['defence','Defence','defence'],['remove','Clear','remove']
]
const resources=['coins','food','wood','stone','people','happiness']
let scene,sim,tool,menu,selected,preview,hover,pointer,drag,chosenRegion,chosenPatron='athena'
let speed=1,lastSpeed=1,collapsed=false,sound=false,cityAmbience=true,fastGraphics=false,listened=0,toastTimer,win=false
let dirty=true,saved=true,undoStack=[]
// The wall survey being previewed, and the player's road preference.
let wallSurvey=null,autoRoad=true
try{autoRoad=localStorage.getItem('polis.autoroad')!=='off'}catch{}
let inMenu=true,pendingGames
let choices=[],siteIndex=0
const restricted={fishery:'beach',harbour:'beach',timber:'woodland edge',quarry:'hillside',
  ironMine:'iron deposit',copperMine:'copper deposit',colossus:'coastal site',pharos:'coastal site',shipyard:'coastal site'}
let stored,keepSaving=true,notice
try{stored=localStorage.getItem(storage)}catch{}
let {data,problem}=readSaves(stored)
if(data)try{
  data.saves??=[]
  data.archives??=[]
  prepareWorld(data)
}catch(err){console.error(err);data=null;problem='broken'}
// Keep the unreadable text before any autosave can replace it. Without room
// for the copy, leave the original untouched and stop saving this session.
if(problem)try{localStorage.setItem(backupKey,stored)}catch{keepSaving=false;saved=false}
try{sound=localStorage.getItem('polis.sound')==='on';cityAmbience=localStorage.getItem('polis.ambience')!=='off';fastGraphics=localStorage.getItem('polis.graphics')==='fast'}catch{}
if(!data){
  data={quick:true,mode:'freeplay',current:0,saves:[],archives:[],games:[createGame('ionia','Kallipolis',true)]}
  prepareWorld(data)
}
let g=data.games[data.current]
if(!keepSaving)notice='Your saved games could not be read, and there was no room to keep a copy. This session will not be saved, so the old save stays untouched.'
else if(problem==='recovered')notice='Your last city could not be opened, so '+g.name+' was opened instead. A copy of the old save was kept.'
else if(problem)notice='Your saved games could not be read. A copy was kept in this browser, and a new city was started.'
function save(){
  if(data.quick)return true
  if(!keepSaving)return false
  const wasSaved=saved
  try{localStorage.setItem(storage,JSON.stringify(data));saved=true}catch{saved=false}
  // Warn once when saving starts failing, not every season.
  if(wasSaved&&!saved)notify('This browser could not save your progress. Delete old games under Load game to free space.',6000)
  return saved
}
function notify(text,ms=3300) {
  const el=$('#toast');el.textContent=text;el.hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>{
    el.hidden=true
    toastTimer=setTimeout(showQueued,250)
  },ms)
}
// Show the rest of the season's news one notice at a time, waiting while a
// report or other dialog covers the city.
function showQueued(){
  if(!queued.length)return
  if(modal.open)toastTimer=setTimeout(showQueued,500)
  else notify(queued.shift(),5500)
}
// A new season's news replaces anything still waiting from the last one,
// which the chronicle already holds.
let queued=[]
function announce(notices){
  queued=notices.slice(1)
  if(notices.length)notify(notices[0],5500)
}
function chime(melody=[392,523],length=.14,sfx) {
  if(!sound)return
  if(sfx)effect(sfx)
  try{
    const audio=audioContext()
    melody.forEach((f,k)=>{
      const time=audio.currentTime+k*.085,node=audio.createOscillator(),gain=audio.createGain()
      node.frequency.value=f
      gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(.054,time+.012);gain.gain.exponentialRampToValueAtTime(.0001,time+length+.07)
      node.connect(gain).connect(output());node.start(time);node.stop(time+length+.1)
    })
  }catch{sound=false;notify('Sound is unavailable in this browser.')}
}
const fx=name=>{if(sound)effect(name)}
// The city's ambience follows the middle of the view.
function listen(dt){
  if(!sound||!watching())battleSounds(null)
  if(!sound||!cityAmbience||inMenu||document.hidden||watching())return ambience(null)
  const radius=Math.max(scene.w,scene.h)*.55/scene.scale
  const vessels=[scene.ship&&{...scene.ship,trade:true},...scene.boats||[]].filter(Boolean)
  const mix=soundscape(g,sim,{x:scene.x,y:scene.y,radius,point:scene.view.point,unproject:scene.view.unproject},{speed,vessels})
  // Quieter when zoomed far out or behind a dialog.
  ambience(mix,dt,clamp(.55+scene.zoom*.25,.55,1)*(modal.open?.45:1))
}
function soundUI(){
  const b=$('#sound');b.innerHTML=icon(sound?'sound':'mute')
  b.dataset.tip=sound?'Mute sounds':'Enable sounds';b.setAttribute('aria-pressed',String(sound))
}
function costMarkup(cost){
  if(!cost)return ''
  return `<span class="cost">${Object.entries(cost).map(([r,n])=>`<span class="${n>g.stock[r]?'low':''}">${img(r)}${n}</span>`).join('')}</span>`
}
function makeHud(){
  for(const node of all('[data-icon]'))node.innerHTML=icon(node.dataset.icon)
  soundUI()
  $('#resources').innerHTML=resources.map(r=>`<button data-resource="${r}" aria-label="${resourceNames[r]}" class="resource">${img(r)}<span></span></button>`).join('')+
    `<button id="ledger" data-action="ledger" data-tip="City ledger · L" aria-label="City ledger">${img('scroll')}<span>Ledger</span></button>
    <button id="trade-routes" data-action="routes" data-tip="Trade routes · T" aria-label="Trade routes">${img('vessel')}<span>Trade</span></button>`
  $('#speeds').innerHTML=speedControls()
  $('#toolbar').innerHTML=categories.map(([id,label,image,sub])=>`<button class="${sub?'multi':''}" data-id="${id}" aria-label="${label}">${img(image)}<span>${label}</span></button>`).join('')
  updateSpeed()
}
function speedControls(battle=false){
  return ['pause','play','fast','fastest'].map((k,i)=>{
    const title=['Pause','Normal speed','Double speed','Quadruple speed'][i]
    return `<button aria-label="${title}" ${battle?'title':'data-tip'}="${title} · ${i?i+' ('+[0,1,2,4][i]+'×)':'Space'}" data-speed="${[0,1,2,4][i]}">${icon(k)}</button>`
  }).join('')
}
function updateSpeed(){
  dirty=true
  if(speed)lastSpeed=speed
  for(const btn of all('[data-speed]')){
    btn.classList.toggle('active',+btn.dataset.speed===speed)
    btn.setAttribute('aria-pressed',String(+btn.dataset.speed===speed))
  }
}
const cityMenu=()=>({freeplay:'My city',campaign:'Campaign',classic:'Colonies'})[data.mode]
function showTasks(){
  $('#tasks').innerHTML=tasksPanel(data,g,sim,collapsed)
}
function hud(){
  $('#name').textContent=g.name
  const region=regions[g.region]
  $('#location').textContent=region.name+' · '+region.sea
  $('#colony').dataset.tip=cityMenu()+' · '+(data.mode==='freeplay'?'Regional outlook and trade':'View colonies and expansion')
  $('#colony').setAttribute('aria-label',cityMenu()+' · '+g.name)
  for(const btn of all('.resource')){
    const r=btn.dataset.resource, value=r==='people'?g.pop:r==='happiness'?sim.happiness:g.stock[r]
    btn.lastElementChild.textContent=(value>=100000?(value/1000).toFixed(1)+'k':fmt(value))+(r==='happiness'?'%':'')
    if(sim.capacityByResource[r]){
      btn.style.setProperty('--filled',Math.min(100,value/sim.capacityByResource[r]*100)+'%')
      btn.classList.add('has-cap')
      btn.classList.toggle('full',value>=sim.capacityByResource[r])
    }
    btn.classList.toggle('bad',r==='food'&&sim.delta.food<0||r==='happiness'&&value<50)
  }
  const visitor=scene.locals.find(p=>p.visitor)
  $('#date').innerHTML=img(visitor?.image||'branch')+date(g)
  $('#date').dataset.tip=sim.local.title+' · Regional outlook & chronicles'
  showTasks()
  const d=defence(g,sim),raid=$('#raid')
  const recent=g.militia.outcome?.losses&&g.turn===g.militia.outcome.turn
  $('#hud').classList.toggle('raid-view',!!(g.militia.attacking||recent))
  raid.hidden=d.remaining>3&&!recent
  raid.classList.toggle('report',!!recent)
  raid.dataset.action=recent?'raid-report':'defence'
  if(!raid.hidden){
    raid.innerHTML=img('banner')+(recent?'View raid report':g.militia.attacking?'Raid in progress · Defence':'Raid in '+d.remaining+' seasons · Defence')
    raid.style.top=($('#tasks').offsetTop+$('#tasks').offsetHeight+10)+'px'
  }
  if(selected)inspect()
}
function inspect(){
  const el=$('#inspect')
  if(!selected){el.hidden=true;return}
  el.innerHTML=inspectPanel(selected,{g,sim,scene,costMarkup,cityMenu:cityMenu()})
  el.hidden=false
}
function select(b){
  if(b&&$('#hud').classList.contains('ui-hidden'))$('#hud').classList.remove('ui-hidden')
  // Select a line for the panel even when sound is off.
  if(b?.k!==undefined&&b.k!==selected?.k)speak(b,female.has(b.image),sound)
  else if(b?.k===undefined)hush()
  selected=b;inspect();$('#inspect').scrollTop=0;dirty=true
}
function centreSelection(x,y){
  const panel=$('#inspect').getBoundingClientRect()
  const offset=innerWidth<=560?(innerHeight-panel.top-128)/2:0
  scene.pan(x,y+offset/scene.scale)
}
function refresh(layout=false) {
  const previous=sim
  sim=analyse(g)
  scene.visit=scheduleVisit(data,sim)
  if(preview?.type==='house')preview=plan(g,sim,'house',preview)
  if(layout||previous?.playhouses.length!==sim.playhouses.length||previous?.luxuries.length!==sim.luxuries.length||previous.local.fair!==sim.local.fair)scene.update(g,sim)
  else{
    scene.s=sim
    scene.updateStorage()
    if(previous.festival?.guests!==sim.festival?.guests)scene.updatePeople(g,sim)
  }
  if(selected?.festival&&!sim.festival)select(null)
  const message=complete(g,sim)
  if(message){
    chime([392,494,587,784],.4);notify(message,4400)
    if(g.stage===5)win=true
  }
  hud();save();dirty=true
  if(win&&!modal.open){win=false;showDialog('goals')}
}
function resetChoice(){
  menu=tool=preview=hover=null
  choices=[]
  $('#chosen').hidden=$('#submenu').hidden=$('#warning').hidden=$('#tooltip').hidden=true
  for(const el of all('#toolbar button'))el.classList.remove('active')
  map.className='';dirty=true
}
function projectChoices(){
  const offset=(toolFor(g,tool).n-1)/2
  for(const p of choices)Object.assign(p,scene.view.point(p.i+offset,p.j+offset))
}
function findSite(auto=false){
  if(!choices.length){notify('No open sites remain.');return}
  if(mines.includes(tool)){
    // Aim at one legal centre per seam, even if its remaining spaces are split.
    const targets=new Map()
    for(const p of choices){
      const index=depositIndex(g.region,tool,p.i,p.j)
      if(!targets.has(index))targets.set(index,p)
    }
    const p=[...targets.values()][siteIndex]
    // Keep deposits clear of the top bar when the camera reaches the map edge.
    const minScale=innerHeight*(scene.portrait?.49:.32)/Math.min(p.y,scene.view.height-p.y)
    scene.zoomTo(Math.max(scene.zoom,minScale/scene.base,1.8/scene.base))
    scene.pan(p.x,p.y)
    siteIndex=(siteIndex+1)%targets.size
    notify('Choose a highlighted '+restricted[tool]+'.',2200)
    dirty=true
    return
  }
  const visible=choices.some(({x,y})=>{
    const p=scene.screen(x,y)
    return p.x>innerWidth*.22&&p.x<innerWidth*.84&&p.y>innerHeight*.24&&p.y<innerHeight*.72
  })
  if(!auto||!visible){
    const p=choices[siteIndex]
    scene.pan(p.x,p.y)
    const next=choices.findIndex((o,k)=>k>siteIndex&&Math.hypot(o.x-p.x,o.y-p.y)>145)
    siteIndex=Math.max(0,next)
    dirty=true
  }
  notify('Choose a highlighted '+restricted[tool]+'.',2400)
}
function buildGroup(id){
  const group=categories.find(row=>row[0]===id)?.[3]
  const special=specialties[g.region]
  return special.category===id?[...group,special.type]:group
}
function chooseTool(id){
  resetChoice();select(null)
  const category=categories.find(([key,,,sub])=>key===id||sub?.includes(id))
  const name=buildings[id]?.category||(gods[id]?'temples':id==='barracks'?'defence':category[0])
  const group=buildGroup(id)
  $('#toolbar [data-id="'+name+'"]').classList.add('active')
  if(group&&name===id){
    menu=id
    const el=$('#submenu')
    el.classList.toggle('decor-menu',id==='decor')
    el.innerHTML=group.map(k=>{
      const def=buildings[k],open=unlocked(g,k)
      return `<button data-build="${k}" class="${def.region?'local-build':''} ${open?'':'locked'}">
        ${artFor(k)}<strong>${def.name}</strong>${open?costMarkup(def.cost):'<small>'+unlockOf(k)+' citizens</small>'}</button>`
    }).join('')
    if(id==='industry')el.insertAdjacentHTML('beforeend','<button data-action="metals">'+img('bronze')+'<strong>Metals & mining</strong><small>Stocks & recipes</small></button>')
    if(id==='culture')el.insertAdjacentHTML('beforeend','<button data-action="olympics">'+img('runner')+'<strong>Olympic Games</strong><small>Every four years</small></button><button data-action="wonders">'+img('wreath')+'<strong>Wonders</strong><small>Chapter VI · M</small></button><button data-action="wall">'+img('gatehouse')+'<strong>City wall</strong><small>'+(g.wall?'Manage project':'Late-game project')+'</small></button>')
    if(id==='trade')el.insertAdjacentHTML('beforeend','<button data-action="routes" data-tip="Trade with other cities · T">'+img('vessel')+'<strong>Trade routes</strong><small>World map · T</small></button>')
    el.hidden=false
  }else{
    tool=id;map.className='placing'
    const el=$('#chosen')
    const chosen=toolFor(g,id)
    const roads=id!=='road'&&id!=='remove'&&!isDecor(id)&&id!=='park'&&id!=='garden'
    el.innerHTML=`<strong>${chosen.name}</strong>${costMarkup(chosen.cost)}${roads?`<button class="find auto-road ${autoRoad?'on':''}" data-action="autoroad" aria-pressed="${autoRoad}" data-tip="Add a connecting road at ${roadPrice} drachmas a tile">${autoRoad?'☑':'☐'} Auto road</button>`:''}<button aria-label="Cancel tool" data-action="cancel">${icon('close')}</button>`
    el.hidden=false
    if(restricted[id]){
      el.insertAdjacentHTML('beforeend','<button class="find" data-action="find">'+icon('target')+' Find site</button>')
      choices=sites(g,sim,id).sort((a,b)=>Math.hypot(a.i,a.j)-Math.hypot(b.i,b.j))
      projectChoices()
      siteIndex=0
      findSite(true)
    }
  }
  chime([420])
}
function placement(p){
  const z=scene.world(p.x,p.y)
  if(tool==='remove'){
    const b=scene.hit(p.x,p.y,false)
    return b?{i:b.i,j:b.j}:tile(z.x,z.y)
  }
  const n=toolFor(g,tool).n
  const dest=tile(z.x,z.y-(n-1)*DY)
  if(coastal(tool)||mines.includes(tool)||wonders[tool]?.coast){
    const cursor=scene.viewPoint(p.x,p.y)
    const nearby=choices.map(({i,j,x,y})=>{
      return {i,j,dist:Math.hypot(x-cursor.x,y-cursor.y)}
    }).sort((a,b)=>a.dist-b.dist)
    const best=nearby[0]
    if(best?.dist<(mines.includes(tool)?12:36))return {i:best.i,j:best.j}
  }
  return dest
}
function aim(p){
  const el=$('#warning')
  el.hidden=true;dirty=true
  if(!tool){
    hover=scene.hit(p.x,p.y)
    map.classList.toggle('hover',!!hover)
    return
  }
  const end=placement(p)
  preview=plan(g,sim,tool,drag?.start||end,end,{autoRoad})
  let msg=preview.error||(preview.noRoute?'No road route · Builds without a road':preview.detached?'Needs a road to operate':tool==='road'?preview.tiles.length+' tiles · '+preview.cost.coins+' drachmas':tool==='remove'?'Remove '+nameOf(preview.target):'')
  // Show the building, its road and the total before the player pays.
  let html=''
  if(preview.route){
    const base=preview.buildCost.coins||0,road=roadPrice*preview.route.length
    html=`<table class="cost-table"><tr><td>${esc(toolFor(g,tool).name)}</td><td>${base} drachmas</td></tr><tr><td>Connecting road · ${preview.route.length} ${preview.route.length===1?'tile':'tiles'}</td><td>${road} drachmas</td></tr><tr><th>Total</th><th>${base+road} drachmas</th></tr></table>${preview.error?'<b>'+esc(preview.error)+'</b>':''}`
  }
  if(msg||html){
    if(html)el.innerHTML=html;else el.textContent=msg
    el.className=preview.error?'bad':'';el.hidden=false
    el.style.left=clamp(p.x+14,8,innerWidth-el.offsetWidth-8)+'px'
    el.style.top=clamp(p.y+19,8,innerHeight-el.offsetHeight-8)+'px'
  }
}
function construct(p){
  if(p.error){notify(p.error,1800);return}
  const stock={...g.stock}
  const snapshot={buildings:g.buildings.slice(),stage:g.stage}
  apply(g,p)
  snapshot.diff=Object.fromEntries(Object.keys(stock).map(r=>[r,stock[r]-g.stock[r]]))
  undoStack.push(snapshot);if(undoStack.length>20)undoStack.shift()
  select(null);refresh(true)
  if(needsConstruction(p.type))select(g.buildings.find(b=>b.type===p.type&&b.i===p.i&&b.j===p.j))
  if(wonders[p.type]){
    undoStack=[]
    select(project(g))
  }
  if(p.noRoute)notify('No road route could be found. Draw a road to the Agora to put this building to work.')
  else if(p.detached)notify('Add a road to the Agora to put this building to work.')
  fx(p.type==='remove'?'demolish':p.type==='road'?'road':'build')
  // Decorations stay selected so the player can place several in a row.
  if(p.type!=='road'&&p.type!=='remove'&&!isDecor(p.type))resetChoice()
  else {preview=null;$('#warning').hidden=true}
}
function undo(){
  const prev=undoStack.at(-1)
  if(!prev||prev.stage!==g.stage)return notify('No recent construction to undo.')
  if(Object.keys(prev.diff).some(r=>g.stock[r]+prev.diff[r]<0))return notify('Cannot undo after spending the refund.')
  g.buildings=prev.buildings
  reconcileCavalry(g)
  for(const r in prev.diff)g.stock[r]+=prev.diff[r]
  undoStack.pop();resetChoice();select(null);refresh(true);notify('Construction undone.',1600)
}
function cancel(){
  if(wallSurvey){wallSurvey=null;$('#chosen').classList.remove('survey')}
  resetChoice();select(null);drag=null;pointer=null
}
function mapEvents(){
  bindPointer(map,mini,{
    cancel,
    pinchStart(){drag=null;preview=null;return scene.zoom},
    pinch(zoom,p){pointer=p;scene.zoomTo(zoom);dirty=true},
    press(p,e){
      pointer=p
      const road=tool==='road'&&e.button===0&&!e.shiftKey
      drag={...pointer,cx:scene.x,cy:scene.y,moved:false,start:road?placement(pointer):null}
      aim(pointer)
    },
    move(p){
      pointer=p
      if(drag){
        const x=pointer.x-drag.x,y=pointer.y-drag.y
        if(Math.hypot(x,y)>5)drag.moved=true
        if(drag.moved&&!drag.start){
          map.classList.add('grabbing');scene.pan(drag.cx-x/scene.scale,drag.cy-y/scene.scale)
          preview=hover=null;$('#warning').hidden=true;dirty=true;return
        }
      }
      aim(pointer)
    },
    release(p){
      map.classList.remove('grabbing')
      if(!drag)return
      if(!drag.moved||drag.start){
        aim(p)
        if(menu)resetChoice()
        else if(tool)construct(preview)
        else select(hover||null)
      }
      drag=null
    },
    lost(){drag=null;preview=null;dirty=true},
    leave(){if(!drag){pointer=preview=hover=null;dirty=true;$('#warning').hidden=true}},
    wheel(factor,p){scene.zoomTo(scene.zoom*factor,p.x,p.y);aim(p)},
    minimap(fx,fy){scene.pan(scene.view.width*fx,scene.view.height*fy);dirty=true}
  })
  bindKeys({
    active:()=>scene&&!modal.open&&!inMenu,watching,
    undo,cancel,act,
    togglePause(){speed=speed?0:lastSpeed;updateSpeed()},
    speed(rate){speed=rate;updateSpeed()},
    road:()=>chooseTool('road')
  })
  window.onresize=()=>{scene.resize();dirty=true}
}
function tooltipText(el){
  const {resource:r,tip,id,build}=el.dataset
  if(tip)return tip
  if(id==='temples')return 'Dedicate temples and hold festivals'
  if(id==='defence')return 'Recruit militia, build stables, pay tribute and repair ruins'
  if(id==='decor')return 'Wells, altars, trees, stalls and other single-tile decorations'
  if(r){
    const m=r==='happiness'?'Connected fountains, markets, theatres and sacred groves lift morale.'+(sim.plays?'<br>Yearly plays · +'+playHappiness+' happiness':'')+(sim.olympicBonus?'<br>Olympic victory · +'+sim.olympicBonus+' happiness':''):r==='people'?`${g.pop} of ${sim.capacity} places occupied · ${sign(sim.growth)} next season`:
      `${sign(sim.storedDelta[r])} next season${sim.capacityByResource[r]?'<br>Storage · '+g.stock[r]+' / '+sim.capacityByResource[r]:''}${g.stock[r]>=sim.capacityByResource[r]?'<br>Full · Build a '+(r==='food'?'granary':'storage yard'):''}`
    return `<b>${resourceNames[r]}</b><br>${m}<br><small>Click for the city ledger · L</small>`
  }
  const k=build||id,def=buildings[k]
  if(def)return `<b>${def.name}</b><br>${def.region?regions[def.region].name+' only<br>':''}${unlocked(g,k)?'':'<span class="bad">Reach '+unlockOf(k)+' citizens to build</span><br>'}${def.info}${costMarkup(def.cost)}`
  const group=buildGroup(id)
  if(group)return group.map(t=>buildings[t].name).join(' · ')+(id==='trade'?' · Trade routes (T)':id==='culture'?' · Olympic Games · Wonders (M) · City wall':id==='industry'?' · Metals & mining':'')
}
document.addEventListener('pointerover',e=>{
  const btn=e.target.closest('button'),el=$('#tooltip')
  if(!btn||modal.open||e.pointerType==='touch'||!sim)return
  if(btn.contains(e.relatedTarget))return
  const text=tooltipText(btn)
  if(!text)return
  el.innerHTML=text;el.hidden=false
  const r=btn.getBoundingClientRect()
  el.style.left=clamp(r.x+r.width/2-el.offsetWidth/2,6,innerWidth-el.offsetWidth-8)+'px'
  el.style.top=(r.top>innerHeight/2?r.top-el.offsetHeight-11:r.bottom+11)+'px'
})
document.addEventListener('pointerout',e=>{const b=e.target.closest('button');if(b&&!b.contains(e.relatedTarget))$('#tooltip').hidden=true})

// All dialogs except the live battlefield suspend time.
function dialog(title,body,wide=false){
  $('#tooltip').hidden=true
  modal.className='panel'+(wide?' wide':'')
  modal.innerHTML=`${closeButton('close')}<h2>${title}</h2><div class="rule"></div>${body}`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  held.clear()
}
function showDialog(type) {
  if(type==='new'){
    dialog('Choose a mode',modeChooser(),true)
    modal.classList.add('mode-dialog')
  }else if(type==='freeplay'){
    chosenRegion='ionia'
    dialog('Freeplay · 650 BC',chooseRegion(chosenRegion,true,chosenPatron),true)
  }else if(type==='expand'){
    const target=nextColony(data)
    if(target?.ready){
      chosenRegion=target.region
      dialog('Settle '+regions[chosenRegion].name,expedition(chosenRegion,data.games[0],chosenPatron))
    }else if(data.mode==='classic'){
      chosenRegion=g.region
      dialog('Choose a region',chooseRegion(chosenRegion,false,chosenPatron),true)
    }else showDialog('colonies')
  }else if(type==='colonies'){
    if(data.mode==='campaign')return dialog('Campaign',campaignPanel(data))
    if(data.mode==='freeplay')return dialog('Freeplay · '+esc(g.name),freeplayPanel(g,sim))
    dialog('Your colonies',coloniesPanel(data,g,sim))
  }else if(type==='goals'){
    if(g.stage>=5)return showWonders()
    const {title,body}=goalsPanel(g,sim)
    dialog(title,body)
  }else if(type==='stock'||type==='ledger'){
    dialog('City ledger',ledger(g,sim),true)
    modal.classList.add('city-ledger')
  }else if(type==='log'){
    dialog(date(g),chroniclePanel(g,sim,scene,costMarkup))
  }else if(type==='settings'){
    dialog('Game menu · '+modes[data.mode],settingsPanel(data,{sound,cityAmbience,fastGraphics,saved,cityMenu:cityMenu()}))
  }else if(type==='guide'){
    dialog('How to play',guide())
  }
}
function load(i){
  pendingGames=null
  g=selectCity(data,i);undoStack=[];cancel();enterGame()
  speed=1;updateSpeed();scene.home();refresh(true)
  notify('Welcome to '+g.name+' · '+regions[g.region].name+'. '+specialties[g.region].flavour)
  chime([349,440,523,698],.38)
}
function showWonders(type){
  cancel()
  const b=project(g)
  if(b?.dedicated){
    dialog('The Age of Heroes',celebration(g),true)
    modal.classList.add('victory')
  }else if(b||type){
    type=b?.type||type
    dialog(wonders[type].name,blueprint(data,g,sim,type),true)
  }else dialog('The Age of Heroes',gallery(g),true)
  modal.classList.add('wonder-dialog')
  modal.style.setProperty('--coast','url('+ART['landscape-'+g.region]+')')
}
function showGames(results){
  if(!results)cancel()
  dialog(results?'Olympic results':'Olympic Games',results?gamesResults(results):gamesPanel(g,sim,costMarkup))
  modal.classList.add('event-dialog','games-dialog')
  updateEntry(modal,g,costMarkup)
}
modal.addEventListener('change',e=>{
  if(e.target.name==='athlete')updateEntry(modal,g,costMarkup)
})
function visitBuilding(b){
  if(!b)return
  modal.close();cancel()
  if(scene.plan)act('plan')
  select(b)
  const {i,j}=center(b),{x,y}=scene.view.point(i,j)
  scene.zoomTo(wonders[b.type]?1.65:2)
  centreSelection(x,y-(wonders[b.type]?52:12))
}
function act(action,walkerKey){
  dirty=true
  const b=project(g)
  if(action.startsWith('design-'))return showWonders(action.slice(7))
  if(action.startsWith('ruin-'))return visitBuilding(quakeRuins(g).find(site=>site.type===action.slice(5)))
  if(action.startsWith('plot-')){
    modal.close();cancel()
    if(scene.plan)act('plan')
    return chooseTool(action.slice(5))
  }
  if(action.startsWith('import-')){
    cancel();held.clear()
    return openTrade(data,modal,refresh,chime,action.slice(7))
  }
  if(action.startsWith('policy-')){
    if(setPolicy(g,sim,action.slice(7))){undoStack=[];refresh();chime([392,523,659])}
    return councilDialog()
  }
  if(action.startsWith('forge-')&&selected?.type==='blacksmith'){
    const mode=action.slice(6)
    if(forgeModes[mode]){selected.mode=mode;refresh();chime()}
    return
  }
  if(action.startsWith('wall-priority-')&&g.wall){
    const id=action.slice(14)
    if(wallSides.includes(id))g.wall.priority=g.wall.priority===id?null:id
    refresh();return wallDialog()
  }
  if(action.startsWith('furnace-'))return visitBuilding(g.buildings.filter(o=>o.type==='smelter'&&!o.burned)[Number(action.slice(8))])
  // A new craft takes effect next season. Finished stock stays in store.
  if(action.startsWith('craft-')&&selected?.type==='kiln'){
    const craft=action.slice(6)
    if(crafts[craft])selected.craft=craft
    else if(craft==='pottery')delete selected.craft
    refresh();chime()
    return
  }
  if(action.startsWith('make-')&&selected?.type==='smelter'){
    const mode=action.slice(5)
    if(recipes[mode]||mode==='idle'){selected.mode=mode;refresh();chime()}
    return
  }
  switch(action){
    case 'olympics':showGames();break
    case 'wall':wallDialog();break
    case 'survey-wall':startSurvey();break
    case 'wall-narrow':
    case 'wall-widen':
      if(wallSurvey){
        const margin=Math.max(1,Math.min(12,wallSurvey.margin+(action==='wall-widen'?1:-1)))
        wallSurvey=survey(g,sim.occ,size,margin);surveyUI()
      }
      break
    case 'wall-commit':
      if(wallSurvey&&commitWall(g,sim.occ,size,wallSurvey.margin)){
        record(g,'Surveyors marked out the Great City Wall. The excavation has begun.')
        undoStack=[];cancel();refresh(true);chime([262,330,392,523],.5);wallDialog()
      }
      break
    case 'wall-rush':
    case 'wall-pause':
      if(g.wall&&g.wall.phase<5){const k=action==='wall-rush'?'rush':'paused';g.wall[k]=!g.wall[k];refresh();wallDialog()}
      break
    case 'wall-view':
    case 'wall-overlay':{
      modal.close();cancel()
      scene.overlay='walls'
      $('[data-action="overlay"]')?.classList.add('on')
      if(action==='wall-view'&&g.wall){
        const a=scene.view.point(g.wall.i0,g.wall.j0),z=scene.view.point(g.wall.i1,g.wall.j1)
        scene.zoomTo(Math.max(1,scene.zoom*.6));scene.pan((a.x+z.x)/2,(a.y+z.y)/2-20)
      }
      notify('Wall defences · Green sides stop most raids, red sides are open · press O to continue')
      break
    }
    case 'wall-abandon':
      if(g.wall&&g.wall.phase<5)dialog('Abandon the wall?',`<p>Work on the Great City Wall will stop and the route will be cleared. You lose all delivered goods and progress.</p>
        <div class="actions">${button('wall-abandon-yes','Abandon the wall')}${button('wall','Keep building',true)}</div>`)
      break
    case 'wall-abandon-yes':
      if(g.wall&&g.wall.phase<5){delete g.wall;record(g,'Work on the city wall was abandoned.');undoStack=[];refresh(true);modal.close()}
      break
    case 'council':councilDialog();break
    case 'commission':
      if(commissionVessel(g,sim,selected)){undoStack=[];refresh();chime([392,523]);notify('The shipwrights have laid a new keel.')}
      else notify('The shipyard cannot start a vessel now.')
      break
    case 'connect-road':connectRoad(selected);break
    case 'autoroad':{
      autoRoad=!autoRoad
      try{localStorage.setItem('polis.autoroad',autoRoad?'on':'off')}catch{}
      const b=$('[data-action="autoroad"]')
      if(b){b.classList.toggle('on',autoRoad);b.setAttribute('aria-pressed',String(autoRoad));b.textContent=(autoRoad?'☑':'☐')+' Auto road'}
      if(pointer)aim(pointer)
      break
    }
    case 'stables':modal.close();chooseTool('stables');break
    case 'visit-gym':visitBuilding(g.buildings.find(site=>site.type==='gymnasium'));break
    case 'last-games':showGames([g]);break
    case 'send-athletes':
      if(sendAthletes(g,sim,selectedAthletes(modal))){
        undoStack=[];refresh();chime([392,523,659])
      }
      showGames();break
    case 'metals':cancel();dialog('Metals & mining',metalPanel(g,sim),true);modal.classList.add('wonder-dialog');break
    case 'wonders':showWonders();break
    case 'view-site':visitBuilding(b);break
    case 'pause-site':
    case 'priority':{
      if(!b||b.dedicated)break
      const key=action==='priority'?'priority':'paused'
      b[key]=!b[key];refresh();showWonders();break
    }
    case 'dedicate-site':
      if(dedicate(g,sim,tradingPartners(data))){
        record(g,wonders[b.type].name+' dedicated to '+wonders[b.type].patron+'. The Age of Heroes is complete!')
        undoStack=[];refresh(true);chime([262,330,392,523,659,784],.6)
      }
      showWonders();break
    case 'cancel-site':
      if(b&&!b.dedicated)dialog('Abandon this site?',`<p>The ${wonders[b.type].name} will be removed. You lose the site fee, all delivered goods and construction progress. You can then choose a new project.</p>
        <div class="actions">${button('abandon-site','Abandon site')}${button('wonders','Keep project',true)}</div>`)
      break
    case 'abandon-site':
      if(b&&!b.dedicated){
        g.buildings.splice(g.buildings.indexOf(b),1)
        undoStack=[];cancel();refresh(true);showWonders()
      }
      break
    case 'cancel':cancel();break
    case 'find':findSite();break
    case 'deselect':select(null);break
    case 'close':modal.close();break
    case 'collapse':collapsed=!collapsed;hud();break
    case 'sound':sound=!sound;try{localStorage.setItem('polis.sound',sound?'on':'off')}catch{};soundUI();if(!sound)hush();chime([440,587]);if(modal.open)showDialog('settings');break
    case 'ambience':cityAmbience=!cityAmbience;try{localStorage.setItem('polis.ambience',cityAmbience?'on':'off')}catch{};showDialog('settings');break
    case 'graphics':fastGraphics=!fastGraphics;try{localStorage.setItem('polis.graphics',fastGraphics?'fast':'detailed')}catch{};scene.setFast(fastGraphics);scene.draw({tool,preview,selected,hover,choices,survey:wallSurvey});showDialog('settings');break
    case 'in':scene.zoomTo(scene.zoom*1.2);break
    case 'out':scene.zoomTo(scene.zoom/1.2);break
    case 'home':scene.home();break
    case 'rotate-left':
    case 'rotate-right':{
      if(drag)break
      scene.rotate(action==='rotate-left'?-1:1)
      $('.compass').style.transform='rotate('+scene.view.turn*90+'deg)'
      if(choices.length)projectChoices()
      if(selected)inspect()
      if(pointer)aim(pointer)
      break
    }
    case 'etna':
    case 'guest':
    case 'specialty':
    case 'specialty-build':
    case 'local-host':{
      modal.close();cancel()
      if(scene.plan){act('plan');scene.updatePeople(g,sim)}
      $('#toast').hidden=true
      if(action==='etna'){scene.seeEtna();break}
      if(action==='guest'){act('meet',scene.walking.find(p=>p.visitor)?.k);break}
      if(action==='local-host'){chooseTool(hosts[g.region][0]);break}
      if(action==='specialty-build'){chooseTool(sim.local.type);break}
      const site=g.buildings.find(b=>b.type===sim.local.type)
      if(site){
        const {i,j}=center(site),p=scene.view.point(i,j)
        select(site);scene.zoomTo(Math.max(2,scene.zoom));centreSelection(p.x,p.y-16)
      }else chooseTool(sim.local.type)
      break
    }
    case 'plan':{
      scene.plan=!scene.plan
      const button=$('[data-action="plan"]')
      button.classList.toggle('on',scene.plan)
      button.setAttribute('aria-pressed',String(scene.plan))
      button.dataset.tip=scene.plan?'Show buildings · B':'Hide buildings for road planning · B'
      hover=null
      if(pointer)aim(pointer)
      notify(scene.plan?'Road planning · Dark tiles are occupied · R to draw roads':'Buildings visible')
      break
    }
    case 'overlay':{
      // Squares and walls join the cycle once the city has one.
      const shown=Object.keys(overlays).filter(k=>k==='walls'?g.wall:k==='square'?sim.n('square'):true)
      const order=[null,...shown],next=order[(order.indexOf(scene.overlay)+1)%order.length]
      scene.overlay=next
      $('[data-action="overlay"]').classList.toggle('on',!!next)
      if(next){
        const homes=[...sim.homes.values()],o=overlays[next]
        if(o.walls)notify('Wall defences · Each side shows the share of raids it stops · press O to continue')
        else notify(o.label+' coverage · '+homes.filter(h=>h[o.flag]).length+' of '+homes.length+' homes served · press O to continue')
      }else notify('Coverage overlay off')
      break
    }
    case 'ui':{
      const hide=!$('#hud').classList.contains('ui-hidden')
      if(hide){resetChoice();select(null);$('#tooltip').hidden=true}
      $('#hud').classList.toggle('ui-hidden',hide)
      notify(hide?'Interface hidden · press U to show':'Interface visible',hide?2000:1200)
      break
    }
    case 'grid':scene.grid=!scene.grid;notify(scene.grid?'Grid on':scene.plan?'Grid off after road planning':'Grid off');break
    case 'undo':modal.close();undo();break
    case 'save':saveDialog();break
    case 'load':loadTab=null;loadDialog();break
    case 'menu':titleScreen();break
    case 'continue':delete data.quick;enterGame();save();chime([392,523,659]);break
    case 'campaign':
      dialog('Found Syracuse',foundSyracuse(chosenPatron))
      break
    case 'start-campaign':
      data=switchWorld(data,newWorld('campaign',undefined,undefined,chosenPatron))
      load(0)
      break
    case 'snapshot':{
      const label=$('#slotname').value.trim()||g.name
      data.saves.unshift(snapshot(data,label))
      if(!save()){
        data.saves.shift()
        $('#status').textContent=keepSaving?'No space available. This copy could not be saved.':
          'Saving is off this session to protect an old save that could not be read.'
      }else{loadTab=null;loadDialog('Game saved')}
      break
    }
    case 'routes':cancel();held.clear();openTrade(data,modal,refresh,chime);break
    case 'defence':defenceDialog();break
    case 'raid-report':showRaidReport();break
    case 'hazard':disasterDialog();break
    case 'quake':earthquakeDialog();break
    case 'rebuild':
      if(g.lastQuake&&repair(g,quakeRuins(g))){
        undoStack=[];cancel();refresh(true);chime()
        earthquakeDialog()
      }
      break
    case 'watch':
      if(!g.militia.attacking)break
      $('#toast').hidden=true
      dialog('Battle of '+esc(g.name),battlefieldPanel(g,speedControls(true)))
      modal.classList.add('battle-dialog')
      if(!speed)speed=1
      updateSpeed()
      paintBattle(modal,g,art,false)
      break
    case 'barracks':case 'largeBarracks':modal.close();chooseTool(action);break
    case 'temples':templesDialog();break
    case 'offer-helios':
    case 'reassure':
      if(resolveEclipse(data,action==='offer-helios')){
        undoStack=[]
        modal.close()
        refresh()
      }
      break
    case 'festival':festivalDialog();break
    case 'visit-festival':{
      modal.close();cancel()
      if(scene.plan)act('plan')
      $('#toast').hidden=true
      const plaza=scene.view.point(0,0)
      scene.zoomTo(Math.min(scene.w/215,scene.h/205)/scene.base)
      scene.pan(plaza.x,plaza.y-16)
      break
    }
    case 'next-guest':{
      const guests=scene.walking.filter(p=>p.festival)
      const next=guests.findIndex(p=>p.k===selected?.k)+1
      if(guests.length)act('meet',guests[next%guests.length].k)
      break
    }
    case 'tribute':{
      const price=g.militia.price
      if(tribute(g)){
        refresh();raidDialog('Truce agreed',peacePanel(g,price));chime([440,659])
      }
      break
    }
    case 'fix':
    case 'repairall':{
      const allRuins=action==='repairall'
      if(repair(g,allRuins?g.buildings.filter(b=>b.burned):[selected])){
        undoStack=[];refresh(true);chime()
        if(allRuins)defenceDialog('All buildings restored.')
      }else if(allRuins)defenceDialog('Insufficient supplies. Repair individual ruins on the map.')
      else notify('Insufficient supplies for repairs.')
      break
    }
    case 'port-call':{
      if(!scene.visit)break
      const {site,centre}=scene.visit
      visitBuilding(site)
      // Leave room for the ship on the seaward side of the pier.
      const p=scene.view.project({x:centre.x-52,y:centre.y+25})
      centreSelection(p.x,p.y-18)
      break
    }
    case 'visit':{
      const b=selected.site,{i,j}=center(b),p=scene.view.point(i,j)
      select(b);centreSelection(p.x,p.y-16);break
    }
    case 'speak':
      if(selected?.origin){speak(selected,false,sound);inspect()}
      break
    case 'meet':
    case 'locate':{
      const citizen=scene.walking.find(o=>o.k===(action==='meet'?walkerKey:selected?.k))
      if(citizen){select(citizen);scene.zoomTo(Math.max(3,scene.zoom));centreSelection(citizen.x,citizen.y-10)}
      break
    }
    case 'destroy':construct(plan(g,sim,'remove',selected));break
    case 'randomname':{
      // Draw a historic settlement of the chosen region, never repeating the current name.
      const input=$('#newname'),pool=regions[chosenRegion].names.filter(n=>n!==input.value)
      input.value=pool[Math.floor(Math.random()*pool.length)]
      break
    }
    case 'settle':
    case 'found':{
      const name=$('#newname').value.trim()||regions[chosenRegion].city
      if(action==='found'){
        data=switchWorld(data,newWorld('freeplay',chosenRegion,name,chosenPatron))
        load(0)
      }else if(settle(data,chosenRegion,name,chosenPatron))load(data.games.length-1)
      else showDialog('colonies')
      break
    }
    default:
      if(action.startsWith('confirm-delete-'))deleteSave(action.slice(15))
      else if(action.startsWith('delete-'))loadDialog('Load game',action.slice(7))
      else if(action.startsWith('saves-tab-')){loadTab=action.slice(10);loadDialog()}
      else if(action.startsWith('restore-')){
        data=restoreSave(data,+action.slice(8))
        load(data.current)
      }else if(action.startsWith('resume-')){
        const world=data.archives.splice(+action.slice(7),1)[0]
        data=switchWorld(data,world)
        load(data.current)
      }else if(action.startsWith('load-'))load(+action.slice(5))
      else showDialog(action)
  }
}
document.addEventListener('click',e=>{
  if(!scene)return
  const el=e.target.closest('button')
  if(!el){
    if(e.target===modal&&!modal.classList.contains('eclipse-dialog')){
      const r=modal.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
    }
    return
  }
  $('#tooltip').hidden=true
  const {id,action,resource,build,speed:rate,region,buy,sell}=el.dataset
  if(action)act(action,Number(el.dataset.walker))
  else if(el.dataset.outfit){modal.close();chooseTool(el.dataset.outfit)}
  else if(el.dataset.recruit){if(recruit(g,el.dataset.recruit)){refresh();defenceDialog();chime()}}
  else if(id==='temples'){cancel();templesDialog()}
  else if(el.dataset.dedicate){modal.close();chooseTool(el.dataset.dedicate)}
  else if(el.dataset.festival){
    if(festival(g,sim,el.dataset.festival)){
      undoStack=[];cancel();refresh();festivalDialog();chime([349,440,523,698,880],.46);fx('cheer')
    }
  }
  else if(id==='defence'){cancel();defenceDialog()}
  else if(id)menu===id||tool===id?resetChoice():chooseTool(id)
  else if(build)chooseTool(build)
  else if(resource)showDialog('stock')
  else if(rate!==undefined){speed=+rate;updateSpeed()}
  else if(el.dataset.patron){
    chosenPatron=el.dataset.patron
    for(const node of all('[data-patron]')){
      node.classList.toggle('active',node===el)
      node.setAttribute('aria-pressed',String(node===el))
    }
    $('#patron-blessing').innerHTML=patronBlessing(chosenPatron)
  }
  else if(region){
    const input=$('#newname')
    const old=regions[chosenRegion]
    if(!input.value.trim()||input.value===old.city||old.names.includes(input.value))input.value=regions[region].city
    chosenRegion=region
    for(const node of all('.region')){
      node.classList.toggle('active',node.dataset.region===region)
      node.setAttribute('aria-pressed',String(node.dataset.region===region))
    }
  }else if(buy||sell){
    if(exchange(g,sim,buy||sell,!!buy)){
      chime([659,784]);fx('coins');refresh();showDialog('stock')
    }
  }
})
modal.addEventListener('cancel',e=>{
  if(modal.classList.contains('eclipse-dialog'))e.preventDefault()
})
modal.addEventListener('close',()=>{
  dirty=true
  if(win){win=false;showDialog('goals')}
})
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
let then=0,lastDraw=0
function frame(now){
  const dt=clamp((now-then)/1000,0,.15);then=now
  // Keep reports in order when two events fall in the same season.
  if(!inMenu&&(!modal.open||watching())&&!document.hidden&&!drag){
    const result=g.militia.outcome
    if(result?.reportAt!=null){
      if(result.turn<g.turn||g.progress>=result.reportAt)showRaidReport()
    }else if(!modal.open&&pendingGames){
      if(pendingGames.some(city=>city.lastGames.wins))chime([392,494,587,784,988],.4)
      showGames(pendingGames)
      pendingGames=null
    }else if(!modal.open&&g.lastQuake?.pending){
      earthquakeDialog()
    }else if(!modal.open&&g.lastDisaster?.pending){
      disasterDialog()
    }else if(!modal.open&&eclipseDue(data)){
      dialog('The Sun Vanishes',eclipsePanel(g))
      modal.classList.add('event-dialog','festival-dialog','eclipse-dialog')
      modal.querySelector('.close').remove()
      modal.querySelector('.actions button').focus({preventScroll:true})
    }
  }
  if(!inMenu&&(!modal.open||watching())&&!document.hidden){
    const {dx,dy}=panDirection()
    if(dx||dy){scene.pan(scene.x+dx*dt*490/scene.scale,scene.y+dy*dt*490/scene.scale);dirty=true;if(pointer)aim(pointer)}
    if(speed){
      scene.anim+=dt*Math.sqrt(speed)
      g.progress+=dt*speed
      if(sim.constructionSites.length){
        if(advanceConstruction(sim,dt*speed)){
          const finished=sim.constructionSites.filter(b=>!b.buildLeft)
          refresh(true)
          if(finished.length){
            notify(finished.map(b=>nameOf(b)+' completed.').join(' '))
            for(const b of finished)scene.openings.set(b,scene.anim)
            if(finished.every(b=>b.type==='largeBarracks'))chime([392,523,659])
            else fx('build')
          }
        }
        if(selected?.buildLeft>0){
          const meter=$('#construction-progress')
          if(meter){
            meter.value=meter.max-selected.buildLeft
            $('#construction-time').textContent=Math.ceil(selected.buildLeft)+'s remaining at normal speed'
          }
        }
      }
      if(advanceVolleys(g))save()
      if(g.progress>=seasonLength){
        g.progress-=seasonLength
        const before=project(g)?.phase
        const notices=seasonReport(data,sim,0)
        if(sim.n('theatre')&&Math.min(sim.luxuries.length,2)>Object.keys(g.luxuries).length){
          notices.push('Luxury supplies ran out. Open Trade routes (T) to resupply your villas.')
        }
        announce(notices)
        const damage=g.militia.loss===g.turn||g.lastQuake?.turn===g.turn
        const {outcome}=g.militia
        if(outcome?.losses&&outcome.turn===g.turn){
          // Let spectators see the retreat before opening the report.
          outcome.reportAt=watching()?retreatDuration:seasonLength*.2
        }
        if(damage||g.lastDisaster?.turn===g.turn)undoStack=[]
        if(damage)cancel()
        refresh(damage||before!==project(g)?.phase)
        if(g.militia.attacking){cancel();defenceDialog();fx('horn')}
        const entrants=(data.mode==='campaign'?data.games:[g]).filter(city=>city.lastGames?.turn===g.turn)
        if(entrants.length)pendingGames=entrants
      }
    }
    if(dirty||speed&&now-lastDraw>33){
      if(watching()){const frame=paintBattle(modal,g,art,!speed);if(sound)battleSounds(frame,!speed)}
      else{
        if(nextVisitDue(g))scene.visit=scheduleVisit(data,sim)
        const before=scene.ship
        scene.draw({tool,preview,selected,hover,choices,survey:wallSurvey})
        if(selected?.type==='harbour'&&before?.stage!==scene.ship?.stage)inspect()
        festivalConversation()
      }
      if(selected?.k!==undefined){
        const walker=scene.walking.find(o=>o.k===selected.k)
        if(!walker)select(null)
        else if(walker.back!==selected.back){
          selected=walker
          $('#activity').textContent=walker.back?walker.returning:walker.activity
        }
      }
      dirty=false;lastDraw=now
    }
  }
  if(now-listened>120){listen((now-listened)/1000);listened=now}
  requestAnimationFrame(frame)
}
async function boot(){
  await loadArt()
  scene=new Scene(map,mini)
  scene.setFast(fastGraphics)
  makeHud();mapEvents();refresh(true)
  titleScreen();$('#loading').hidden=true
  if(new URLSearchParams(location.search).has('fps'))frameMeter()
  requestAnimationFrame(frame)
}
// Add ?fps to the address to show how many frames are drawn each second and
// how long each takes. polisBench draws frames back to back for the tests.
function frameMeter(){
  const box=document.createElement('div')
  box.id='fps'
  box.style.cssText='position:fixed;left:8px;top:50%;z-index:99;padding:3px 7px;font:12px monospace;color:#fff;background:#000a;pointer-events:none;white-space:pre'
  document.body.append(box)
  const summary=times=>{
    const sorted=times.toSorted((a,b)=>a-b),n=sorted.length
    const ms=v=>Math.round(v*10)/10
    return {frames:n,mean:ms(sorted.reduce((a,b)=>a+b,0)/Math.max(1,n)),median:ms(sorted[n>>1]??0),p95:ms(sorted[Math.floor(n*.95)]??0)}
  }
  let count=0,since=performance.now()
  setInterval(()=>{
    const now=performance.now(),drawn=(scene.drawCount||0)-count
    count=scene.drawCount||0
    const fps=Math.round(drawn*1000/(now-since)),{mean,p95}=summary(scene.drawTimes||[])
    since=now
    box.textContent=`${fps} fps · draw ${mean} ms · slowest ${p95} ms`
  },500)
  window.polisBench=(frames=60)=>{
    const times=[],c=map.getContext('2d')
    for(let k=0;k<frames;k++){
      const start=performance.now()
      scene.anim+=1/30
      scene.draw({tool,preview,selected,hover,choices,survey:wallSurvey})
      c.getImageData(0,0,1,1) // wait for the canvas to finish painting
      times.push(performance.now()-start)
    }
    return summary(times)
  }
}
boot().catch(err=>{$('#loading').textContent='The city could not load. Please reopen the game.';console.error(err)})

function titleScreen(){
  inMenu=true
  modal.close()
  cancel()
  $('#hud').hidden=true
  $('#title').style.backgroundImage='url('+ART.title+')'
  $('#title').hidden=false
  $('#emblem').innerHTML=$('.crest').outerHTML.replaceAll('gold','titleGold').replaceAll('laurel','titleLaurel')
  $('#resume').textContent=(data.quick?'Quick start · ':'Continue · ')+g.name
  for(const action of ['load','save'])$('#title [data-action="'+action+'"]').hidden=!!data.quick
}
function enterGame(){
  inMenu=false
  $('#title').hidden=true
  $('#hud').hidden=false
  modal.close()
  scene.resize();hud();dirty=true
  // The toast sits in the HUD, so show a load warning once play begins.
  if(notice){notify(notice,9000);notice=null}
}
function saveDialog(){dialog('Save game',saveForm(data,g))}
// The chosen mode tab stays open while deleting, and resets when the menu reopens.
let loadTab
function loadDialog(title='Load game',confirm=''){
  loadTab=savesTab(data,loadTab)
  dialog(title,savedGames(data,{confirm,tab:loadTab}))
}
function deleteSave(key){
  const kind=deleteEntry(data,key)
  if(kind==='city'){scene.visit=scheduleVisit(data,sim);dirty=true}
  save()
  loadDialog('Load game')
  notify(kind==='save'?'Named save deleted.':'Autosave deleted.')
}
function disasterDialog(){
  const {title,body}=disasterPanel(g,sim,costMarkup)
  if(g.lastDisaster?.pending){delete g.lastDisaster.pending;save();fx('rumble')}
  $('#toast').hidden=true
  dialog(title,body)
  modal.classList.add('event-dialog','disaster-dialog')
}
function earthquakeDialog(){
  if(!g.lastQuake)return
  if(g.lastQuake.pending){delete g.lastQuake.pending;save();fx('rumble')}
  $('#toast').hidden=true
  dialog('Earthquake',earthquakePanel(g,costMarkup))
  modal.classList.add('event-dialog','disaster-dialog')
}
function raidDialog(title,body){
  $('#toast').hidden=true
  dialog(title,body)
  modal.classList.add('event-dialog','raid-dialog')
}
function showRaidReport(){
  const result=g.militia.outcome
  if(!result?.losses)return defenceDialog()
  if(result.reportAt!=null){
    delete result.reportAt
    save()
  }
  raidDialog(result.kind==='victory'?'Raid repelled':'City plundered',raidOutcome(g,costMarkup))
}
function defenceDialog(note=''){
  const d=defence(g,sim)
  const title=g.militia.attacking?'Raid in progress':!d.peace&&d.remaining<=3?'Raid approaching':'City defence'
  raidDialog(title,defencePanel(g,sim,costMarkup,note))
}

function wallDialog(){
  cancel()
  dialog('Great City Wall',g.wall?wallPanel(g,sim):wallPlans(g,sim),true)
  modal.classList.add('wonder-dialog','wall-dialog')
}
function councilDialog(){
  dialog('Council house',councilPanel(g,sim))
  modal.classList.add('council-dialog')
}
// Preview the route before any supplies are committed.
function surveyUI(){
  const el=$('#chosen')
  el.innerHTML=surveyBar(wallSurvey,true)
  el.classList.add('survey');el.hidden=false
  const blocked=wallSurvey.blocked.length
  notify(blocked?blocked+' tiles are blocked by buildings. Narrow or widen the route, or clear them before the last stage.':'The route is clear. Gold tiles become gatehouses where roads cross.',3600)
  dirty=true
}
function startSurvey(){
  modal.close();resetChoice();select(null)
  if(g.wall)return wallDialog()
  wallSurvey=survey(g,sim.occ,size,bestMargin(g,sim.occ,size))
  const a=scene.view.point(wallSurvey.i0,wallSurvey.j0),z=scene.view.point(wallSurvey.i1,wallSurvey.j1)
  const span=Math.max(...[a,z,scene.view.point(wallSurvey.i0,wallSurvey.j1),scene.view.point(wallSurvey.i1,wallSurvey.j0)].map(p=>Math.abs(p.x-(a.x+z.x)/2)))*2+120
  scene.zoomTo(Math.min(scene.zoom,scene.w/span/scene.base))
  scene.pan((a.x+z.x)/2,(a.y+z.y)/2)
  surveyUI()
}
// Lay the cheapest road from a disconnected building to the network.
function connectRoad(b){
  if(!b?.type||!buildings[b.type])return
  const route=connection(g,sim,{i:b.i,j:b.j,n:size(b)})
  if(!route)return notify('No road route can reach this building. Draw one by hand.')
  if(!route.length)return notify('This building already has road access.')
  const cost=route.length*roadPrice
  if(g.stock.coins<cost)return notify('A road of '+route.length+' tiles costs '+cost+' drachmas. You need '+(cost-g.stock.coins)+' more.')
  undoStack.push({buildings:g.buildings.slice(),stage:g.stage,diff:{coins:cost}})
  g.stock.coins-=cost
  g.buildings.push(...route.map(({i,j})=>({type:'road',i,j})))
  refresh(true);fx('road');notify('Built '+route.length+' road tiles for '+cost+' drachmas.')
}
function templesDialog(){
  dialog('Temples & festivals',templesPanel(g,sim,costMarkup))
  modal.classList.add('temples-dialog')
}
function festivalDialog(){
  if(!sim.festival)return
  $('#toast').hidden=true
  dialog('Festival of '+gods[sim.festival.id].name,festivalPanel(g,sim))
  modal.classList.add('event-dialog','festival-dialog')
}

// Let one voice at a time carry across the square. The speech button
// follows that citizen and opens the same conversation as a map click.
const speech=$('#festival-call')
function festivalConversation(){
  if(!sim.festival||tool||menu||selected||scene.plan){speech.hidden=true;return}
  const plaza=scene.view.point(0,0)
  const guests=scene.walking.filter(p=>p.festival&&p.y>plaza.y&&Math.abs(p.x-plaza.x)<scene.w/(3*scene.scale))
  if(!guests.length){speech.hidden=true;return}
  const guest=guests[Math.floor(scene.anim/4)%guests.length]
  const {x,y}=scene.screen(guest.x,guest.y-20)
  speech.hidden=x<75||x>scene.w-75||y<125||y>scene.h-90
  if(speech.hidden)return
  if(speech.dataset.walker!==String(guest.k)||speech.textContent!==guest.call){
    speech.dataset.walker=guest.k
    speech.textContent=guest.call
  }
  speech.style.left=clamp(x,110,scene.w-110)+'px'
  speech.style.top=y+'px'
}
