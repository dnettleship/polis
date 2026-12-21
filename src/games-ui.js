import {buildings,date,entryCost,nextGames,olympicTeam,prize} from './game.js'
import {button,esc,img,eventBanner} from './icons.js'

const seasons=n=>n+' season'+(n===1?'':'s')
const cityHeading=g=>`<div class="row olympic-city"><h3>${esc(g.name)}</h3><span>${img('wreath')}${g.prestige} prestige</span></div>`

export function gamesLink(g,s){
  const left=nextGames(g)-g.turn
  const celebrating=s.olympicBonus&&!g.delegation
  const text=g.delegation?'At Olympia':celebrating?'Olympic win':'Olympic Games'
  const status=celebrating?'+'+s.olympicBonus+' happiness':seasons(left)
  return `<button class="project-link games-link" data-action="${celebrating?'last-games':'olympics'}" data-tip="Next Games · ${date({turn:nextGames(g)})}">${img(celebrating?'wreath':'runner')}<span>${text}</span><small>${status}</small></button>`
}

function awards(wins){
  return `<div class="awards">
    <span>${img('wreath')}<b>+${prize.prestige*wins} prestige</b><small>Permanent</small></span>
    <span>${img('happiness')}<b>+${prize.happiness*wins} happiness</b><small>For one year</small></span>
    <span>${img('hall')}<b>+${prize.favour*wins} favour</b><small>With each god</small></span>
  </div>`
}
function competitors(team,choose=false){
  return `<div class="competitors">${team.map(a=>{
    const result=a.won===undefined?a.chance+'% chance of victory':a.won?'Won the wreath':'Unplaced'
    const content=`${img(a.image)}<span><b>${a.name}</b>${a.event}<small class="${a.won?'good':''}">${result}</small></span>`
    return choose?`<label>${content}<input type="checkbox" name="athlete" value="${a.image}" checked></label>`:
      `<div>${content}${a.won?img('wreath'):''}</div>`
  }).join('')}</div>`
}

export function gamesPanel(g,s,costMarkup){
  const turn=nextGames(g),gym=g.buildings.find(b=>b.type==='gymnasium')
  const sent=g.delegation,ready=s.n('gymnasium')&&!sent
  const advice=sent?'Training at Olympia. Your team will compete automatically when the Games begin.':
    ready?'Send one team every four years. Choose one or both athletes. Eight seasons at Olympia give them the best chance to win.':
    !gym?'Build a gymnasium and connect it to the Agora to enter the Games.':
    gym.buildLeft>0&&s.connected(gym)?'Your gymnasium is under construction. You can send a team when it opens.':
    gym.burned?'Repair your gymnasium to send a team.':'Connect your gymnasium to the Agora by road to send a team.'
  return `${eventBanner('olympia',date({turn})+' · '+seasons(turn-g.turn)+' to go')}
    ${cityHeading(g)}
    <p>${advice}</p>
    ${sent||ready?competitors(sent?.team||olympicTeam(g),ready):`<div class="games-site">${img('gymnasium')}<div><h4>Gymnasium</h4>${gym?'':costMarkup(buildings.gymnasium.cost)}</div>
        ${gym?button('visit-gym','Find in city',true):button('plot-gymnasium','Build gymnasium',true)}</div>`}
    <div class="games-caption">Rewards per victory</div>${awards(1)}
    ${ready?'<div class="entry-bill" aria-live="polite"></div>':''}
    <div class="actions">
      ${g.lastGames?button('last-games','Last results'):''}
      ${ready?button('send-athletes','Send athletes',true):button('close','Return to city',true)}
    </div>`
}

export function selectedAthletes(modal){
  return [...modal.querySelectorAll('[name=athlete]:checked')].map(el=>el.value)
}

export function updateEntry(modal,g,costMarkup){
  const send=modal.querySelector('[data-action=send-athletes]')
  if(!send)return
  const count=selectedAthletes(modal).length,cost=entryCost(count)
  const short=Object.keys(cost).some(k=>g.stock[k]<cost[k])
  send.disabled=!count||short
  send.textContent=count===1?'Send athlete':'Send athletes'
  modal.querySelector('.entry-bill').innerHTML=count?
    `<span class="${short?'bad':''}">${short?'Insufficient supplies':'Travel & training'}</span> ${costMarkup(cost)}`:'Select an athlete to enter.'
}

export function gamesResults(cities){
  return `${eventBanner('olympia','Olympia · '+date(cities[0].lastGames))}
    ${cities.map(g=>{
      const {team,wins}=g.lastGames
      const victory=wins===2?'Two wreaths for the city!':'Olympic victory!'
      return `<section class="games-result">${cityHeading(g)}${competitors(team)}
        ${wins?`<div class="games-caption">${victory}</div>${awards(wins)}`:
          '<p>The wreaths went to other cities. Send your next team early to give them more time to train.</p>'}
      </section>`
    }).join('')}
    <div class="actions">${button('olympics','Next Games')}${button('close','Return to city',true)}</div>`
}
