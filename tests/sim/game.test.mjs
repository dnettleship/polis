import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advanceConstruction,constructionDuration,createGame,analyse,plan,apply,step,complete,exchange,mission,size,sites,recruit,defence,tribute,repair,festival,unlockedTier} from '../../src/game.js'
import {regions,portSites,tile,point} from '../../src/world.js'
import {toggleRoute,tradingPartners,merchants} from '../../src/trade.js'
import {newWorld,advanceSeason,nextColony,settle,expansion} from '../../src/campaign.js'
import {project,remainingCosts,dedicate} from '../../src/wonders.js'
import {approach,freePlots} from '../helpers/road-access.mjs'
import {specialties} from '../../src/regional.js'

test('starting settlement has no overlap, every building works and population can grow',()=>{
  const g=createGame('ionia',undefined,true),s=analyse(g)
  assert.equal(s.live.size,g.buildings.length)
  assert.equal(s.occ.size,g.buildings.reduce((a,b)=>a+size(b)**2,0))
  assert.ok(s.capacity>g.pop)
  assert.ok(s.delta.food>0)
  for(const a of g.buildings){
    const p=point(a.i,a.j)
    assert.deepEqual(tile(p.x,p.y),{i:a.i,j:a.j})
  }
})
test('invalid construction is free and temple cannot be deleted',()=>{
  const g=createGame(),s=analyse(g)
  for(const [type,i,j] of [['house',0,0],['house',0,24],['harbour',9,4],['remove',1,0],['road',3,0],['remove',17,0]]){
    const before=structuredClone(g)
    const proposal=plan(g,s,type,{i,j})
    assert.ok(proposal.error)
    apply(g,proposal)
    assert.deepEqual(g,before)
  }
  g.stock.wood=0
  assert.match(plan(g,s,'house',{i:8,j:4}).error,/timber/)
})
test('cutting and restoring a road interrupts and restores production',()=>{
  const g=createGame()
  const place=(type,i,j,to)=>apply(g,plan(g,analyse(g),type,{i,j},to))
  place('timber',10,4)
  assert.equal(analyse(g).delta.wood,3)
  place('road',3,3,{i:11,j:3})
  assert.equal(analyse(g).delta.wood,15)
  place('remove',8,3)
  assert.equal(analyse(g).delta.wood,3)
  place('road',8,3)
  assert.equal(analyse(g).delta.wood,15)
})
test('trade requires a live market, space and funds',()=>{
  assert.equal(exchange(createGame(),analyse(createGame()),'stone',true),false)
  const g=createGame('ionia',undefined,true),s=analyse(g)
  assert.ok(exchange(g,s,'food',true))
  assert.equal(g.stock.food,250)
  assert.equal(g.stock.coins,1230)
  g.stock.coins=0
  assert.equal(exchange(g,s,'food',true),false)
  g.stock.food=300
  assert.equal(exchange(g,s,'food',true),false)
  assert.ok(exchange(g,s,'food',false))
  assert.equal(g.stock.coins,10)
})
test('each hazard interrupts the associated income for exactly two seasons',()=>{
  for(const region in regions){
    const g=createGame(region)
    const place=(type,i,j,to)=>apply(g,plan(g,analyse(g),type,{i,j},to))
    g.pop=16 // Compare the same workforce in every region.
    // Ship fever empties the farms. A blockade closes the harbour.
    const resource=region==='ionia'||region==='iberia'?'coins':'food'
    if(region==='ionia'){place('road',-3,3,{i:-3,j:11});place('harbour',-3,12)}
    else if(region==='iberia'){place('road',3,3,{i:3,j:10});place('harbour',3,11)}
    else if(region==='cimmeria'){
      place('market',4,3)
      assert.equal(analyse(g).delta.coins,38)
    }
    else place('farm',4,3)
    advanceConstruction(analyse(g),constructionDuration)
    const normal=analyse(g).delta[resource]
    assert.equal(normal,{ionia:44,sicily:27,cyrene:18,cimmeria:0,propontis:18,liguria:18,iberia:34}[region],region)
    const start=regions[region].firstEvent??12
    for(let turn=start;turn<=start+2;turn++){
      g.turn=turn
      const s=analyse(g)
      assert.equal(s.danger,turn<start+2)
      assert.equal(s.delta[resource],turn<start+2?{ionia:14,sicily:0,cyrene:4,cimmeria:-8,propontis:9,liguria:9,iberia:14}[region]:normal,region)
    }
    g.turn=start
    g.stock.coins+=300;g.stock.wood+=50;g.stock.stone+=50
    const large=['physician','barracks'].includes(regions[region].guard)
    for(const [i,j] of (large?[[-6,-4],[4,-4]]:[[-2,-5],[0,-5],[-4,-5]]).slice(0,regions[region].needed||1))place(regions[region].guard,i,j)
    if(region==='cyrene'){
      place('road',3,-3,{i:3,j:-29})
      place('quarry',4,-30)
      assert.equal(analyse(g).delta.stone,18)
    }
    assert.equal(analyse(g).danger,false)
    assert.ok(analyse(g).delta[resource]>=normal)
  }
})
// Play all chapters with only the supplies and income of a new colony.
for(const region in regions)test('all six chapters reachable in '+region,t=>{
  // Play the campaign under the least favourable roll at every raid.
  t.mock.method(Math,'random',()=>0)
  // Found the city under Athena, as a new player would.
  const data=newWorld(region==='sicily'?'campaign':'freeplay',region,undefined,'athena')
  const g=data.games[0]
  // The chronicle only retains the last 20 entries, including shipments and fairs.
  const completed=[]
  function update(){
    // Homes need the sanctuary, so restore it after a raid, buying marble if
    // short. Then rebuild any other ruins the treasury can cover.
    for(const b of g.buildings)if(b.type==='athena'&&b.burned)
      while(!repair(g,[b])&&exchange(g,analyse(g),'stone',true));
    for(const b of g.buildings)if(b.burned)repair(g,[b])
    const s=analyse(g),reward=complete(g,s)
    if(reward){
      assert.equal(g.events[0].message,reward)
      completed.push(reward)
    }
    return s
  }
  function wait(){
    // Reopen the city's services after a quake, prioritising affordable
    // individual repairs while timber and marble replenish.
    for(const b of g.buildings)if(b.quake)repair(g,[b])
    const atRisk=()=>{
      const d=defence(g)
      return d.close||d.power<d.force
    }
    if(defence(g).remaining<=4){
      // Hoplites need iron. Without a mine, fall back on peltasts.
      for(let k=0;k<4&&atRisk();k++)(region==='ionia'||region==='sicily')&&recruit(g,'hoplite')||recruit(g,'peltast')
    }
    if(g.militia.attacking&&atRisk())tribute(g)
    if(g.stage>=5&&g.favour.athena<35)festival(g,analyse(g),'athena')
    advanceSeason(data);update()
    const target=nextColony(data)
    if(target?.ready){
      assert.ok(settle(data,target.region))
      assert.equal(data.games.at(-1).founded,g.turn)
    }
    assert.ok(g.turn<200,'Expansion stalled in '+region+' at '+JSON.stringify(mission(g,analyse(g))))
  }
  function add(type,i,j,x=i,y=j){
    const proposal=()=>plan(g,analyse(g),type,{i,j},{i:x,j:y})
    while(proposal().error?.startsWith('Need more'))wait()
    const p=proposal()
    assert.ok(!p.error,[type,i,j,p.error].join(' '))
    assert.ok(!p.detached,'Road missing for '+type+' at '+i+','+j)
    apply(g,p);update()
  }
  add('athena',-5,-4)
  assert.equal(size(g.buildings.at(-1)),2)
  add('barracks',-6,0)
  const hoplites=['ionia','sicily'].includes(region)?3:2
  for(let k=0;k<4;k++)assert.ok(recruit(g,k<hoplites?'hoplite':'peltast'))
  // A later region shares the shoreline of the painting it follows.
  const like=regions[region].like??region
  const first={ionia:[-3,12],sicily:[-3,8],cyrene:[3,11],cimmeria:[-5,9]}[like]
  const last=portSites(region).find(a=>a.i===(like==='ionia'||like==='cimmeria'?12:13))
  if(like==='cimmeria')add('road',-3,3,-5,3)
  add('road',first[0],3,first[0],first[1]-1)
  add('harbour',...first)
  add('road',3,-3,26,-3)
  add('farm',4,-7)
  add('granary',-2,-5)
  add('road',3,-3,3,-11)
  add('road',3,-11,20,-11)
  add('barracks',0,-10);add('garden',7,-10)
  add('timber',4,-10)
  const rock=sites(g,analyse(g),'quarry').filter(p=>p.i===4).at(-1)
  add('road',3,-11,3,rock.j+1);add('quarry',rock.i,rock.j)
  add('road',3,3,26,3)
  for(const i of [4,6,8,10])add('house',i,4)
  for(const i of [6,8,10,12,14])add('house',i,1)
  add('market',10,-2)
  add('farm',8,-7)
  add('fountain',16,1)
  add('fountain',0,-5)
  for(const i of [4,6,8,13,15,17,22,24])add('house',i,-2)
  add('orchard',10,-10);add('orchard',13,-10)
  add('granary',-5,-2);add('market',19,-2);add('theatre',4,-19)
  add('beacon',16,-10)
  add('warehouse',19,-15)
  toggleRoute(data,{from:'memphis',to:g.id,good:'linen'})
  toggleRoute(data,{from:'corinth',to:g.id,good:'cups'})
  add('road',last.i,3,last.i,last.j-1)
  add('harbour',last.i,last.j)
  add('physician',last.i-3,8)
  // A later colony leans on its own trade, as a player there would.
  if(regions[region].like){
    extend(specialties[region].type,freePlots(g,specialties[region].type))
    if(region==='propontis'){extend('fishery');extend('physician',freePlots(g,'physician'))}
    if(region==='iberia')extend('copperMine')
  }
  for(const i of [4,6,8,10,14,16])add('park',i,6)
  for(const i of [12,16,20,24])add('farm',i,-7)
  for(const i of [8,10,12,14,16])add('garden',i,-13)
  for(const i of [14,16,18,20,22])add('house',i,4)
  for(const i of [18,20,22])add('house',i,1)
  add('house',24,1)
  add('fountain',24,4)
  if(analyse(g).luxuries.length<2)wait()
  // At 150 citizens the shrine is rebuilt as a temple over its old site.
  while(unlockedTier(g)<1)wait()
  add('athena',-7,-6)
  assert.deepEqual([g.buildings.filter(b=>b.type==='athena').length,size(g.buildings.at(-1))],[1,4])
  assert.ok(analyse(g).capacity>=400)
  while(g.stage<5)wait()
  assert.equal(mission(g,analyse(g)).title,'The Age of Heroes')
  assert.equal(new Set(completed).size,5)
  function extend(type,options){
    const {site,path}=approach(g,type,options)
    for(const p of path)add('road',p.i,p.j)
    add(type,site.i,site.j)
    return g.buildings.at(-1)
  }
  const place=type=>extend(type,freePlots(g,type))
  const type={ionia:'colossus',sicily:'pharos',cyrene:'olympion',cimmeria:'library'}[like]
  extend('ironMine')
  const furnace=place('smelter')
  place('yard')
  place('farm');place('farm')
  place('barracks');place('barracks')
  const b=extend(type)
  assert.equal(b,project(g))
  const needs=remainingCosts(b)
  if(needs.bronze){
    needs.copper=120;needs.tin=30
    place('smelter').mode='bronze'
    place('smelter').mode='bronze'
  }
  for(const good in needs){
    const from=Object.keys(merchants).find(id=>merchants[id].supplies?.[good])
    if(from)toggleRoute(data,{from,to:g.id,good})
  }
  for(let k=0;k<30&&analyse(g).capacity<510;k++){
    if(k%6===0){place('fountain');place('market')}
    place('house')
  }
  assert.ok(analyse(g).capacity>=500)
  while(!dedicate(g,analyse(g),tradingPartners(data))){
    wait()
    if(g.turn>180)assert.fail(JSON.stringify({region,stock:g.stock,pop:g.pop,phase:b.phase,delivered:b.delivered,partners:tradingPartners(data),happiness:analyse(g).happiness,crew:g.pop-analyse(g).jobs}))
  }
  assert.equal(g.stage,6)
  if(region==='sicily'){
    // Syracuse founds the colonies in order. It may outgrow the later milestones too.
    const order=['sicily',...expansion.map(t=>t.region)]
    assert.ok(data.games.length>=4)
    assert.deepEqual(data.games.map(c=>c.region),order.slice(0,data.games.length))
  }
  else assert.equal(data.games.length,1)
  assert.equal(analyse(g).wonder,type)
  assert.equal(mission(g,analyse(g)),undefined)
  assert.ok(analyse(g).live.has(furnace))
  assert.ok(!dedicate(g,analyse(g),tradingPartners(data)))
})


test('connected storage is shared, new deliveries stop at limits and existing goods are safe',()=>{
  const g=createGame('ionia',undefined,true)
  const place=(type,i,j)=>{
    const p=plan(g,analyse(g),type,{i,j})
    assert.ok(!p.error,p.error)
    apply(g,p)
  }
  g.stock.wood=199
  g.stock.stone=149
  step(g)
  assert.equal(g.stock.wood,200);assert.equal(g.stock.stone,150)
  assert.ok(!exchange(g,analyse(g),'wood',true))
  place('yard',10,4)
  let s=analyse(g)
  assert.deepEqual(s.capacityByResource,{wood:400,stone:350,food:300,pottery:200,olives:200,wool:160,vintage:160,oliveOil:160,tools:160,horses:160})
  assert.ok(exchange(g,s,'stone',true))
  assert.ok(tribute(g))
  for(let k=0;k<15;k++)step(g)
  assert.equal(g.stock.wood,400)
  assert.ok(g.stock.stone>150)
  place('remove',10,3);place('remove',11,3);place('remove',12,3);place('remove',9,4)
  s=analyse(g)
  assert.equal(s.n('yard'),0)
  assert.equal(s.capacityByResource.wood,200)
  const {stone,wood}=g.stock
  step(g)
  assert.equal(g.stock.wood,wood)
  assert.equal(g.stock.stone,stone)
  assert.ok(exchange(g,analyse(g),'stone',false))
  assert.ok(!exchange(g,analyse(g),'wood',true))
})
test('a lumber yard needs trees outside the cleared footprint, and recovers when trees return',()=>{
  const g=createGame()
  let s=analyse(g)
  let candidate
  for(let i=4;i<22;i++){
    const p=plan(g,s,'timber',{i,j:4})
    if(p.error?.includes('trees')){candidate={i,j:4};break}
  }
  assert.ok(candidate)
  const {i,j}=candidate
  assert.match(plan(g,s,'quarry',candidate).error,/hillside/)
  apply(g,plan(g,s,'road',{i:3,j:3},{i:i+4,j:3}))
  assert.match(plan(g,analyse(g),'timber',candidate).error,/trees/)
  const grove={i:i+3,j}
  apply(g,plan(g,analyse(g),'garden',grove))
  apply(g,plan(g,analyse(g),'timber',candidate))
  assert.equal(analyse(g).n('timber'),1)
  apply(g,plan(g,analyse(g),'remove',grove))
  assert.equal(analyse(g).idle.size,1)
  assert.equal(analyse(g).delta.wood,3)
  apply(g,plan(g,analyse(g),'orchard',grove))
  assert.equal(analyse(g).n('timber'),1)
})
test('every highlighted location is a valid spot on all four maps',()=>{
  for(const r in regions){
    const g=createGame(r),s=analyse(g)
    for(const type of ['quarry','timber','harbour','fishery']){
      const valid=sites(g,s,type)
      assert.ok(valid.length>=2)
      for(const p of valid)assert.equal(plan(g,s,type,p).error,undefined)
    }
  }
})


test('five home levels respond to services, stocked luxuries and a shared garden edge',()=>{
  const g=createGame()
  const target=g.buildings.find(b=>b.type==='house')
  function change(type,i,j){
    const p=plan(g,analyse(g),type,{i,j})
    assert.ok(!p.error,p.error)
    apply(g,p)
  }
  const level=()=>analyse(g).homes.get(target).level
  change('remove',4,0);assert.equal(level(),0)
  change('fountain',4,0);assert.equal(level(),0)
  g.stock.stone+=40
  change('athena',-4,-7);assert.equal(level(),1)
  change('market',-6,1);assert.equal(level(),2);exchange(g,analyse(g),'stone',true);exchange(g,analyse(g),'stone',true)
  change('theatre',3,-9);assert.equal(level(),2)
  assert.ok(exchange(g,analyse(g),'stone',true))
  change('warehouse',-7,-3);assert.equal(level(),2)
  g.luxuries.linen=4;assert.equal(level(),2)
  advanceConstruction(analyse(g),constructionDuration)
  assert.equal(level(),3)
  change('physician',4,3);assert.equal(level(),3)
  change('park',0,6);assert.equal(level(),3)
  change('park',-2,6);assert.equal(level(),3)
  // Two imports are not enough. One of the two kinds must be a craft.
  g.luxuries.glass=4;assert.equal(level(),3)
  g.luxuries.cups=4;assert.equal(level(),4)
  delete g.luxuries.glass;assert.equal(level(),4)
  change('remove',4,3);assert.equal(level(),3)
})
test('a failed defence burns buildings, preserves the Agora, and allows repairs',()=>{
  const g=createGame('ionia',undefined,true)
  for(let k=0;k<10;k++)step(g)
  assert.ok(g.militia.attacking)
  const before=g.stock.coins
  step(g)
  const ruins=g.buildings.filter(b=>b.burned)
  assert.ok(ruins.length>=5)
  assert.equal(g.buildings[0].burned,undefined)
  assert.ok(g.stock.coins<before)
  assert.ok(!g.militia.attacking)
  assert.ok(ruins.every(b=>!analyse(g).live.has(b)))
  assert.ok(repair(g,[ruins[0]]))
  assert.ok(!ruins[0].burned)
})
test('tribute ends an attack, gives four years of peace and increases in price',()=>{
  const g=createGame()
  for(let k=0;k<10;k++)step(g)
  assert.ok(tribute(g))
  assert.equal(g.militia.price,225)
  assert.ok(!tribute(g))
  for(let k=0;k<15;k++){step(g);assert.ok(!g.militia.attacking)}
  step(g)
  assert.ok(g.militia.attacking)
  assert.ok(tribute(g))
  assert.equal(g.militia.price,338)
  assert.ok(!g.buildings.some(b=>b.burned))
})
test('the fishing wharf, Poseidon, festivals and neglect influence production',()=>{
  const g=createGame()
  function add(type,i,j,x=i,y=j){
    const p=plan(g,analyse(g),type,{i,j},{i:x,j:y})
    assert.ok(!p.error,p.error)
    apply(g,p)
  }
  g.pop=16
  add('road',-3,3,-3,11);add('fishery',-3,12)
  assert.equal(analyse(g).delta.food,16)
  add('poseidon',4,3)
  assert.equal(analyse(g).delta.food,22)
  assert.ok(festival(g,analyse(g),'poseidon'))
  assert.equal(analyse(g).delta.food,34)
  for(let k=0;k<26;k++){
    if(g.militia.attacking)tribute(g)
    step(g)
  }
  assert.equal(analyse(g).catchSize,10)
  assert.ok(festival(g,analyse(g),'poseidon'))
  assert.equal(analyse(g).catchSize,34)
})
test('each temple has a distinct blessing and requires a road',()=>{
  for(const [id,metric,bonus] of [['athena','wood',4],['demeter','farmYield',5],['apollo','happiness',8],['poseidon','portProfit',10]]){
    const g=createGame()
    const read=()=>{let s=analyse(g);return s[metric]??s.delta[metric]}
    const base=read()
    apply(g,plan(g,analyse(g),id,{i:10,j:4}))
    assert.equal(read(),base)
    apply(g,plan(g,analyse(g),'road',{i:3,j:3},{i:10,j:3}))
    assert.equal(read(),base+bonus)
    assert.ok(festival(g,analyse(g),id))
    assert.equal(read(),Math.min(100,base+bonus*3+(id==='apollo'?10:0)))
  }
})


test('barracks gate recruitment, retain militia when destroyed and support six places each',()=>{
  const g=createGame('ionia',undefined,true)
  assert.equal(recruit(g,'hoplite'),false)
  apply(g,plan(g,analyse(g),'barracks',{i:10,j:4}))
  assert.equal(defence(g).limit,6)
  for(let i=0;i<6;i++)assert.ok(recruit(g,i%2?'hoplite':'peltast'))
  assert.ok(!recruit(g,'hoplite'))
  const power=defence(g).power
  apply(g,plan(g,analyse(g),'remove',{i:10,j:4}))
  assert.equal(defence(g).power,power)
  assert.equal(defence(g).limit,0)
  for(let k=0;k<11;k++)step(g)
  assert.match(g.militia.last,/repelled/)
  assert.ok(!g.buildings.some(b=>b.burned))
})
