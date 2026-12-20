// Theatre performances. Once a year each connected theatre puts on a play.
// Citizens walk in from the streets and fill the seats, the actors perform
// with music, laughter and applause, then the audience walks home. The
// schedule follows the game calendar, so it pauses with the game and needs
// nothing in the save.
import {seasonLength,playAudience,playsStaged,center} from './game.js'
import {clamp} from './world.js'

export const showPeriod=4*seasonLength
// Times in seconds of game time from the start of each year's show.
export const showTimes={gather:0,play:10,leave:34,clear:42}
// Moments in the play when the audience laughs, from the start of the play.
const jokes=[5,11,16.5,21]
export const minimumAudience=playAudience
const clock=g=>g.turn*seasonLength+g.progress

export function theatres(s){
  return [...s?.live||[]].filter(b=>b.type==='theatre')
}
// The audience is a share of the citizens, split between the theatres.
export function audience(g,s){
  const count=theatres(s).length
  return count?Math.min(60,Math.floor(g.pop/(3*count))):0
}

export function performance(g,s){
  const sites=theatres(s),seats=audience(g,s)
  if(!playsStaged(g.pop,sites.length))return null
  const t=clock(g)%showPeriod,{play,leave,clear}=showTimes
  if(t>=clear)return null
  const phase=t<play?'gathering':t<leave?'playing':'leaving'
  const start=phase==='gathering'?0:phase==='playing'?play:leave
  const length=phase==='gathering'?play:phase==='playing'?leave-play:clear-leave
  const time=t-start,u=time/length
  const laughing=phase==='playing'&&jokes.some(at=>time>=at&&time<at+1.8)
  // Applause starts as the play ends and carries on as people stand.
  const applause=phase==='playing'&&time>=leave-play-2||phase==='leaving'&&time<3
  const fill=phase==='gathering'?clamp(u*1.15,0,1):phase==='playing'?1:clamp(1-u*1.3,0,1)
  return {phase,time,u,fill,laughing,applause,seats,sites}
}

// What a performance adds to the city sounds. Each theatre is as loud as it
// is close to the middle of the view.
export function theatreMix(show,view,{speed=1}={}){
  const mix={murmur:0,stage:0,laughter:0,applause:0}
  if(!show)return mix
  let near=0,side=0
  for(const b of show.sites){
    const {i,j}=center(b),p=view.point(i,j),dx=p.x-view.x
    const w=clamp(1-Math.hypot(dx,p.y-view.y)/view.radius,0,1)
    near+=w;side+=w*clamp(dx/view.radius,-1,1)
  }
  if(!near)return mix
  const level=(1-Math.exp(-near*1.6))*clamp(show.seats/40,.5,1),pan=clamp(side/near,-1,1)*.7
  const working=speed>0?1:0
  mix.murmur=level*(show.phase==='playing'?.35:show.fill*.8+.2)
  mix.stage=show.phase==='playing'&&!show.applause?level*working:0
  mix.laughter=show.laughing?level*working:0
  mix.applause=show.applause?level*working:0
  for(const k of Object.keys(mix))mix[k+'Pan']=pan
  return mix
}

// Rows of seats on each painting of the theatre, in the painting's pixels.
// The lowest and highest rows are ellipses [centre x, centre y, half-width,
// half-height]; the rows between are spaced evenly. The seats run along the
// arc in degrees (0 is to the right, 90 is towards the viewer). The actors
// stand in the orchestra. The rear painting shows only the outer wall.
export const seating={
  theatre:{inner:[203,178,90,28],outer:[188,150,138,80],from:165,to:372,stage:[[148,196],[182,182],[228,180]]},
  'side-theatre':{inner:[220,178,75,28],outer:[205,150,115,52],from:185,to:340,stage:[[175,186],[212,186],[248,180]]}
}
