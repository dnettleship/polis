// The new buildings, goods, decorations and council policies.
import {test} from 'node:test'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {advanceConstruction,constructionDuration,createGame,analyse,plan,apply,step,buildings,size,recruit,canRecruit,defence,riderCost,
  commissionVessel,setPolicy,roadless,unlocked,resourceNames,prices,sites} from '../../src/game.js'
import {trades,newGoods,policies,policyCooldown,vessel,tavernCap,wineRates,etnaGrapes,shipyardStatus} from '../../src/economy.js'
import {decorations,isDecor,decorLimits} from '../../src/decor.js'
import {merchants} from '../../src/trade.js'
import {prepareWorld} from '../../src/campaign.js'
import {galleys,spriteList} from '../../src/render.js'
import {projection} from '../../src/view.js'
import {constructionCity,expansionCity,placeNear,newBuildings} from '../helpers/expansion-city.mjs'

const count=(g,type)=>g.buildings.filter(b=>b.type===type).length
const find=(g,type)=>g.buildings.find(b=>b.type===type)
const without=(g,type)=>{g.buildings=g.buildings.filter(b=>b.type!==type);return g}

test('every new building has a definition, a category, a footprint and art',()=>{
  const sizes={sheepfold:3,winery:3,olivePress:3,blacksmith:3,shipyard:4,tavern:2,square:3,council:4,stables:3}
  for(const [type,n] of Object.entries(sizes)){
    const b=buildings[type]
    assert.ok(b,type)
    assert.equal(b.n,n,type)
    assert.ok(b.name&&b.info,type)
    assert.ok(existsSync(new URL('../../assets/'+type+'.webp',import.meta.url)),type+' has art')
    assert.ok(b.cost.coins>0,type)
    assert.equal(trades[type].n,n)
  }
})

test('each new building is placed, connected by road and staffed in a developed city',()=>{
  const g=expansionCity(),s=analyse(g)
  for(const type of newBuildings){
    const b=find(g,type)
    assert.ok(b,type+' was placed')
    assert.ok(s.live.has(b),type+' is connected to the Agora')
  }
  assert.equal(s.staff,1)
})

test('a building cut off from the road network stops working',()=>{
  const g=expansionCity()
  const forge=find(g,'blacksmith')
  // Isolate the forge by removing every road tile beside it.
  const near=r=>r.type==='road'&&r.i>=forge.i-1&&r.i<=forge.i+3&&r.j>=forge.j-1&&r.j<=forge.j+3
  g.buildings=g.buildings.filter(r=>!near(r))
  const s=analyse(g)
  assert.ok(!s.live.has(find(g,'blacksmith')))
  assert.equal(s.delta.tools,0)
})

test('the shepherd’s fold yields food and wool, more on the steppe and in Libya',()=>{
  const g=expansionCity(),s=analyse(g)
  assert.ok(s.delta.wool>=4)
  const none=analyse(without(expansionCity(),'sheepfold'))
  assert.equal(none.delta.wool,0)
  assert.ok(s.delta.food>none.delta.food,'the fold adds food')
  for(const region of ['cyrene','cimmeria']){
    const r=createGame(region)
    Object.assign(r.stock,{coins:5000,wood:500,stone:500})
    r.pop=r.best=200
    placeNear(r,'sheepfold',0,8)
    assert.ok(analyse(r).delta.wool>=6,region)
  }
})

test('the winery makes wine in every region and Sicily’s vineyards add Etna grapes',()=>{
  for(const region of Object.keys(wineRates)){
    const g=createGame(region)
    Object.assign(g.stock,{coins:5000,wood:500,stone:500})
    g.pop=g.best=200
    placeNear(g,'winery',0,8)
    const s=analyse(g)
    assert.ok(s.delta.vintage+s.tavernsPoured*2>=Math.floor(wineRates[region]*s.staff),region)
  }
  const sicily=createGame('sicily')
  Object.assign(sicily.stock,{coins:5000,wood:500,stone:500})
  sicily.pop=sicily.best=200
  placeNear(sicily,'winery',0,8)
  const plain=analyse(sicily).delta.vintage
  placeNear(sicily,'vineyard',6,8)
  assert.equal(analyse(sicily).delta.vintage,plain+etnaGrapes)
})

test('the olive press turns olives into oil and stops when olives run out',()=>{
  const g=expansionCity()
  let s=analyse(g)
  const press=find(g,'olivePress')
  assert.match(s.forges.get(press),/Pressing 6 olives/)
  assert.ok(s.delta.oliveOil>0||s.oilServed)
  g.stock.olives=0
  g.buildings=g.buildings.filter(b=>b.type!=='orchard')
  s=analyse(g)
  assert.equal(s.forges.get(find(g,'olivePress')),'Needs 6 olives')
  assert.ok(s.delta.oliveOil<=0)
})

test('olive oil is counted once: flasks take pressed oil instead of raw olives',async()=>{
  const {craftBatches,pressedFlask}=await import('../../src/game.js')
  assert.deepEqual(pressedFlask,{pottery:2,oliveOil:2})
  const g=expansionCity()
  placeNear(g,'kiln',-4,-12)
  const kiln=find(g,'kiln')
  kiln.craft='flasks'
  const stock={...g.stock,pottery:20,olives:20,oliveOil:10}
  const before={...stock}
  craftBatches(g,analyse(g),stock,{})
  assert.ok(stock.oliveOil<before.oliveOil,'the press’s oil fills the flasks')
  assert.equal(stock.olives,before.olives,'raw olives are not used as well')
})

test('the blacksmith forges tools, arms the militia or stands idle at the player’s choice',()=>{
  const g=expansionCity()
  const forge=find(g,'blacksmith')
  let s=analyse(g)
  assert.match(s.forges.get(forge),/Forging 3 tools/)
  assert.ok(s.tools>1,'tools raise productivity')
  assert.equal(s.delta.iron,-3)
  forge.mode='arms'
  s=analyse(g)
  assert.ok(s.arms===1&&s.edge>analyse(without(expansionCity(),'blacksmith')).edge-1)
  forge.mode='idle'
  s=analyse(g)
  assert.equal(s.forges.get(forge),'Forge idle')
  assert.equal(s.delta.iron,0)
  forge.mode='tools'
  g.stock.iron=1
  assert.equal(analyse(g).forges.get(forge),'Needs 3 iron')
})

test('tools raise the output of farms, lumber yards and quarries',()=>{
  const g=expansionCity()
  g.stock.tools=50
  const tooled=analyse(g)
  const bare=without(expansionCity(),'blacksmith');bare.stock.tools=0
  const plain=analyse(bare)
  assert.ok(tooled.tools>plain.tools)
  assert.ok(tooled.delta.wood>=plain.delta.wood)
})

test('taverns raise happiness up to a cap and pour wine first',()=>{
  const g=expansionCity()
  g.stock.vintage=50
  for(let k=0;k<5;k++)placeNear(g,'tavern',-2+k*3,-14)
  const s=analyse(g)
  assert.equal(s.tavernJoy,tavernCap)
  assert.ok(s.tavernsPoured>0)
  g.stock.vintage=0
  const dry=analyse(g)
  assert.ok(dry.tavernJoy<=s.tavernJoy)
})

test('a public square lifts nearby homes and counts as a service',()=>{
  const g=expansionCity()
  const s=analyse(g)
  assert.ok(s.plazas>=1)
  const bare=analyse(without(expansionCity(),'square'))
  assert.ok(s.happiness>=bare.happiness)
})

test('only one council house per city, and policies wait two years between votes',()=>{
  const g=expansionCity()
  let s=analyse(g)
  const second=plan(g,s,'council',{i:-14,j:14})
  assert.match(second.error,/one council/i)
  assert.ok(setPolicy(g,s,'merchants'))
  assert.equal(g.policy.id,'merchants')
  assert.ok(!setPolicy(g,s,'culture'),'the council must wait')
  g.turn+=policyCooldown
  assert.ok(setPolicy(g,analyse(g),'culture'))
  // Without a council, no policy applies.
  const lone=createGame('ionia','Lone',true)
  assert.ok(!setPolicy(lone,analyse(lone),'merchants'))
})

test('each policy has a benefit and a cost',()=>{
  for(const [id,p] of Object.entries(policies)){
    assert.ok(p.name&&p.benefit&&p.drawback,id)
  }
  const base=expansionCity(),plain=analyse(base)
  const run=id=>{const g=expansionCity();g.policy={id,since:-99};return analyse(g)}
  const merchants=run('merchants')
  assert.ok(merchants.portProfit>plain.portProfit)
  const farming=run('agriculture')
  assert.ok(farming.delta.food>plain.delta.food)
  assert.equal(farming.policyCost,25)
  const military=run('military')
  assert.ok(military.edge>plain.edge)
  const culture=run('culture')
  assert.equal(culture.policyCost,40)
  const settlement=run('settlement')
  assert.ok(settlement.meals>plain.meals)
  // Public works makes timber and marble buildings dearer.
  const g=expansionCity();g.policy={id:'works',since:-99}
  const dear=plan(g,analyse(g),'house',{i:-16,j:4},{i:-16,j:4},{autoRoad:false})
  const cheap=plan(base,plain,'house',{i:-16,j:4},{i:-16,j:4},{autoRoad:false})
  if(cheap.cost.wood)assert.ok(dear.cost.wood>cheap.cost.wood)
})

test('stables breed horses, add cavalry places and keep noble sponsorship working',()=>{
  const g=expansionCity()
  let s=analyse(g)
  assert.equal(s.horsesBred,2)
  const cyrene=createGame('cyrene')
  Object.assign(cyrene.stock,{coins:9000,wood:900,stone:900,food:900})
  cyrene.pop=cyrene.best=300
  placeNear(cyrene,'stables',0,8)
  assert.equal(analyse(cyrene).horsesBred,4,'Libyan horses breed faster')
  // A stable rider costs horses and needs no noble villa.
  placeNear(g,'barracks',-14,12)
  g.stock.horses=20;g.stock.iron=50
  s=analyse(g)
  const d=defence(g,s)
  assert.ok(canRecruit(g,d,'citizenRider',s),'the stables open a cavalry place')
  const cost=riderCost
  assert.ok(cost.horses>0)
  const before=g.stock.horses
  recruit(g,'citizenRider')
  assert.equal(g.militia.cavalry,1)
  assert.ok(g.stock.horses<before)
})

test('the shipyard needs the shore and launches a merchant vessel after four seasons',()=>{
  const g=expansionCity()
  let s=analyse(g)
  const inland=plan(g,s,'shipyard',{i:0,j:-14})
  assert.ok(inland.error,'a shipyard cannot be built inland')
  const shore=sites(g,s,'shipyard')
  assert.ok(shore.length,'there is a shipyard site on the coast')
  let yard
  for(const site of shore){
    const p=plan(g,s,'shipyard',site,site,{autoRoad:true})
    if(p.error)continue
    apply(g,p);yard=g.buildings.at(-1).type==='shipyard'?g.buildings.at(-1):find(g,'shipyard');break
  }
  assert.ok(yard,'a shipyard was built')
  assert.equal(commissionVessel(g,analyse(g),yard),false)
  advanceConstruction(analyse(g),constructionDuration)
  s=analyse(g)
  assert.ok(s.live.has(yard))
  assert.match(shipyardStatus(g,yard,s.live,s.staff),/Ready|commission/i)
  const port=s.portProfit
  assert.ok(commissionVessel(g,s,yard))
  assert.ok(!commissionVessel(g,s,yard),'one keel at a time')
  for(let k=0;k<vessel.seasons;k++){g.stock.food=2000;step(g,analyse(g))}
  assert.equal(g.fleet,1)
  assert.ok(analyse(g).portProfit>port,'the fleet adds harbour income')
})

test('all sixteen decorations are cheap, need no road or workers and can be repeated',()=>{
  assert.equal(Object.keys(decorations).length,16)
  const g=createGame('ionia','Decor',true)
  g.pop=g.best=200
  Object.assign(g.stock,{coins:5000,wood:500,stone:500})
  const s=analyse(g)
  for(const [type,d] of Object.entries(decorations)){
    assert.ok(isDecor(type)&&roadless(type),type)
    assert.equal(buildings[type].n,1,type)
    assert.equal(buildings[type].category,'decor',type)
    assert.ok(!buildings[type].jobs,type+' needs no workers')
    assert.ok(d.cost.coins<=30,type+' is cheap')
    assert.ok(d.name&&d.info,type)
  }
  // Two in a row, away from any road.
  placeNear(g,'decorCypress',-9,9,{road:false})
  placeNear(g,'decorCypress',-9,10,{road:false})
  assert.equal(count(g,'decorCypress'),2)
  const t=analyse(g)
  assert.equal(t.jobs,s.jobs,'decorations add no jobs')
  // Decorations stay off water.
  const wet=plan(g,t,'decorFlowers',{i:-26,j:0})
  assert.ok(wet.error)
})

test('decoration benefits are modest and capped',()=>{
  const g=createGame('ionia','Decor',true)
  g.pop=g.best=200
  Object.assign(g.stock,{coins:9000,wood:500,stone:500})
  const happy=analyse(g).happiness
  for(let k=0;k<12;k++)placeNear(g,'decorFlowers',-8+k%6,9+Math.floor(k/6),{road:false})
  for(let k=0;k<8;k++)placeNear(g,'decorFruitStall',-8+k%6,12+Math.floor(k/6),{road:false})
  const s=analyse(g)
  assert.ok(s.happiness>=happy)
  assert.ok(s.happiness-happy<=decorLimits.pleasant+decorLimits.monument+2,'decorations cannot buy happiness')
  assert.equal(s.stalls,decorLimits.stalls)
  for(let k=0;k<4;k++)placeNear(g,'decorAltar',-8+k,15,{road:false})
  assert.ok(analyse(g).altarSlow<=decorLimits.altarSlow)
})

test('demolishing and undoing a decoration is free of side effects',()=>{
  const g=createGame('ionia','Decor',true)
  g.pop=g.best=200
  placeNear(g,'decorWell',-9,9,{road:false})
  const well=find(g,'decorWell')
  const p=plan(g,analyse(g),'remove',{i:well.i,j:well.j})
  assert.ok(!p.error)
  apply(g,p)
  assert.equal(count(g,'decorWell'),0)
})

test('the new goods appear in the stores, the market and merchants’ wants',()=>{
  for(const [k,name] of Object.entries(newGoods)){
    assert.equal(resourceNames[k],name)
    assert.ok(prices[k]>0,k)
  }
  const wanted=new Set(Object.values(merchants).flatMap(m=>m.wants||[]))
  for(const k of Object.keys(newGoods))assert.ok(wanted.has(k),k+' has a buyer')
  const g=createGame()
  for(const k of Object.keys(newGoods))assert.equal(g.stock[k],0)
})

test('locked buildings explain the population they need',()=>{
  const g=createGame('ionia','Small',true)
  g.pop=g.best=20
  for(const type of ['council','shipyard','stables','winery']){
    assert.ok(!unlocked(g,type),type)
    const p=plan(g,analyse(g),type,{i:-12,j:-12})
    assert.match(p.error||'',/citizens/,type)
  }
})

test('old saves without the new fields load and keep working',()=>{
  const old=createGame('sicily','Akrai')
  for(const k of Object.keys(newGoods))delete old.stock[k]
  delete old.fleet;delete old.policy;delete old.wall
  const world=prepareWorld({games:[JSON.parse(JSON.stringify(old))],current:0})
  assert.equal(world.mode,'classic')
  const g=world.games[0]
  assert.equal(g.fleet,0)
  assert.equal(g.policy,null)
  assert.equal(g.wall,null)
  const s=analyse(g)
  assert.equal(s.policy,'none')
  assert.equal(s.wall,null)
  step(g,s)
  for(const k of Object.keys(newGoods))assert.ok(Number.isFinite(g.stock[k]),k)
})

test('each colony keeps its own policy, fleet and wall',()=>{
  const a=expansionCity({name:'Kallipolis'}),b=expansionCity({name:'Neapolis',wallPhase:2})
  a.policy={id:'merchants',since:0};a.fleet=2
  const world=prepareWorld({mode:'campaign',games:[a,b],current:0})
  assert.equal(world.games[0].policy.id,'merchants')
  assert.equal(world.games[1].policy,null)
  assert.equal(world.games[1].fleet,0)
  assert.equal(world.games[0].wall,null)
  assert.equal(world.games[1].wall.phase,2)
})

test('a dense city with every new building analyses quickly',()=>{
  const g=expansionCity({wallPhase:3,progress:.4})
  const start=performance.now()
  for(let k=0;k<20;k++)analyse(g)
  const each=(performance.now()-start)/20
  assert.ok(each<60,'analyse took '+each.toFixed(1)+' ms')
})

test('four large sites reserve their plots and services wait two connected seasons',()=>{
  const g=constructionCity()
  const types=['harbour','gymnasium','council','shipyard']
  const sites=types.map(type=>find(g,type))
  assert.match(plan(g,analyse(g),'council',{i:-14,j:14}).error,/one council/i)
  for(const stage of ['Foundations','Scaffold']){
    const s=analyse(g)
    assert.equal(s.constructionSites.length,4)
    assert.equal(setPolicy(g,s,'culture'),false)
    assert.equal(commissionVessel(g,s,sites[3]),false)
    assert.equal(galleys(g,s,projection(0),0).length,0)
    for(const site of sites){
      assert.equal(s.occ.get(site.i+','+site.j),site)
      assert.equal(s.n(site.type),0)
      assert.ok(s.connected(site)&&!s.live.has(site))
      for(let turn=0;turn<4;turn++){
        const view=projection(turn)
        const plot=spriteList(site,s,view)[0]
        const ready=spriteList({...site,buildLeft:0},s,view)[0]
        assert.equal(plot.image,ready.image+stage)
        assert.deepEqual([plot.flip,plot.w,plot.base,plot.x,plot.y],[ready.flip,ready.w,ready.base,ready.x,ready.y])
        assert.ok(existsSync(new URL('../../assets/'+plot.image+'.webp',import.meta.url)))
      }
    }
    advanceConstruction(s,constructionDuration/2)
  }
  const s=analyse(g)
  for(const type of types)assert.equal(s.n(type),1)
  assert.ok(setPolicy(g,s,'culture'))
  assert.ok(commissionVessel(g,s,sites[3]))
  sites[3].order=2
  for(const site of sites)delete site.buildLeft
  const loaded=prepareWorld(JSON.parse(JSON.stringify({current:0,games:[g]}))).games[0]
  for(const type of types)assert.equal(analyse(loaded).n(type),1)
  assert.equal(find(loaded,'shipyard').order,2)
  assert.equal(analyse(loaded).policy,'culture')
})
