import {regions} from './world.js'
import {date} from './game.js'
import {modes} from './campaign.js'
import {worldSummary} from './campaign-ui.js'
import {removeColony} from './trade.js'
import {button,esc,img} from './icons.js'

export function saveForm(data,g){
  return `<div class="row subrow"><div><h3>${esc(g.name)}</h3><small>${regions[g.region].name} · ${date(g)} · ${g.pop} citizens</small></div>${img('scroll')}</div>
    <p>${data.mode==='classic'?'A named save keeps a copy of this city.':'A named save includes the whole '+modes[data.mode].toLowerCase()+' game and its trade routes.'} Your current game continues to autosave.</p>
    <label><span>Save name</span><input id="slotname" maxlength="42" value="${esc(g.name)} · ${date(g)}"></label><p class="note" id="status">Saved games stay in this browser on this device.</p>
    <div class="actions">${button('load','Load game')}${button('snapshot','Save game',true)}</div>`
}

// Every saved game, autosave or named, tagged with its mode and, for single
// cities and freeplay, its region. Keys match deleteEntry and the load actions.
function entries(data){
  const list=[]
  const worldRegion=world=>world.mode==='campaign'?null:world.games[world.current]?.region
  data.saves.forEach(({label,game,world},i)=>list.push(world
    ?{key:'save-'+i,mode:world.mode,region:worldRegion(world),named:true,summary:worldSummary(world,label),open:button('restore-'+i,'Load',true)}
    :{key:'save-'+i,mode:'classic',region:game.region,named:true,summary:citySummary(game,label),open:button('restore-'+i,'Load',true)}))
  if(data.mode==='classic')data.games.forEach((city,i)=>list.push({key:'city-'+i,mode:'classic',region:city.region,
    current:i===data.current&&!data.quick,summary:citySummary(city),open:button('load-'+i,'Resume')}))
  else if(!data.quick)list.push({key:'current',mode:data.mode,region:worldRegion(data),current:true,summary:worldSummary(data)})
  data.archives.forEach((world,i)=>list.push({key:'world-'+i,mode:world.mode,region:world.mode==='classic'&&world.games.length>1?null:worldRegion(world),
    summary:worldSummary(world),open:button('resume-'+i,'Resume')}))
  // Autosaves first, then named saves, in the order they were made.
  return list.sort((a,b)=>!!a.named-!!b.named)
}
function citySummary(city,label){
  return `<div class="summary"><b>${esc(label||city.name)}</b><br><small>Classic · ${label?esc(city.name)+' · ':''}${regions[city.region].name} · ${date(city)} · ${city.pop} citizens</small></div>`
}
// The tab for a mode with saves: the one asked for, else the current game's, else the first.
export function savesTab(data,tab){
  const list=entries(data),has=m=>list.some(e=>e.mode===m)
  if(has(tab))return tab
  return has(data.mode)?data.mode:Object.keys(modes).find(has)||'freeplay'
}
const plural=n=>n+(n===1?' game':' games')

export function savedGames(data,{confirm='',tab}={}){
  const list=entries(data)
  tab=savesTab(data,tab)
  // Deleting takes two clicks: the row swaps its buttons for Keep / Delete forever.
  const controls=entry=>entry.current?'<span class="chip">Current</span>':confirm===entry.key
    ?`<span class="row-actions"><small>Delete permanently?</small>${button('saves-tab-'+tab,'Keep')}${button('confirm-delete-'+entry.key,'Delete',true)}</span>`
    :`<span class="row-actions">${button('delete-'+entry.key,'Delete')}${entry.open}</span>`
  const row=entry=>`<div class="row subrow">${entry.summary}${entry.named?'':'<span class="chip">Autosave</span>'}${controls(entry)}</div>`
  const shown=list.filter(e=>e.mode===tab)
  // Campaigns span several regions, so they stay in one list.
  const ungrouped=shown.filter(e=>tab==='campaign'||!e.region)
  const groups=tab==='campaign'?[]:Object.keys(regions).map(r=>({r,items:shown.filter(e=>e.region===r)})).filter(x=>x.items.length)
  const open=({items})=>groups.length===1||items.some(e=>e.current||e.key===confirm)
  const tabs=Object.keys(modes).filter(m=>m!=='classic'||list.some(e=>e.mode==='classic'))
  return `<div class="save-tabs" role="group" aria-label="Game mode">${tabs.map(m=>{
      const n=list.filter(e=>e.mode===m).length
      return `<button data-action="saves-tab-${m}" aria-pressed="${m===tab}">${modes[m]} <small>${n}</small></button>`}).join('')}</div>
    <div class="save-list">
    ${ungrouped.map(row).join('')}
    ${groups.map(({r,items})=>`<details class="save-region" data-region="${r}"${open({items})?' open':''}><summary>${regions[r].name} <small>${plural(items.length)}</small></summary>${items.map(row).join('')}</details>`).join('')}
    ${shown.length?'':`<p class="note">No ${modes[tab].toLowerCase()} games saved yet.</p>`}
    </div>
    <p class="note">${tab==='campaign'?'Each campaign keeps all its colonies together. ':'Select a region to see its games. '}Loading a named save opens a separate copy. Deleting a game removes its entire autosave.</p>`
}

// Keys come from the list above: save-N, world-N or city-N.
export function deleteEntry(data,key){
  const [kind,n]=key.split('-'),i=+n
  if(kind==='save')data.saves.splice(i,1)
  else if(kind==='world')data.archives.splice(i,1)
  else if(kind==='city'&&data.mode==='classic')removeColony(data,i)
  return kind
}
