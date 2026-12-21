// The four local buildings use the ordinary construction, staffing and raid rules.
// A colony may build as many as it can staff. Each connected one adds its yield;
// extra stoas add half the first one's happiness, up to four stoas.
export const stoaLimit=4
export const specialties={
  ionia:{
    type:'stoa',name:'Poets’ stoa',category:'culture',n:3,cost:{coins:130,wood:16,stone:32},jobs:3,
    flavour:'Poets sing in the Agora.',
    info:'Poets teach and perform under the colonnade. Adds 8 happiness, or 12 with a connected theatre. Each further stoa adds half as much, up to four.'
  },
  sicily:{
    type:'vineyard',name:'Etna vineyard',category:'food',n:3,cost:{coins:110,wood:18,stone:8},jobs:5,
    flavour:'Smoke curls above Mount Etna.',
    info:'Vines on volcanic soil yield 8 food and 12 drachmas each season. The autumn vintage earns 36 drachmas instead. Every vineyard yields the same.'
  },
  cyrene:{
    type:'silphium',name:'Silphium field',category:'food',n:3,cost:{coins:145,wood:18,stone:12},jobs:5,
    flavour:'Libyan horse fairs fill the Agora each spring.',
    info:'Protect a stand of wild silphium. Its prized resin earns 24 drachmas a season, or 40 with a connected harbour. Every field earns the same.'
  },
  cimmeria:{
    type:'outpost',name:'Steppe trading post',category:'trade',n:3,cost:{coins:115,wood:25,stone:8},jobs:4,
    flavour:'Scythian traders visit the markets.',
    info:'Caravans bring furs from the steppe. Earns 8 drachmas a season plus 8 for each of the first three connected markets. Every post earns the same.'
  },
  propontis:{
    type:'lookout',name:'Tuna lookout',category:'food',n:3,cost:{coins:105,wood:22,stone:10},jobs:4,
    flavour:'Lookouts watch for tuna in the straits.',
    info:'A watcher on the tower calls the boats when the shoals pass. Earns 10 drachmas a season plus 6 for each of the first three connected fishing wharves. The autumn run adds 16 food. Every lookout yields the same.'
  },
  liguria:{
    type:'depot',name:'Tin road depot',category:'trade',n:3,cost:{coins:125,wood:20,stone:12},jobs:4,
    flavour:'Celtic traders bring tin down the Rhône.',
    info:'Mule trains bring tin overland from the far north. Each depot delivers 3 tin and earns 8 drachmas a season. Store the tin in a trade warehouse.'
  },
  iberia:{
    type:'ropewalk',name:'Esparto ropewalk',category:'trade',n:3,cost:{coins:110,wood:16,stone:10},jobs:5,
    flavour:'Rope makers twist esparto grass by the shore.',
    info:'Workers twist wild esparto grass into rope for ships. Earns 12 drachmas a season plus 10 for each of the first two connected harbours. Every ropewalk earns the same.'
  }
}

// Derive local life from the same season and road network as production. Old
// saves and dormant colonies need no visitor timers or additional state.
export function localLife(g,n,weather,until){
  const {region,turn}=g,season=turn%4
  const {type}=specialties[region]
  const count=n(type),active=count>0
  const life={region,type,count,coins:0,food:0,happiness:0}
  switch(region){
    case 'ionia':
      if(active){
        const first=n('theatre')?12:8
        life.happiness=first+first/2*(Math.min(stoaLimit,count)-1)
      }
      life.title='Ionian poets'
      life.verse=[
        'One oar dips, then a hundred. The sea puts on its silver scales.',
        'I lent my shadow to an olive tree and slept in hers till noon.',
        'The last fig clings to the branch. Below, two brothers wait.',
        'All night the sea knocked at my door. At dawn it left a shell.'
      ][season]
      life.story='“'+life.verse+'”'
      life.host='hall'
      break
    case 'sicily':
      if(active){life.food=8*count;life.coins=(season===2?36:12)*count}
      life.title='Mount Etna'
      life.story=weather?'A dark plume rises from the crater. Ash drifts over the wheat fields.':
        until===1?'The plume over Etna has turned dark. Ash will fall next season.':
        season===2&&active?'Baskets of grapes arrive at the press under a thin plume of smoke.':'A pale ribbon of smoke rises from the crater in the north-east.'
      break
    case 'cyrene':
      if(active)life.coins=(n('harbour')?40:24)*count
      life.title='Libyan horse fair'
      life.story=season?'The breeders return to the Agora in spring.':'Breeders lead their horses around the Agora. Buyers watch for a sure step on the paving stones.'
      life.fair=season===0
      if(life.fair)life.host='hall'
      break
    case 'cimmeria':
      if(active)life.coins=(8+8*Math.min(3,n('market')))*count
      life.title='Scythian traders'
      life.story=n('market')?weather?'Traders unroll thick pelts in the snow beside the market stalls.':
        'A caravan has reached the market with bundles of furs to barter for oil and wine.':'Connect a market to the Agora to welcome traders from the steppe.'
      if(n('market'))life.host='market'
      break
    case 'propontis':
      if(active){
        life.coins=(10+6*Math.min(3,n('fishery')))*count
        if(season===2)life.food=16*count
      }
      life.title='The tuna run'
      life.story=weather?'Fever has reached the quays. Half the crews are ashore and sick.':
        season===2?'The shoals are running through the Bosporus. Every boat is out at sea.':
        'The lookouts watch the straits. The great shoals come south each autumn.'
      if(n('fishery'))life.host='fishery'
      break
    case 'liguria':
      if(active){life.coins=8*count;life.tin=3*count}
      life.title='Celtic traders'
      life.story=weather?'The mistral howls down the valley. The mule trains wait for it to drop.':
        active?'A mule train has come down the Rhône with ingots of tin for the depot.':'Build a tin road depot to trade with the Celts of the Rhône.'
      if(n('market'))life.host='market'
      break
    case 'iberia':
      if(active)life.coins=(12+10*Math.min(2,n('harbour')))*count
      life.title='Tartessian merchants'
      life.story=weather?'Punic galleys wait outside the bay. No merchant will risk the crossing.':
        'Merchants from Tartessos bring silver from the far west to trade for oil and painted jars.'
      if(n('harbour'))life.host='harbour'
      break
  }
  return life
}
