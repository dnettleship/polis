import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {analyse,createGame,plan,apply,step,repair,levels,buildings,seasonLength} from '../../src/game.js'
import {regions,key,tile} from '../../src/world.js'
import {residents,walk,thoughts} from '../../src/people.js'
import {phase,ignite} from '../../src/battle.js'

test('professionals stay near connected sites and walk on consecutive live road tiles',()=>{
  const g=createGame('ionia',undefined,true)
  apply(g,plan(g,analyse(g),'fishery',{i:-2,j:12}))
  const s=analyse(g),locals=residents(s)
  assert.equal(new Set(locals.map(p=>p.k)).size,locals.length)
  assert.deepEqual(locals.filter(p=>p.site.type==='harbour').map(p=>p.job),['Dockworker'])
  assert.deepEqual(locals.filter(p=>p.site.type==='fishery').map(p=>p.job),['Fisherman'])
  for(const p of locals){
    assert.ok(s.live.has(p.site))
    assert.ok(existsSync('assets/'+p.image+'.webp'))
    assert.ok(p.path.length<=5)
    if(p.guard)continue
    let last
    for(const pt of p.path){
      const {i,j}=tile(pt.x,pt.y)
      assert.ok(s.live.has(s.roads.get(key(i,j))))
      if(last)assert.ok(Math.abs(last.i-i)+Math.abs(last.j-j)<=1)
      last={i,j}
    }
  }
  assert.deepEqual(walk(residents(analyse(structuredClone(g))),g.pop,5),walk(locals,g.pop,5))
})
test('each place has a matching citizen portrait and a different return activity',()=>{
  for(const type of Object.keys(buildings).filter(t=>!['road','remove','house','wall'].includes(t)&&!t.startsWith('decor'))){
    const g=createGame(),s=analyse(g)
    // Exercise each job at a common, accessible entrance with no placement constraints.
    const b={type,i:4,j:3}
    s.live.add(b)
    const p=residents(s).find(p=>p.site===b)
    assert.ok(p,type)
    assert.equal(p.place,buildings[type].name)
    assert.ok(existsSync('assets/'+p.image+'.webp'),type)
    const outward=thoughts(g,s,p),inward=thoughts(g,s,{...p,back:true})
    assert.ok(outward.opinion&&outward.activity&&inward.activity)
    assert.notEqual(outward.activity,inward.activity)
  }
})
test('residents look different at every housing level',()=>{
  const s=analyse(createGame()),b=[...s.homes.keys()][0],pictures=new Set()
  for(const [level,label] of levels.entries()){
    s.homes.get(b).level=level
    const p=residents(s).find(p=>p.site===b)
    assert.equal(p.place,label)
    pictures.add(p.image)
    if(!level)assert.equal(p.image,'labourer')
    if(level===4)assert.equal(p.image,'aristocrat')
  }
  assert.equal(pictures.size,5)
})
test('potter appears only at a working workshop, and a market doubles earnings',()=>{
  const g=createGame()
  const add=(type,i,j)=>{
    const p=plan(g,analyse(g),type,{i,j})
    assert.ok(!p.error,p.error)
    apply(g,p)
  }
  const income=()=>analyse(g).delta.coins
  const potter=()=>residents(analyse(g)).find(p=>p.job==='Potter')
  const base=income()
  assert.equal(potter(),undefined)
  add('kiln',5,3)
  assert.equal(potter(),undefined)
  add('road',4,3)
  assert.equal(income()-base,8)
  assert.match(thoughts(g,analyse(g),potter()).opinion,/opened a market/)
  add('market',-6,1)
  assert.equal(income()-base,16+12)
  const b=potter().site
  b.burned=2
  assert.equal(potter(),undefined)
  assert.ok(repair(g,[b]))
  assert.equal(potter().site,b)
  add('remove',4,3)
  assert.equal(potter(),undefined)
})
test('loss animations and exact treasury theft persist on reload in every region',()=>{
  for(const region in regions){
    const g=createGame(region)
    for(let n=0;n<10;n++)step(g)
    g.progress=seasonLength*.65
    assert.equal(phase(g).kind,'attack')
    assert.deepEqual(phase(structuredClone(g)),phase(g))
    const reserve=g.stock.coins+analyse(g).storedDelta.coins
    g.progress=0;step(g)
    const victim=g.buildings.find(b=>b.burned)
    assert.ok(victim)
    assert.equal(g.buildings[0].type,'hall')
    assert.ok(!g.buildings[0].burned)
    assert.ok(g.militia.outcome.gold>0)
    assert.equal(reserve-g.stock.coins,g.militia.outcome.gold)
    assert.equal(phase(g).kind,'loss')
    assert.equal(ignite(victim,g),0)
    g.progress=seasonLength*.5
    assert.equal(ignite(victim,g),1)
    assert.equal(ignite(g.buildings[0],g),0)
    g.progress=0;step(g)
    assert.equal(phase(g),null)
    assert.equal(ignite(victim,g),0)
  }
})
