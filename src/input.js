// Raw keyboard, mouse and touch input. This module turns device events into
// intents (press, drag, pinch, shortcut); main.js decides what they mean.

// Keys currently held down, for smooth panning in the frame loop.
export const held=new Set()
export function panDirection(){
  const on=(a,b)=>+(held.has(a)||held.has(b))
  return {dx:on('d','arrowright')-on('a','arrowleft'),dy:on('s','arrowdown')-on('w','arrowup')}
}

const speeds={'1':1,'2':2,'3':4}
const shortcuts={l:'ledger',t:'routes',m:'wonders',g:'grid',o:'overlay',h:'home','+':'in','=':'in','-':'out'}
// Toggles that must not flicker while a key auto-repeats.
const toggles={b:'plan',u:'ui',q:'rotate-left',e:'rotate-right'}

export function bindKeys(h){
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase()
    // Only time controls stay active inside the battlefield dialog.
    if(!h.active()&&!(h.watching()&&(k===' '||speeds[k])))return
    if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();h.undo();return}
    if(e.metaKey||e.ctrlKey||e.altKey)return
    held.add(k)
    if(k===' '){e.preventDefault();if(!e.repeat)h.togglePause()}
    else if(speeds[k])h.speed(speeds[k])
    else if(k==='escape')h.cancel()
    else if(k==='r')h.road()
    else if(shortcuts[k])h.act(shortcuts[k])
    else if(toggles[k]&&!e.repeat)h.act(toggles[k])
  })
  window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
  window.addEventListener('blur',()=>held.clear())
}

// One finger or the mouse presses, drags and releases. Two fingers pinch.
export function bindPointer(map,mini,h){
  const fingers=new Map()
  let pinch=null
  const distance=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  const pos=e=>({x:e.clientX,y:e.clientY})
  map.oncontextmenu=e=>{e.preventDefault();h.cancel()}
  map.onpointerdown=e=>{
    if(e.button===2)return
    map.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,pos(e))
    if(fingers.size>1){pinch={dist:distance(),zoom:h.pinchStart()};return}
    h.press(pos(e),e)
  }
  map.onpointermove=e=>{
    const p=pos(e)
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,p)
    if(pinch&&fingers.size>1)h.pinch(pinch.zoom*distance()/Math.max(1,pinch.dist),p)
    else h.move(p)
  }
  map.onpointerup=e=>{
    fingers.delete(e.pointerId)
    if(!fingers.size)pinch=null
    h.release(pos(e))
  }
  map.onpointercancel=()=>{pinch=null;fingers.clear();h.lost()}
  map.onpointerleave=()=>h.leave()
  map.onwheel=e=>{e.preventDefault();h.wheel(Math.exp(-e.deltaY*.0014),pos(e))}
  // The minimap reports where it was touched as a fraction of its size.
  const travel=e=>{
    const r=mini.getBoundingClientRect()
    h.minimap((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
  }
  mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);travel(e)}
  mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))travel(e)}
}
