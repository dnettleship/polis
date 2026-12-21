// The trades added with the shipyard, winery and council house. The rules
// that need the whole city are in analyse() in game.js. This file holds the
// definitions, the goods and the small calculations each building needs.

// Five goods with a clear use. Wine and olive oil are stored as `vintage`
// and `oliveOil` because `wine` and `oil` are already imported luxuries.
export const newGoods={wool:'Wool',vintage:'Wine',oliveOil:'Olive oil',tools:'Tools',horses:'Horses'}
export const newPrices={wool:4,vintage:6,oliveOil:7,tools:8,horses:15}
// Every good is stored in the Agora and in storage yards.
export const newStorage={base:60,yard:100}

export const trades={
  sheepfold:{name:'Shepherd’s fold',category:'food',n:3,jobs:3,unlock:0,cost:{coins:70,wood:12},
    info:'Sheep and goats graze where wheat will not grow. Produces 5 food and 4 wool a season, or 6 wool in Cyrenaica and Cimmeria. A fold beside the hills adds 2 wool. Drought and ash do not touch the flock.'},
  winery:{name:'Winery',category:'food',n:3,jobs:4,unlock:60,cost:{coins:95,wood:16,stone:6},
    info:'Tends its own vines and treads the grapes. Makes 4 wine a season in Ionia, 3 in Sicily and Cyrenaica and 2 in Cimmeria. In Sicily, each Etna vineyard sends grapes for 3 more.'},
  olivePress:{name:'Olive press',category:'industry',n:3,jobs:3,unlock:80,cost:{coins:90,wood:14,stone:10},
    info:'Presses 6 olives into 4 olive oil each season. Oil sells for more than olives, lights homes and fills oil flasks.'},
  blacksmith:{name:'Blacksmith',category:'industry',n:3,jobs:3,unlock:100,cost:{coins:110,wood:15,stone:15},
    info:'Forges 3 iron into 3 tools each season, or into arms for the militia. Select the forge to choose. Supplied tools make farms, lumber yards, quarries, mines, smelters and potters 15% more productive.'},
  shipyard:{name:'Shipyard',category:'trade',n:4,jobs:6,unlock:150,coast:true,cost:{coins:180,wood:50,stone:20},
    info:'Build beside the sea. Takes two seasons with road access. Select it to commission merchant vessels. Each vessel adds 8% to harbour income, up to six vessels. In Ionia the fleet also defends against raiders from the sea.'},
  tavern:{name:'Tavern',category:'culture',n:2,jobs:2,unlock:40,cost:{coins:70,wood:12,stone:6},
    info:'Serves food and wine to citizens, sailors and merchants. Each tavern adds 2 happiness, or 4 with wine, up to 8 in all. Uses 2 food a season, and 2 wine when it has some. With a harbour, visiting sailors spend 4 drachmas.'},
  square:{name:'Public square',category:'culture',n:3,unlock:60,cost:{coins:60,stone:14},
    info:'A paved square with a statue and benches. Homes within 6 tiles hold 2 more citizens and their streets lift happiness by up to 6. Needs no workers.'},
  council:{name:'Council house',category:'services',n:4,jobs:4,unlock:200,cost:{coins:220,wood:30,stone:50},
    info:'Takes two seasons with road access. The boule meets here to set the city’s policy. Select it to choose a policy. One council house per city.'},
  stables:{name:'Stables',category:'defence',n:3,jobs:3,unlock:150,cost:{coins:130,wood:25,stone:10},
    info:'Breeds 2 horses a season, or 4 in Cyrenaica, for 2 food. In Cimmeria each steppe trading post brings 1 more. Each stables trains 2 citizen riders and gives every rider 5% more strength.'}
}

// Iron makes tools for the workshops or arms for the militia.
export const forgeModes={tools:'Tools',arms:'Arms and armour',idle:'Idle'}
export const forgeIron=3,armsLimit=2,armsBonus=8
// Tools lift these trades. One tool a season serves three of them.
export const toolUsers=['farm','timber','quarry','ironMine','copperMine','kiln','smelter']
export const toolShare=3,toolBoost=.15

export const wineRates={ionia:4,sicily:3,cyrene:3,cimmeria:2}
export const etnaGrapes=3
export const tavernHappiness=2,tavernWine=2,tavernCap=8,tavernFood=2,tavernSailors=4
export const domesticHappiness=3

// Vessels take four staffed seasons each. The fleet stays with its city.
export const vessel={cost:{coins:60,wood:40},seasons:4,limit:6,income:.08,defence:3}

// The council's policies. A neutral session has no effect.
export const policies={
  none:{name:'No standing policy',benefit:'No effect',drawback:'No effect'},
  settlement:{name:'Encourage settlement',benefit:'Up to 2 more arrivals a season',drawback:'Citizens eat 15% more food'},
  merchants:{name:'Merchant privileges',benefit:'Harbours and markets earn 20% more',drawback:'5 less happiness'},
  military:{name:'Military readiness',benefit:'Militia defence rises by 15%',drawback:'3 drachmas a season for each soldier'},
  works:{name:'Public works',benefit:'Wonder and wall crews work 25% faster',drawback:'New buildings cost 15% more timber and marble'},
  agriculture:{name:'Agricultural support',benefit:'Farms, groves, folds and wharves yield 20% more food',drawback:'25 drachmas a season'},
  culture:{name:'Cultural patronage',benefit:'6 more happiness and 1 prestige a season',drawback:'40 drachmas a season'}
}
export const policyCooldown=8
export function policyLeft(g){
  return g.policy?Math.max(0,g.policy.since+policyCooldown-g.turn):0
}

// A shipyard works on one vessel at a time.
export function shipyardStatus(g,b,live,staff){
  if(!live)return 'Connect a road to the Agora'
  if((g.fleet||0)>=vessel.limit)return 'The fleet is complete'
  if(b.order===undefined)return 'Idle · Commission a vessel'
  if(staff<.5)return 'Needs workers'
  return 'Building a vessel · '+b.order+' of '+vessel.seasons+' seasons'
}

