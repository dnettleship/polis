import {wonders,currentPhase} from './wonders.js'
import {dirs,key,point,clamp} from './world.js'
import {buildings,size,center,levels,defence,neighbours,gods,nameOf,crafts} from './game.js'
import {festivals} from './festivals.js'
import {theatres} from './theatre.js'

const men='Damon Solon Nikos Timaios Orion Evander Menon Arion Leandros Theron Dion Ariston Melas Lykos Zeno Aeson Alexis Phaedon Agathon Xenon Theon Milon Callias Doros Hector Philon Glaukos Timon Aetos Kriton Drakon Nestor'.split(' ')
const women='Thalia Eleni Chloe Lydia Rhode Myrto Ione Dione Phila Kleio Agathe Lyra Iris Theano Phoebe Xanthe Hera Althea Rhea Ianthe Daphne Maia Melitta Aglaia Kora Berenike Phaedra Selene Lysandra Kallisto Clio Euanthe'.split(' ')
export const female=new Set(['person1','person4','weaver','aristocrat','priestess','waterbearer','poet','broker'])

// Each errand has an outward and a return leg. The figure and the portrait
// share a sprite so a basket, a mask or a particular robe identifies its owner.
const households=[
  ['labourer','Day labourer','Looking for a day’s work along the road','Going back to patch the roof of my shanty','A fountain on our street would save us hours. Will the archon hear us?'],
  ['weaver','Weaver','Taking a shawl to my neighbour','Heading home to set up the loom','The archon brought us water. A market nearby would help me sell my cloth.'],
  ['person5','Artisan','Calling on a neighbour about a new doorway','Returning to my townhouse to finish a stool','Our market brings me good work. I’d love to see the archon build a theatre.'],
  ['merchant','Wealthy merchant','Paying the neighbours for this evening’s feast','Taking the day’s earnings back to my villa','The archon’s theatre keeps my guests in town for days. Good for business!'],
  ['aristocrat','Noble resident','Strolling past the gardens of my estate','Returning to my noble villa to receive guests','Our archon has given us gardens and a physician. Even my mother approves.']
]
const neighboursAtHome=[
  null,
  ['person5','Carpenter','Measuring a neighbour’s shutters','Bringing my tools home for the evening','The archon has brought us water. Now I’d like somewhere to sell my furniture.'],
  ['person1','Householder','Sharing some fruit with the neighbours','Carrying the last of the figs home','Since the archon opened our market I can buy fresh figs every morning.'],
  ['person4','Estate owner','Visiting friends on the next street','Returning to host a supper at my villa','I’ve offered the archon a prize for the best play at the theatre.'],
  ['merchant','Noble patron','Visiting the artisans who decorate my estate','Returning to receive the council at my noble villa','My guests admire our gardens. I tell them the archon planned it all.']
]
const builder=['mason','Master builder','Carrying stone to the work crew','Returning to check the next course of masonry','The archon has set us a mighty task. My grandchildren will see what we build.']
const work={
  ironMine:['labourer','Iron miner','Sorting dark ore at the pit mouth','Going back for another load of iron ore','The archon should come and see how far we carry these loads.'],
  copperMine:['porter','Copper miner','Bringing a sack of green ore down the slope','Walking up to the copper workings','I can tell a rich seam by its colour. The archon chose well.'],
  smelter:['logger','Furnace tender','Fetching dry wood for the furnace','Returning to tend the coals','I hope the archon leaves enough timber to keep the furnaces alight.'],
  colossus:['person0','Sculptor','Studying the bronze in the morning light','Returning to inspect the pedestal','Our archon gave the city a second sun.'],
  library:['person0','Scholar','Carrying a new manuscript to a student','Returning to the reading hall','The archon has brought the wisdom of distant cities to our door.'],
  olympion:['priestess','Priestess of Zeus','Leading the procession of offerings','Bringing flowers to Zeus','Every sanctuary welcomes the archon’s gift.'],
  pharos:['dockhand','Beacon keeper','Watching for sails on the horizon','Heading up to light the beacon','Sailors thank our archon for a light that carries so far.'],
  stoa:['bard','Lyric poet','Teaching a chorus the first verse','Returning to the shade of the stoa to write the last line','The archon gave us a roof. Now we can sing even when the rain comes sideways.'],
  vineyard:['person3','Vintner','Taking a sample of the vintage to a buyer','Heading back to the press below Etna','A little ash turns my vines grey. The grapes underneath are sweet as honey.'],
  silphium:['gardener','Silphium gatherer','Taking sealed jars of resin to the merchants','Checking the wild plants for fresh sap','The archon keeps the flocks off this field. A single jar earns more than a cart of grain.'],
  outpost:['broker','Caravan broker','Weighing furs for the next caravan','Returning to the trading post to settle accounts','My guests have come a long way. Each market the archon opens gives them another buyer.'],
  sheepfold:['person2','Shepherd','Driving the flock out to graze','Bringing the sheep back to the fold','The archon lets us graze the rough ground. My wool fetches a fair price at the harbour.'],
  winery:['person3','Winemaker','Carrying a jar of new wine to the tavern','Going back to tread the next basket of grapes','Every tavern in the city wants my wine. I hope the archon tastes it at the next festival.'],
  olivePress:['porter','Oil presser','Carrying a jar of fresh oil to the stores','Fetching another basket of olives for the press','The archon keeps my press busy. Our oil lights every lamp in the city.'],
  blacksmith:['labourer','Blacksmith','Delivering new sickles to the farms','Heading back to stoke the forge','Give me iron and I’ll give the archon ploughs, picks and spearheads.'],
  shipyard:['logger','Shipwright','Fetching seasoned planks for the hull','Returning to fit the next rib of the keel','Each ship we launch carries the archon’s name to a new harbour.'],
  tavern:['merchant','Tavern keeper','Inviting sailors in for a cup of wine','Going back to fill the mixing bowl','Sailors, potters and poets all drink here. They say the archon is generous, after the second cup.'],
  square:['person4','Citizen','Meeting friends by the statue in the square','Strolling home across the square','The archon gave us a square to talk in. Half the city’s news starts on these benches.'],
  council:['person0','Councillor','Carrying the council’s decree to the Agora','Returning to the council house for the vote','The council argues all morning, but the archon listens in the end.'],
  stables:['breeder','Stable master','Leading a young horse out to exercise','Bringing the horses back to their stalls','Good horses win battles. The archon’s riders will have the best in the land.'],
  lookout:['fisher','Tuna spotter','Climbing the tower to watch the straits','Running down to call the boats out','When the water turns dark and silver, I shout. The archon’s boats are out before I finish.'],
  depot:['broker','Depot keeper','Weighing an ingot of tin from the north','Returning to count the mule train’s load','The Celts trust our scales. The archon keeps them honest.'],
  ropewalk:['labourer','Rope maker','Walking backwards down the ropewalk with a new cable','Fetching another bundle of esparto','Every ship in the bay carries our rope. The archon should be proud of it.'],
  warehouse:['actor0','Warehouse guard','Patrolling the warehouse steps','Watching over the luxury goods','There are two of us at every trade warehouse. The archon can count on us to keep the cargo safe.'],
  hall:['person0','Scribe','Checking the rolls of new families','Taking the census scroll back to the Agora','I count every coin in the treasury. I hope the archon spends them wisely.'],
  fishery:['fisher','Fisherman','Carrying the morning catch ashore','Going back to the boats before the tide turns','The archon keeps the landing clear. I can get my fish to people while it’s fresh.'],
  harbour:['dockhand','Dockworker','Coiling rope for a merchant ship','Taking the mooring lines back to the harbour','The archon’s port has brought traders from every coast.'],
  kiln:['potter','Potter','Showing a newly fired amphora to a buyer','Taking the painted jar back to the workshop','Orders for my jars have doubled since the archon opened the market.'],
  market:['person1','Fruit seller','Offering figs to passers-by','Taking the basket back to my market stall','The archon chose a busy spot for our stalls. By noon my figs are gone.'],
  farm:['person2','Wheat farmer','Bringing a sheaf out for threshing','Returning to the fields for the next sheaf','I hope the archon has put away enough grain for a lean winter.'],
  orchard:['person3','Olive grower','Delivering a jar of freshly pressed oil','Taking a jar back to the olive press','Even the archon’s own cook asks for my oil.'],
  granary:['porter','Grain porter','Taking a sack of wheat out for milling','Bringing a sack of grain into storage','Thanks to the archon’s granary, the harvest is safe from the rain.'],
  yard:['person5','Storekeeper','Checking a delivery of building supplies','Returning to count timber and marble','The archon gave us room for more stock. Now I can keep the timber dry.'],
  quarry:['mason','Stonemason','Carrying a dressed block down from the quarry','Taking a cracked block back to the quarry','The archon gets the credit for our marble. My shoulders do the work.'],
  timber:['logger','Woodcutter','Carrying freshly cut logs out of the yard','Stacking logs by the lumber yard','I hope the archon plants more trees as we cut the old ones.'],
  fountain:['waterbearer','Water carrier','Bringing a full jug to a neighbour','Going back to fill my jug at the fountain','This fountain is the best thing the archon has done for our street.'],
  physician:['healer','Physician','Making a house call nearby','Returning to the iatreion for fresh dressings','Thanks to the archon I can see patients close to their homes.'],
  park:['gardener','Gardener','Taking cut flowers to the neighbours','Returning to tend the garden beds','The archon planted this garden and now everyone stops here to talk.'],
  garden:['gardener','Grove keeper','Gathering flowers for the sacred grove','Taking offerings back to the cypresses','I’m grateful the archon set aside this quiet patch of shade.'],
  theatre:['actor','Actor','Rehearsing a speech for tonight’s comedy','Carrying my mask back to the theatre','The archon laughs at every joke, even the ones about the archon.'],
  gymnasium:['runner','Athlete','Running my morning circuit past the Agora','Cooling down on the way back to the gymnasium','I dream of hearing our city’s name called out at Olympia. Will the archon send a team?'],
  beacon:['dockhand','Lighthouse keeper','Checking the ropes for the fuel hoist','Returning to the lighthouse before dusk','Sailors praise the archon whenever they see our light through a storm.'],
  barracks:['actor2','Drill instructor','Leading a training run around the barracks','Reporting back to the palaestra','The archon has given us a place to train. Now we need willing recruits.'],
  athena:['priestess','Priestess of Athena','Blessing the work of local craftspeople','Returning to tend Athena’s sacred flame','May Athena grant our archon the wisdom to build well.'],
  poseidon:['priestess','Priestess of Poseidon','Praying for the safe return of the fishing boats','Bringing a prayer for calm seas to Poseidon','Our archon must remember Poseidon, especially when the seas are calm.'],
  demeter:['priestess','Priestess of Demeter','Blessing the grain for the coming season','Preparing the first fruits for Demeter','The archon honours Demeter. I pray the next harvest rewards us.'],
  apollo:['bard','Lyre player','Playing a hymn to Apollo in the street','Returning to Apollo’s temple for rehearsal','I’ve written a verse about the archon for the next festival.'],
  zeus:['priestess','Priestess of Zeus','Reading the clouds above the harbour','Carrying an oak garland back to Zeus’s altar','Zeus watches over our stores. The archon should keep the altar fire burning.'],
  hades:['labourer','Servant of Hades','Taking a black ram to the altar for the miners','Returning to the sanctuary with lamp oil','The miners leave their first ore for Hades. The archon is wise to honour him.'],
  hera:['priestess','Priestess of Hera','Blessing a newly married couple','Returning to weave a veil for Hera','Every wedding brings another family to our streets. The archon honours Hera well.'],
  hermes:['merchant','Herald of Hermes','Blessing a merchant’s scales at the quay','Returning to the sanctuary with a traveller’s offering','Hermes guides the traders to our harbour. The archon should thank him often.']
}
const visitors={
  ionia:['poet','Ionian poet','Singing a new verse to the crowd','Returning to the Agora to tune my lyre','The archon listens from the steps. I save the sharpest lines for the walk home.'],
  cimmeria:['scythian','Scythian trader','Showing a bundle of furs to an oil merchant','Taking the last few skins back to the market','We followed the river down from the steppe. Your archon has made this a good place to bargain.'],
  propontis:['thracian','Thracian trader','Offering a string of horses to a fish merchant','Leading the horses back to the quay','My people hold the hills behind your walls. Your archon pays a fair price for our horses.'],
  liguria:['celt','Celtic trader','Showing a tin ingot to a wine merchant','Carrying a jar of wine back to the market','We came down the great river with tin. We go home with wine. The archon keeps the road open.'],
  iberia:['tartessian','Tartessian merchant','Weighing a bar of silver at the quay','Returning to the harbour to load oil jars','Our king’s silver could buy this whole city. Your archon drives a hard bargain.'],
  cyrene:['breeder','Libyan horse breeder','Showing a young mare at the spring fair','Leading the mare back to the Agora','Watch her feet on the stones. She has never stumbled, even on the long road here.']
}
const horseDealer=['dealer','Libyan horse dealer','Walking a white stallion past the buyers','Returning to the horse fair to hear the bids','I turned down three offers before breakfast. By dusk I’ll have my price.']

function entrance(b,s,otherSide=false){
  const {i,j}=b,n=size(b)
  // Prefer an entrance on a visible, near-facing side of the building.
  for(let d=n-1;d>=0;d--){
    const front=[[i+d,j+n],[i+n,j+d]]
    if(otherSide)front.reverse()
    for(const [x,y] of [...front,[i-1,j+d],[i+d,j-1]]){
      const road=s.roads.get(key(x,y))
      if(s.live.has(road))return road
    }
  }
  // A garden without its own road can be reached through the neighbouring house.
  if(b.type==='park'){
    for(const house of s.homes.keys())if(s.live.has(house)&&neighbours(b,house))return entrance(house,s)
  }
}

function route(start,s,seed,steps,site,traffic){
  const {i,j}=center(site),door=point(i,j)
  const path=[start]
  let road=start
  function score(r){
    const p=point(r.i,r.j)
    // Favour the open side of the street instead of disappearing behind the roof.
    const behind=p.y<door.y&&Math.abs(p.x-door.x)<size(site)*14
    return (behind?5:0)+(traffic.get(r)||0)
  }
  for(let n=0;n<steps;n++){
    const next=dirs.map(([di,dj])=>s.roads.get(key(road.i+di,road.j+dj)))
      .filter(v=>s.live.has(v)&&!path.includes(v))
    if(!next.length)break
    const low=Math.min(...next.map(score))
    const open=next.filter(r=>score(r)===low)
    road=open[(seed+n)%open.length]
    path.push(road)
  }
  for(const r of path)traffic.set(r,(traffic.get(r)||0)+1)
  const points=path.map(r=>point(r.i,r.j))
  if(points.length===1)points.push({x:points[0].x+4,y:points[0].y+2})
  return points
}

export function harbourRoad(site,s,seed){
  return route(entrance(site,s),s,seed,4,site,new Map())
}

const revellers=['weaver','person5','person1','bard','person4','person3','merchant','actor','aristocrat','priestess','potter','person0','person2','waterbearer']
// Spots on either side of the olive tree, measured on the Agora painting.
const courtyard=[[14,9],[31,3],[6,17],[42,2],[23,6],[18,15],[32,10],[4,9]]
function festivalPath(s,site,index){
  const {i,j}=center(site)
  if(index<32&&index%2===0){
    const {x,y}=point(i,j),side=index%4===0?1:-1
    const [dx,dy]=courtyard[Math.floor(index/4)]
    return [{x:x+side*dx,y:y+dy},{x:x+side*(dx+2),y:y+dy+1}]
  }
  // The procession follows the roads on all four sides. Keep to the
  // steps where the player has replaced a section of road.
  const slot=index<32?Math.floor(index/2):index-16
  const [di,dj]=dirs[slot%4],along=[0,-2,2,-1,1,-3][Math.floor(slot/4)]
  const road=s.roads.get(key(i+3*di-along*dj,j+3*dj+along*di))
  const radius=s.live.has(road)?3:2.3
  const pos=d=>point(i+radius*di-d*dj,j+radius*dj+d*di)
  return [pos(along),pos(along+.65)]
}
function gathering(s,locals,nameFor){
  const {id}=s.festival,site=s.occ.get(key(0,0)),voices=festivals[id].voices
  for(let index=0;index<s.festival.guests;index++){
    const k=-100000-index,image=revellers[(index+Math.floor(index/4))%revellers.length]
    const [call,opinion]=voices[(index+Math.floor(index/4))%voices.length]
    locals.push({k,image,name:nameFor(image,Math.abs(k)),job:'Festival guest',place:'Agora',site,festival:id,call,opinion,
      activity:'Joining the procession for '+gods[id].name,returning:'Sharing festival stories on the Agora steps',
      priority:-1,offset:(index*.618)%1,path:festivalPath(s,site,index)})
  }
}

// Citizens on their way to and from a play. walk() shows them only while
// the audience gathers or goes home.
const theatregoers=[
  ['A new comedy opens today. They say the archon is in it, wearing a very large nose.','Laughing'],
  ['I’ve brought cushions this time. Those stone seats are hard by the third act.','Excited'],
  ['My cousin sings in the chorus. I promised to cheer the loudest.','Proud'],
  ['A play costs nothing, thanks to the archon. Even the fishermen come.','Grateful'],
  ['The tragedy last year made me weep. I hope this one is a comedy.','Hopeful']
]
function audiencePaths(s,locals,nameFor,traffic){
  theatres(s).forEach((site,n)=>{
    const door=entrance(site,s)
    if(!door)return
    for(let index=0;index<10;index++){
      const k=-300000-n*100-index,image=revellers[(index*5+n)%revellers.length]
      const [opinion,feeling]=theatregoers[(index+n)%theatregoers.length]
      locals.push({k,image,name:nameFor(image,Math.abs(k)),job:'Theatregoer',place:'Theatre',site,theatre:true,opinion,feeling,
        activity:'Walking home from the theatre, still laughing',returning:'Hurrying to the theatre for today’s play',
        priority:-1,offset:(index*.618)%1,path:route(door,s,Math.abs(k)+index*7,4+index%3,site,traffic)})
    }
  })
}

export function residents(s){
  const locals=[],names=new Set(),tiers=new Set(),traffic=new Map()
  function nameFor(image,seed){
    const list=image==='scythian'?['Skyles','Spargos','Ariantas','Targios']:female.has(image)?women:men
    let idx=seed%list.length
    for(let n=0;n<list.length&&names.has(list[idx]);n++)idx=(idx+1)%list.length
    const name=list[idx]
    names.add(name)
    return name
  }
  function add(site,door,role,second=false,visitor=false){
    const home=s.homes.get(site)
    // Keyed to the lot so unrelated construction won't move or rename a walker.
    const k=(((site.i+100)*256+site.j+100)*2+Number(second))*(visitor?-1:1)
    const seed=Math.imul(k^(k>>>7),2654435761)>>>0
    const variation=home&&tiers.has(home.level)&&seed%997>500&&neighboursAtHome[home.level]
    const [image,job,activity,returning,opinion]=variation||role
    const name=nameFor(image,seed)
    const priority=second?3:home&&tiers.has(home.level)?2:0
    if(home)tiers.add(home.level)
    const guard=site.type==='warehouse'
    const {i,j}=center(site),{x,y}=point(i,j)
    const side=second?1:-1
    const path=guard?[{x:x+side*4*size(site),y:y+6*size(site)},{x:x+side*9*size(site),y:y+3.5*size(site)}]:route(door,s,seed,home?2:3+seed%2,site,traffic)
    locals.push({k,name,image,job,site,place:home?levels[home.level]:nameOf(site),
      activity,returning,opinion,path,guard,visitor,horse:visitor&&s.local.fair,priority:visitor?-2:guard?-1:priority,offset:(seed%997)/997})
  }
  for(const b of [...s.live,...s.constructionSites]){
    if(b.type==='road')continue
    const door=entrance(b,s)
    if(!door)continue
    const role=b.buildLeft>0||wonders[b.type]&&currentPhase(b)?builder:b.type==='largeBarracks'?work.barracks:b.type==='house'?households[s.homes.get(b).level]:work[b.type]
    if(role)add(b,door,role)
    if(b.type==='warehouse')add(b,door,work.warehouse,true)
  }
  for(const site of s.live)if(site.type===s.local.host){
    const door=entrance(site,s)
    if(!door)continue
    add(site,door,visitors[s.local.region],false,true)
    if(s.local.fair)add(site,entrance(site,s,true),horseDealer,true,true)
  }
  if(s.festival)gathering(s,locals,nameFor)
  audiencePaths(s,locals,nameFor,traffic)
  return locals.sort((a,b)=>a.priority-b.priority)
}

// A theatregoer walks between the far end of their street and the theatre
// door, fading in and out at each end. `show` comes from performance().
function goer(person,show){
  const {k,path,offset}=person,len=path.length-1
  const q=clamp(show.u*1.5-offset*.5,0,1),gathering=show.phase==='gathering'
  if(q<=0||q>=1)return []
  const u=(gathering?1-q:q)*len,idx=Math.min(len-1,Math.floor(u)),a=path[idx],b=path[idx+1]
  return [{...person,back:gathering,flip:gathering?b.x>a.x:b.x<a.x,opacity:Math.min(1,q*8,(1-q)*8),
    x:a.x+(b.x-a.x)*(u-idx)+Math.sin(k*39)*3,y:a.y+(b.y-a.y)*(u-idx)+Math.cos(k*17)*2}]
}

export function walk(locals,pop,t,show){
  const extras=locals.filter(p=>p.guard||p.visitor||p.festival||p.theatre).length
  return locals.slice(0,pop+extras).flatMap(person=>{
    if(person.theatre)return show&&show.phase!=='playing'?goer(person,show):[]
    const {k,path,offset}=person,len=path.length-1
    const step=(offset*2*len+t*(.48+.22*offset))%(2*len)
    const back=step>=len,u=back?2*len-step:step
    const idx=Math.min(len-1,Math.floor(u)),a=path[idx],b=path[idx+1]
    return {...person,back,flip:back?b.x>a.x:b.x<a.x,x:a.x+(b.x-a.x)*(u-idx)+Math.sin(k*39)*(person.festival?1:3),
      y:a.y+(b.y-a.y)*(u-idx)+Math.cos(k*17)*2}
  })
}

export function thoughts(g,s,p){
  const activity=p.back?p.returning:p.activity
  if(p.origin)return {activity,feeling:'Visiting',opinion:p.opinion}
  if(p.festival)return {activity,feeling:'Celebrating',opinion:p.opinion}
  if(p.theatre)return {activity,feeling:p.feeling,opinion:p.opinion}
  const d=defence(g,s)
  if(p.visitor)return {activity,feeling:'Visiting',opinion:p.opinion}
  let opinion=p.opinion,feeling='Content'
  if(!s.rations){feeling='Hungry';opinion='My family went without supper. Our ruler must find grain.'}
  else if(d.remaining<=3&&d.power<d.force){feeling='Worried';opinion='The archon should call up more militia. We’re outnumbered.'}
  else if(g.buildings.some(b=>b.quake)){feeling='Anxious';opinion='The ground has stopped shaking. When can we start rebuilding?'}
  else if(g.buildings.some(b=>b.burned)){feeling='Grieving';opinion='I still smell smoke. I hope our ruler helps us rebuild.'}
  else if(p.site.type==='gymnasium'&&s.olympicBonus){
    const champion=g.lastGames.team.find(a=>a.won)
    feeling='Proud';opinion='We ran all the way to the gates to welcome '+champion.name+' home. I’ve never seen the streets so full!'
  }
  else if(p.site.type==='gymnasium'&&g.delegation){feeling='Hopeful';opinion='Our team is training at Olympia. I’ve been counting the days until the Games.'}
  else if(p.site.type==='kiln'&&crafts[p.site.craft]){feeling='Proud';opinion='The villas pay well for '+(p.site.craft==='cups'?'my drinking cups':p.site.craft==='flasks'?'my oil flasks':'my glazed beads')+'. No more plain jars for me.'}
  else if(p.site.type==='kiln'&&!s.n('market')){feeling='Hopeful';opinion='If the archon opened a market, I could sell twice as many pots.'}
  else if(s.homes.has(p.site)){
    const h=s.homes.get(p.site)
    feeling=['Frustrated','Hopeful','Settled','Pleased','Proud'][h.level]
    if(h.level===2&&s.n('theatre'))opinion='The theatre is open. If only our merchants would bring us some luxuries!'
    else if(h.level===3&&s.nobleGoods.length<2&&!s.luxuries.some(k=>crafts[k]))opinion='Everyone who matters drinks from fine painted cups now. Could the archon set a potter to make them?'
    else if(h.level===3&&s.nobleGoods.length<2)opinion='I’d love a second kind of luxury. Perhaps the archon can arrange another shipment.'
    else if(h.level===3&&!h.care)opinion='My father can’t walk far. Will the archon send us a physician?'
    else if(h.level===3&&!h.park)opinion='A garden beside our villa would be lovely. I’ll ask the archon.'
  }
  else if(g.favour[p.site.type]<25){feeling='Uneasy';opinion='The archon has neglected our temple. We need a festival soon.'}
  else if(d.peace>0&&p.k%3===0){feeling='Relieved';opinion='The tribute was dear, but the archon bought our families peace.'}
  else if(s.happiness>=85)feeling='Loyal'
  return {activity,feeling,opinion}
}
