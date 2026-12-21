import {analyse,initStock,initCrafts,prices,record,resourceNames,amount,crafts,lot,craftLimit,shares,reconcileCavalry} from './game.js'

import {materials,targetStock,capacity} from './metals.js'

// Offers last four seasons. Supplies are permanent ten-unit lots.
export const merchants={
  kition:{name:'Kition',region:'Cyprus',wants:['wood','pottery','tools'],offers:{},supplies:{copper:40,panes:65}},
  sardis:{name:'Sardis',region:'Lydia',wants:['food','olives','vintage'],offers:{},supplies:{gold:140,silver:80}},
  carthage:{supplies:{tin:85,ivory:100},name:'Carthage',region:'Carthaginian coast',wants:['wood','pottery','olives','vintage','oliveOil'],offers:{purple:80,glass:65}},
  memphis:{supplies:{limestone:35,papyrus:60},name:'Memphis',region:'Egypt',wants:['stone','olives','vintage','oliveOil'],offers:{linen:55,perfume:85}},
  tyre:{supplies:{cedarwood:55},name:'Tyre',region:'Phoenicia',wants:['food','pottery','wool','oliveOil'],offers:{cedar:65,jewels:90}},
  caere:{supplies:{tin:75},name:'Caere',region:'Etruria',wants:['food','olives'],offers:{mirror:75,bucchero:55}},
  athens:{name:'Athens',region:'Attica',wants:['food','olives','horses'],offers:{vases:60,wine:50}},
  sparta:{name:'Sparta',region:'Laconia',wants:['wood','pottery','wool'],offers:{cloak:70,goblet:85}},
  thebes:{name:'Thebes',region:'Boeotia',wants:['stone','pottery','horses'],offers:{figurine:65,honey:50}},
  corinth:{name:'Corinth',region:'Corinthia',wants:['wood','olives','wool','tools'],offers:{cauldron:75,oil:60}}
}
// Each craft is made in one city and wanted in another, four shares a lot.
for(const [k,c] of Object.entries(crafts)){
  merchants[c.buy].offers[k]=c.price
  ;(merchants[c.sell].buys??={})[k]=c.value
}
export const goods={...resourceNames,...materials,purple:'Purple cloth',glass:'Fine glass',linen:'Linen',perfume:'Perfume',cedar:'Cedar chests',
  jewels:'Jewellery',vases:'Painted vases',wine:'Attic wine',cloak:'Scarlet cloaks',goblet:'Gold cups',figurine:'Figurines',
  honey:'Wild honey',cauldron:'Bronze bowls',oil:'Scented oil',mirror:'Bronze mirrors',bucchero:'Black pottery',
  ...Object.fromEntries(Object.entries(crafts).map(([k,c])=>[k,c.name]))}

// Both saved worlds and individual Classic snapshots can contain the old port.
function initCityTrade(city){
  for(const b of city.buildings){
    if(b.type==='tradeHarbour')b.type='harbour'
    if(b.type==='harbour')b.buildLeft??=0
  }
  city.luxuries??={}
  initStock(city)
  initCrafts(city)
}

// Route endpoints stay stable when autosaves are deleted or reordered.
// A restored snapshot is a new colony, with no claim on the original's routes.
export function initTrade(data){
  data.nextColony??=1
  for(const city of data.games){
    city.id??='colony-'+data.nextColony++
    initCityTrade(city)
  }
  data.routes??=[]
}
export function addColony(data,city){
  initCityTrade(city)
  delete city.contacts
  delete city.voyage
  city.id='colony-'+data.nextColony++
  data.games.push(city)
}
export function removeColony(data,index){
  if(index===data.current||!data.games[index])return
  const {id}=data.games[index]
  data.routes=data.routes.filter(r=>r.from!==id&&r.to!==id)
  for(const city of data.games){
    if(city.contacts)delete city.contacts[id]
    if(city.voyage?.id===id)delete city.voyage
  }
  data.games.splice(index,1)
  if(index<data.current)data.current--
}
export const otherEnd=(r,id)=>r.from===id?r.to:r.to===id?r.from:null
export const port=(data,id)=>data.games.find(g=>g.id===id)||merchants[id]
export function tradingPartners(data){
  const id=data.games[data.current].id
  return new Set(data.routes.filter(r=>r.deliveries>0).map(r=>otherEnd(r,id)).filter(Boolean)).size
}
// Successful one-off trades are remembered separately from automatic routes.
// They invite visitors without counting towards an active-route objective.
export function visitingPorts(data,sim){
  const home=data.games[data.current],partners=new Map(Object.entries(home.contacts||{}))
  for(const r of data.routes){
    const id=otherEnd(r,home.id)
    if(id&&r.deliveries>0)partners.set(id,{good:r.good,inbound:r.to===home.id})
  }
  const fleet=trading(data),open=[]
  for(const [id,order] of partners){
    const away=fleet.lookup(id)
    if(away&&!portIssue({...home,sim},away))open.push({id,origin:away.name,...order})
  }
  return open
}
export function routeFor(data,order){
  return data.routes.find(r=>r.good===order.good&&r.from===order.from&&r.to===order.to)
}

// Trading cities maintain their own ports. Every player colony on the
// voyage must have a working harbour, even when it is dormant.
export function portIssue(a,b){
  const colonies=[a,b].filter(c=>c.buildings)
  const closed=colonies.find(c=>!c.sim.n('harbour'))
  if(closed?.sim.constructionSites.some(b=>b.type==='harbour'))return 'The harbour at '+closed.name+' is under construction.'
  if(closed)return closed.name+' needs a harbour connected to the Agora.'
  const storm=colonies.find(c=>c.region==='ionia'&&c.sim.danger)
  if(storm)return 'Sea storm at '+storm.name+'. A lighthouse keeps trade open.'
  const blockade=colonies.find(c=>c.region==='iberia'&&c.sim.danger)
  if(blockade)return 'Punic blockade at '+blockade.name+'. Two barracks keep trade open.'
}

// Reuse structural analysis across quotes within a single dialog or season.
// Read changing balances and luxury supplies directly from the cities.
export function trading(data){
  const ports=new Map()
  function lookup(id){
    if(!ports.has(id)){
      const city=port(data,id)
      if(city?.buildings)ports.set(id,{...city,sim:analyse(city)})
      else if(Object.hasOwn(merchants,id))ports.set(id,city)
    }
    return ports.get(id)
  }
  function quote({from,to,good},auto=false){
    const seller=lookup(from),buyer=lookup(to)
    const luxury=seller?.offers?.[good]
    const supply=seller?.supplies?.[good]
    const craft=crafts[good]
    // Crafts leave a colony for the city that wants them, or for another
    // colony at the seller's listed export price.
    const sale=craft&&seller?.buildings&&(buyer?.buys?.[good]||buyer?.buildings&&craft.value)
    const validLuxury=luxury>0&&buyer?.buildings
    const validCargo=seller?.buildings&&prices[good]>0&&(buyer?.buildings||buyer?.wants?.includes(good))
    if(seller===buyer||!(validLuxury||sale||validCargo||supply>0&&buyer?.buildings))return {error:'Invalid trade.'}
    // Hermes rewards sales abroad, never transfers between your own colonies.
    const hermes=!buyer.buildings&&seller?.sim?amount(6,seller.sim.boon('hermes')):0
    const price=supply||luxury||sale&&sale+hermes||Math.max(1,Math.round(prices[good]*(buyer.buildings?7.5:8))+hermes)
    const item=craft&&(luxury||sale)?lot+' shares of '+goods[good].toLowerCase():luxury?goods[good]:'10 '+goods[good].toLowerCase()
    const stored=luxury||supply||sale&&buyer.buildings
    const blocked=portIssue(seller,buyer)||(stored&&!buyer.sim.luxuryCapacity?'Connect a trade warehouse.':undefined)
    let error=blocked
    if(!error&&sale){
      // Only guarded stock can be sold. Automatic routes keep one lot at home.
      const held=seller.luxuries[good]||0,keep=auto?lot:0
      if(!seller.sim.luxuries.includes(good))error=held?'Unguarded in '+seller.name:'None in '+seller.name
      else if(held<lot+keep)error=auto&&held>=lot?'Keep '+lot+' shares in '+seller.name:held+' of '+lot+' shares in '+seller.name
    }
    if(!error&&(luxury||sale)&&buyer.buildings){
      const held=buyer.luxuries[good]||0
      // Crafts top up to eight shares. Other imports are bought when empty.
      if(held&&(!craft||auto||held>craftLimit-lot))error='In stock'
      else if(!held&&Object.keys(buyer.luxuries).length>=buyer.sim.luxuryCapacity)error='Warehouse full'
    }
    if(!error&&supply){
      if(auto&&buyer.stock[good]>=targetStock(buyer,good))error='Supplied'
      else if(buyer.stock[good]+10>capacity(buyer.sim,good))error='Storage full'
    }
    if(!error&&!luxury&&!supply&&!sale){
      const reserve=auto?({food:seller.sim.meals,wood:20,stone:20}[good]||0):0
      if(seller.stock[good]<10+reserve)error=reserve?'Keep '+reserve+' in '+seller.name:seller.stock[good]+' of 10 in '+seller.name
      else if(buyer.buildings&&buyer.stock[good]+10>buyer.sim.capacityByResource[good])error='Storage full in '+buyer.name
    }
    if(!error&&buyer.buildings&&buyer.stock.coins<price)error='Low funds in '+buyer.name
    return {price,item,error,blocked,sale:!!sale}
  }
  function ship(order,auto=false){
    const {from,to,good}=order
    const result=quote(order,auto)
    if(result.error)return result
    const {price,item,sale}=result,seller=port(data,from),buyer=port(data,to)
    if(seller.buildings){
      if(sale){
        seller.luxuries[good]=shares(seller.luxuries[good]-lot)
        if(seller.luxuries[good]<=0)delete seller.luxuries[good]
      }
      else seller.stock[good]-=10
      seller.stock.coins+=price
      if(!auto)record(seller,'Sold '+item+' to '+buyer.name+' for '+price+' drachmas.')
    }
    if(buyer.buildings){
      buyer.stock.coins-=price
      if(crafts[good]&&(sale||seller.offers?.[good]))buyer.luxuries[good]=shares((buyer.luxuries[good]||0)+lot)
      else if(seller.offers?.[good])buyer.luxuries[good]=4
      else buyer.stock[good]+=10
      if(!auto)record(buyer,'Bought '+item+' from '+seller.name+' for '+price+' drachmas.')
    }
    // A sale can cost a villa its noble status, and its rider with it.
    if(sale&&!auto)reconcileCavalry(seller)
    if(!auto){
      if(seller.buildings)(seller.contacts??={})[to]={good,inbound:false}
      if(buyer.buildings)(buyer.contacts??={})[from]={good,inbound:true}
    }
    return result
  }
  return {lookup,quote,ship}
}

export function toggleRoute(data,order){
  const existing=routeFor(data,order)
  if(existing){
    data.routes.splice(data.routes.indexOf(existing),1)
    return 'Route stopped.'
  }
  const {from,to,good}=order
  if(routeFor(data,{from:to,to:from,good}))return 'Stop the reverse route first.'
  const q=trading(data).quote(order,true)
  if(!q.price||q.blocked)return q.error
  data.routes.push({from,to,good})
  if(merchants[from]?.supplies?.[good])return 'Route set. Orders pause when the project has enough.'
  return 'Route set. '+(q.error&&q.error!=='In stock'?'Waiting · '+q.error:merchants[from]?'Restocks when supplies run out.':'Sails each season when supplies allow.')
}

// Each passing season runs the orders touching the colony being played once.
// The other colony trades from its stores without running its local economy.
export function sail(data){
  const id=data.games[data.current].id
  const fleet=trading(data)
  for(const r of data.routes)if(otherEnd(r,id)&&!fleet.ship(r,true).error)r.deliveries=(r.deliveries||0)+1
}
