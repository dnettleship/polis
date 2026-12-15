// The wrist leads each stroke. Project the two parts of the wing separately
// so the near wing foreshortens as the far wing opens out, and vice versa.
function wing(c,side,bank,lift,flex){
  const wrist=3+38*Math.sin(bank-side*(.11+.48*lift))
  const span=49*Math.sin(bank-side*(.67*flex-.06))
  const tip=wrist+span,sweep=-23+10*(flex-lift)
  c.save();c.scale(1,side)
  const silver=c.createLinearGradient(0,0,-span*.23,tip)
  silver.addColorStop(0,'#8999ae')
  silver.addColorStop(.43,'#e6e7df')
  silver.addColorStop(.65,'#afbccc')
  silver.addColorStop(.76,'#515969')
  silver.addColorStop(1,'#24232b')
  c.beginPath();c.moveTo(-15,2)
  c.quadraticCurveTo(-15,wrist*.64,-6,wrist)
  c.quadraticCurveTo(-5,wrist+span*.36,sweep,tip)
  c.bezierCurveTo(sweep+13,tip-span*.09,18,wrist+span*.31,16,wrist)
  c.quadraticCurveTo(15,wrist*.39,10,2)
  c.stroke();c.fillStyle=silver;c.fill()
  // Sunlit shoulder, pale trailing feathers and a white spot on the outer tip.
  c.clip()
  c.beginPath();c.moveTo(6,0)
  c.quadraticCurveTo(19,wrist,1,wrist+span*.64)
  c.lineTo(19,wrist+span*.4);c.lineTo(18,0)
  c.fillStyle='#fff7dfac';c.fill()
  c.beginPath();c.moveTo(-13,0)
  c.quadraticCurveTo(-3,wrist*.45,-3,wrist)
  c.lineTo(-4,wrist+span*.33);c.lineTo(-6,wrist+span*.18)
  c.lineTo(-10,wrist+span*.55);c.lineTo(-17,wrist+span*.48);c.lineTo(-17,0)
  c.fillStyle='#fffdf1';c.fill()
  c.beginPath();c.ellipse(sweep+7,tip-span*.16,1.6,3,.75,0,Math.PI*2);c.fill()
  c.restore()
}

function body(c){
  const white=c.createLinearGradient(0,-8,0,9)
  white.addColorStop(0,'#fff8e5')
  white.addColorStop(.41,'#fffef9')
  white.addColorStop(1,'#8491a3')
  c.beginPath();c.moveTo(-15,-3);c.lineTo(-36,-10)
  c.quadraticCurveTo(-43,0,-36,10);c.lineTo(-15,3)
  c.fillStyle=white;c.stroke();c.fill()
  c.beginPath();c.moveTo(-29,0)
  c.bezierCurveTo(-16,-8,3,-12,17,-6)
  c.bezierCurveTo(24,-12,32,-7,30,1)
  c.bezierCurveTo(27,9,18,4,12,8)
  c.quadraticCurveTo(-4,13,-29,0)
  c.fill()
  c.beginPath();c.moveTo(-25,0);c.quadraticCurveTo(5,-10,11,0)
  c.quadraticCurveTo(8,7,-25,0);c.fillStyle='#8999aebd';c.fill()
  c.beginPath();c.moveTo(28,-3);c.quadraticCurveTo(43,-3,40,3);c.lineTo(28,1)
  c.fillStyle='#efab37';c.stroke();c.fill()
  c.beginPath();c.arc(25,-2,1.55,0,Math.PI*2);c.fillStyle='#302b2a';c.fill()
}

const flock=[[20,0,1],[-2,-15,.9],[-5,16,.97],[-23,-26,.82],[-40,21,.88]]
export function gulls(c,t,scene){
  const {project}=scene.view
  const x=(t*24+294)%1920-200,y=380+Math.sin(t*.14)*76
  const centre=project({x,y})
  if(Math.abs(centre.x-scene.x)>scene.w/(2*scene.scale)+65||Math.abs(centre.y-scene.y)>scene.h/(2*scene.scale)+45)return
  const next=project({x:x+24,y:y+76*.14*Math.cos(t*.14)})
  const heading=Math.atan2(next.y-centre.y,next.x-centre.x)
  for(const [i,[dx,dy,size]] of flock.entries()){
    const phase=i*2.4,drift=t*(.47+.05*i)+phase
    const beat=t*(10+i*.31)+phase
    const effort=Math.max(0,Math.sin(t*1.15+phase))
    const lift=effort*Math.sin(beat),flex=effort*Math.sin(beat-.72)
    const bank=.92+.18*Math.sin(drift)
    c.save()
    const at=project({x:x+dx+6*Math.sin(drift*.76),y:y+dy+5*Math.cos(drift)})
    c.translate(at.x,at.y+.45*lift)
    c.rotate(heading-.12*Math.sin(drift))
    c.scale(size*.1,size*.1)
    c.strokeStyle='#38291f89';c.lineWidth=1.7;c.lineJoin='round'
    wing(c,-1,bank,lift,flex)
    body(c)
    wing(c,1,bank,lift,flex)
    c.restore()
  }
}
