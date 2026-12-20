# Polis

**[Play Polis online](https://dmyma2j097he6.cloudfront.net)** in a modern browser. It is hosted on Amazon CloudFront. See [Deploying to the web](#deploying-to-the-web).

To play offline, run `npm ci` and `npm run build`, then open [index.html](index.html). The game, fonts and art are bundled into that one file and work without a network. The build file isn't kept in the repository.

Choose **New Game** for Campaign or Freeplay. **Continue** reopens the last game you played. On your first visit, **Quick start** offers a Freeplay game in the established port of Kallipolis with a temple of Athena.

## Campaign and Freeplay

**Campaign** starts in Syracuse, Sicily, in spring 650 BC with 8 settlers. Choose a patron god and select **Found Syracuse**. Select the city name at the top left or the ship below your goals to see the next destination. Grow Syracuse to unlock one colony per region in order.

| Syracuse population | Next region | Default city |
| --- | --- | --- |
| 150 | Ionia | Kallipolis |
| 250 | Cyrenaica | Apollonia |
| 400 | Cimmeria | Panticapaeum |
| 500 | Propontis | Byzantion |
| 600 | Liguria | Massalia |
| 700 | Iberia | Emporion |

Once Syracuse reaches a milestone, it stays unlocked. Choose **Settle**, name the colony, choose its patron and select **Found colony**. Each colony begins with 8 settlers in the current season. If you settle Ionia in summer 600 BC, its first chronicle entry is dated summer 600 BC. The date advances across all your cities as you play. To change cities, select the city name and choose **Resume**.

Population, production, construction and raid countdowns pause in cities you leave. Routes involving your active city can still draw from their stores. Return to Syracuse to keep growing its population.

**Freeplay** starts a single city in spring 650 BC. Choose any of the seven regions and name your city. You can still trade with foreign cities, develop villas and dedicate a wonder. Starting another game creates a separate autosave.

## Starting a city

1. Check your region's coastline, income bonus, environmental hazard and raiding band.
2. Build roads out from the Agora. Select **Road** and drag across the map. Buildings need to share a side with a connected road. Gardens may be placed beside homes without road access.
3. Grow wheat, plant olive groves or build a fishing wharf on a marked beach. A staffed wharf's boat sails out to fish and comes home with the catch. Connect a granary for extra food storage. Storage yards hold extra timber, marble, pottery, olives, ores and metals.
4. Select a resource at the top to see production, capacity and trade. Select the date to see the next hazard and what protects the city.
5. Select **Industry** for a quarry on a hillside or a lumber yard beside trees. **Find site** cycles between highlighted areas. For iron and copper, choose the matching mine to see the deposits on the outer hills.
6. Select a home to check its services. Zoom in and select a person on a road to learn about their work and their opinion of the ruler.

## City ledger

Press **L**, choose **Ledger** on the resource bar or select the Agora and choose **Ledger**. The ledger shows the active city's drachmas, food, timber, marble, pottery, olives, ores, metals, imported supplies and luxury goods. It also lists deliveries already set aside for the current stage of a wonder. They have been deducted from available stores.

**Held / limit** compares the stock on hand with connected storage. **Net** estimates the next season's change from local production and consumption, including storage limits. Trades, construction and raids can change the final balance. A connected market lets you buy or sell ten units from the ledger.

Luxury goods show the shares held, the seasonal use, how many seasons of supply remain and whether guards protect them. The two goods noble villas use are marked **Nobles**. Expand **Citizens and services** for population growth, jobs, militia, housing services and Olympic results.

## Regional life

Select the **date** to find a visitor, look towards Etna or build the regional building. Where visitors come to a market, fishing wharf or harbour, the date offers to build one until it is connected. You can build as many as you can staff. Connect each one to the Agora by road. The figures below are for each building and assume full staffing.

| Region | What to look for | Building | Benefit |
| --- | --- | --- | --- |
| Ionia | A poet sings a different verse each season at the Agora. | Culture → Poets’ stoa | Adds 8 happiness, rising to 12 with a theatre. Each further stoa adds half as much, up to four stoas. |
| Sicily | Etna’s plume darkens a season before ash falls. | Food → Etna vineyard | Produces 8 food and 12 drachmas per season. The autumn vintage earns 36 drachmas. |
| Cyrenaica | Libyan breeders bring their horses to the Agora each spring. | Food → Silphium field | Resin earns 24 drachmas a season, rising to 40 with a harbour. |
| Cimmeria | Scythian traders bring furs to connected markets. | Trade → Steppe trading post | Earns 8 drachmas a season plus 8 for each of the first three connected markets. |
| Propontis | Thracian traders bring horses to connected fishing wharves. | Food → Tuna lookout | Earns 10 drachmas a season plus 6 for each of the first three connected fishing wharves. The autumn tuna run adds 16 food. |
| Liguria | Celtic traders bring tin down the Rhône to connected markets. | Trade → Tin road depot | Delivers 3 tin and earns 8 drachmas a season. The tin needs a trade warehouse. |
| Iberia | Tartessian merchants bring silver to connected harbours. | Trade → Esparto ropewalk | Earns 12 drachmas a season plus 10 for each of the first two connected harbours. |

Each later colony also has a standing bonus. In the Propontis, tuna shoals double every fishing wharf's catch to 32 food, and each wharf sells 10 drachmas of salt fish. In Liguria, Celtic buyers double pottery and olive oil sales. In Iberia, each staffed mine earns 12 drachmas in silver.

Visitors use the roads without taking up housing or jobs. To return from a close view, press **H** or select **Centre on Agora**.

## Disasters and recovery

Select the **date** for a forecast, protection requirements and the latest earthquake report. Regional disasters last two seasons and recur every four years after their first appearance. The illustrated report shows the actual loss when the disaster strikes. Reopening it never charges the city again.

| Disaster | Initial loss | Effect for two seasons | Protection |
| --- | --- | --- | --- |
| Sea storm in Ionia | 30% of the treasury | Harbours and fisheries close. Trade routes stop. | A lighthouse or dedicated Great Pharos |
| Etna eruption in Sicily | 30% of stored food | Wheat farms yield no grain. | One granary |
| Drought in Cyrenaica | 30% of stored food | Wheat and olive grove yields fall by 75%. | Three fountains |
| Harsh winter in Cimmeria | 30% of stored food | Food consumption triples. | Two granaries |
| Ship fever in the Propontis | 30% of the treasury | Half the workforce stays at home. | Two physicians |
| Mistral in Liguria | 30% of stored food | Wheat and olive grove yields fall by 50%. | Three sacred groves |
| Punic blockade in Iberia | 30% of the treasury | Harbours earn nothing. Trade routes stop. | Two barracks |

Unprotected cities lose 20 happiness and attract no new settlers. Connect the listed buildings before the disaster to limit the initial loss to 10%, keep production and consumption normal, and reduce the happiness penalty to 5. Completing protection mid-event restores services and lets settlers return. The initial loss stands.

**Earthquakes** strike the active city every 20 years, starting in spring 630 BC. An earthquake brings down 15% of eligible buildings, rounded up, with at least two lost when available. The Agora, roads, gardens, sacred groves and wonders survive. Ruined buildings stop working. Choose **Rebuild all** on the damage report or select individual ruins to repair them for half their construction materials and cost, rounded up. **Defence → Repair all** includes ruins from both earthquakes and raids.

## Solar eclipse

In spring 648 BC, the eclipse pauses your game. Offer Helios 50 drachmas to gain 5 happiness for a year, or reassure your citizens for free and lose 5 happiness for a year. In Campaign, the eclipse happens once and affects only your active city.

## Olympic Games

Choose **Culture → Gymnasium** and connect it to the Agora by road. Select the gymnasium or **Culture → Olympic Games** to choose a sprinter, a discus thrower or both. Select **Send athletes** to commit your team. Travel and training cost 40 drachmas and 10 food per athlete.

The first Games take place in spring 646 BC, then every four years. Each city can send one team per Games. Allow eight seasons for a full training camp at Olympia. The selection screen shows each athlete’s chance of winning. Once the athletes leave, they compete even if you switch colonies or the gymnasium loses its road.

Each wreath earns **10 permanent prestige**, **5 happiness for four seasons** and **15 favour with each god**. Happiness and favour are capped at 100. Favour earned before you build a temple carries over when you dedicate it. Select any resource to see your city’s prestige and review the latest results.

## People on the streets

Click **Meet** in a building’s panel to zoom to someone nearby. You can also click a walker directly. Select **See home** or **See workplace** to go back to their building. The panel follows the outward and return legs of their errands, and people speak about the archon’s decisions.

Look for baskets of fish at the fishing wharf, coils of rope at the harbour, actors carrying masks at the theatre, a physician making house calls near the iatreion and water carriers at fountains. Housing upgrades change the clothes and activities of nearby residents. With sounds on, each citizen you select greets you with a line in Ancient Greek, shown with its translation. The lines are in `src/voice-lines.js`. After changing them, run `npm run voices` on a Mac with ffmpeg to record them with the Greek voice, then rebuild.

Walkers represent the neighbourhood. Your full population is shown in the top bar.

### Plays at the theatre

A new theatre occupies 6 × 6 tiles. Theatres built in older saves keep their 4 × 4 plots. Both kinds stage the same plays.

Once a year, each connected theatre puts on a play. A third of your citizens attend, up to 60 at each theatre, so a play needs at least 36 citizens per theatre. For about ten seconds, theatregoers walk in from the nearby streets and the rows fill. The actors and a lyre player then perform for about 24 seconds while the audience laughs at the jokes. Applause marks the end, and everyone walks home. Click a theatregoer to read their thoughts. The schedule follows the game calendar, so a play pauses with the game. While your theatres stage plays, happiness rises by 4, however many theatres you have. Each theatre that stages plays costs 8 drachmas a season, taken from the season’s income and shown in the ledger. A theatre without enough citizens for a play costs nothing to run. The schedule is in `src/theatre.js`, and the happiness and upkeep are in `src/game.js`.

## City sounds

With sounds on, you hear the part of the city in the middle of the view. Surf and gulls play by the shore, a crowd murmurs at the Agora and markets, hammers ring at workshops and goat bells sound in the fields. Farms have sheep, an ox, a cockerel and the odd donkey. Farmhands plough in spring, reap in summer, and beat olives and tread grapes in autumn. Bees hum in the orchards and vineyards in spring and summer. Trees rustle in the woods, with doves and spring woodpeckers. Frogs croak by fountains and gardens, crickets chirp in autumn and a hawk cries over open country when you zoom out. Swallows swoop over the Greek coasts and skylarks sing over the Cimmerian steppe. At the harbour, water laps at the quay, timbers and rigging creak and porters set down amphorae. Trade ships are heard as they row in under sail, tie up with ropes and shouts, unload and cast off. Fishing boats row out and splash their nets at sea. Chisels tick and rubble tumbles at quarries, pick strikes and ore carts echo from mines, and smelters roar with bellows, crackling charcoal, a ringing anvil and the hiss of quenching. During a play, the audience chatters as it takes its seats, actors declaim over the lyre and aulos, and the rows ring with laughter and applause. Each sound comes from its side of the screen and grows louder as you zoom in. Birds sing in spring, cicadas buzz in summer and the wind rises in winter. Storms bring rain, festivals bring cheering and the aulos, and workshops, quarries and mines fall quiet while the game is paused. A smelter's furnace keeps burning. Building, roads, demolition, trade, raids and disasters each have their own sound. In the battle window you hear the ranks march, volleys strike shields, bronze clash in close combat and soldiers fall, then a call for victory or defeat. To keep only these effects and the voices, choose **City sounds** in the game menu. All the sounds are made in `src/sounds.js` with the Web Audio API, so the game needs no sound files.

Build a **Pottery workshop** under **Industry** to see potters carrying painted amphorae. A fully staffed workshop earns 8 drachmas each season, rising to 16 with a connected market. Liguria doubles both. Select a workshop to make a craft for villas instead (see [Housing](#housing)). A damaged or disconnected workshop stops producing income and its potter leaves the road until service resumes.

## Trade routes

Select **Trade** beside **Ledger** on the resource bar, press **T** or choose **Trade → Trade routes**. Pick a partner on the chart or in the city selector. **Greece** enlarges the Aegean. When several colonies occupy a region, select its numbered marker to see them all.

Choose **Trade → Harbour** and build on a marked beach for 120 drachmas, 35 timber and 16 marble. Connect the harbour by road to the Agora to start trading. Each colony on a route needs one. A fully staffed harbour earns 20 drachmas per season before bonuses. A connected harbour keeps a galley at anchor off its jetty. The galley sails out on voyages and comes home, but stays at anchor in a storm. Quick start gives Kallipolis a harbour and a guarded warehouse.

After a successful shipment, ships visit every two seasons, rotating between trading partners and connected harbours. Choose **View harbour** in Trade routes to watch the arrival. Select a moored ship, click its trader on the pier or street, or choose **Meet** at the harbour. **Talk again** gives another line with an English translation. Sound follows the speaker setting. See [Trader voices](VOICES.md) for the historical text sources and the limits of the synthetic readings.

One-off trades establish lasting contacts. An automatic route qualifies after its first delivery and stops inviting visitors when you cancel it, unless you also traded directly or have another delivered route with that city. Visits pause when either port closes. They represent existing trade and leave your supplies, treasury and route goals unchanged.

- Buy or sell food, timber, marble, pottery and olives in lots of 10 between colonies. The buyer pays the seller directly. **Auto** checks each season you play either colony. Sellers keep one season of food and 20 each of timber and marble in reserve. Pottery and olives ship as soon as 10 are available.
- A fully staffed **Pottery workshop** produces 5 units of pottery per season. An **Olive grove** produces 5 units of olives alongside its food and oil income. Drought and the mistral reduce the olive harvest. The city can hold 100 pottery and 100 olives. Each connected storage yard adds 100 more of each. With a market, press **L** to buy or sell either good locally.
- **Carthage** buys both pottery and olives. Kition, Tyre, Sparta and Thebes buy pottery. Sardis, Memphis, Caere, Athens and Corinth buy olives. All still buy their usual food, timber or marble.
- Carthage, Memphis, Tyre, Caere, Athens, Sparta, Thebes and Corinth each offer two luxuries. Each luxury shipment holds four shares. **Auto** reorders that good when it runs out.
- Three crafts trade in lots of four shares. Corinth sells fine drinking cups for 60 drachmas, Kition sells filled oil flasks for 70 and Sardis sells glazed beads for 80. Kition buys cups for 32, Sardis buys flasks for 40 and Corinth buys beads for 48. You can top up a craft when you hold 4 shares or fewer, up to 8. Colonies trade crafts at the seller's export price. **Auto** buys a craft when it runs out, and sells one lot a season while keeping 4 shares at home. A manual sale can use the last lot. The offer warns you when that would cost a villa its noble status.
- Kition buys timber and sells copper and glass panes. Sardis buys food and sells gold and silver. Caere and Carthage supply tin. Carthage also sells ivory, Memphis sells limestone and papyrus, and Tyre sells cedar beams.
- Project supplies come in lots of 10 and keep indefinitely. **Auto** maintains 10 units before you choose a project. During construction it orders up to the remaining bill, including copper and tin for outstanding bronze. You can order manually at any time.
- Connect a **Trade warehouse** to store four kinds of luxury. Its two guards patrol the entrance and protect the building and its cargo during raids. Each kind in active storage adds 3 happiness, up to 12. Check **Stores** for supplies and time remaining.
- **Routes** lists recurring orders and delivery counts. You can stop a route from either colony. Trade pauses if a port loses service, the buyer lacks money or space, or the seller lacks supplies. A lighthouse protects an Ionian port in a storm.

Routes stay within the game where you created them. Campaign and Freeplay saves include all routes and stores.

## Mining and smelting

Choose **Industry → Iron mine** or **Copper mine**. Only the highlighted centres on the outer hills accept that mine. **Find site** jumps between deposits with room to build. Leave space for a road from the mine to the Agora. Quarries can use a wider range of rocky hillsides.

A fully staffed mine produces 12 ore per season. Cimmeria has an extra iron deposit and produces 16 iron ore per mine. Sicily has an extra copper deposit and produces 16 copper ore per mine. In Iberia, every staffed mine also earns 12 drachmas in Tartessian silver. **Tin is imported** from Caere or Carthage, or brought overland to a tin road depot in Liguria.

Build a **Smelter** along a connected road and select it to choose its output. A fully staffed smelter makes one batch each season. You can switch recipes or put the furnace on idle. Choose **Industry → Metals & mining** for stocks, recipes, suppliers and a shortcut to each furnace.

| Output | Inputs per batch |
| --- | --- |
| 5 iron | 10 iron ore and 4 timber |
| 5 copper | 10 copper ore and 4 timber |
| 5 bronze | 4 copper, 1 tin and 2 timber |

The city starts with 30 iron. Each hoplite costs 5 iron in addition to the usual timber and drachmas. The Agora holds 100 of each ore and finished metal. Each connected storage yard adds another 100 of each. To import supplies, connect a harbour and a trade warehouse to the Agora. A warehouse holds 100 of each specialist supply. Copper shares the city's metal stores.

## Chapter VI · The Age of Heroes

Press **M** or choose **Culture → Wonders** to preview all four projects. Finish the first five chapters, then pay 250 drachmas to reserve one site. Check the construction plans for the five stages and their bills. A dedicated wonder is permanent. Abandoning an unfinished site frees the plot but forfeits the fee and deliveries.

| Wonder | Site | Fastest build | Permanent benefit |
| --- | --- | --- | --- |
| Colossus of Helios | Coast, 6 × 6 | 7 years | 30% more harbour income and 5 extra happiness |
| Great Temple of Zeus | Open land, 7 × 7 | 6 years | Temples gain 2 favour each season and festivals cost half as much |
| Great Pharos | Coast, 6 × 6 | 6 years | 50% more harbour income and uninterrupted trade during sea storms |
| Great Library | Open land, 6 × 6 | 5 years | 25% more output from lumber yards, quarries, mines and smelters, rounded down |

Keep a road to the Agora and leave 30 citizens free for the fastest progress. Smaller crews work more slowly. Construction pauses during a raid or when the site loses road access. Supplies arrive gradually each season. **Prioritise deliveries** sends as much of the current stage's bill as possible. Materials delivered to the site stay there between seasons and when you save.

Select a supplier in the plans to open the trade chart. For the Colossus, start making bronze early. The casting stage consumes 150 bronze, or 30 ordinary batches. A storage yard lets you stockpile all 150 in advance. You can also deliver in smaller batches during construction.

After construction, choose **Hold dedication** with at least 500 citizens, 85% happiness, 100 food and three distinct trading partners. Each partner needs an open automatic route with at least one successful shipment. The celebration spends 100 food and activates the permanent benefit. Keep building after the festival or press **M** to revisit your city's legacy.

## Housing

Each level has four or five home designs. Move the housing tool over a plot to preview the design and level its current services will support. The same plot keeps its design at each level when you reload.

| Level | Residents | Additional requirement |
| --- | ---: | --- |
| Shanty | 4 | Road to the Agora |
| House | 8 | A sanctuary connected to the Agora and a fountain within 9 tiles |
| Townhouse | 12 | Market within 10 tiles |
| Villa | 14 | A connected theatre and one kind of luxury in a trade warehouse |
| Noble villa | 18 | Two kinds of luxury, one of them a craft, a physician within 9 tiles and a garden against one side of the house |

You start with eight citizens in two shanties. One working sanctuary serves the whole city, from a shrine upwards. If it loses its connection, homes revert to shanties until you restore access.

Each luxury shipment or craft batch contains four shares. Your city uses one share of each guarded kind per season. Each villa also uses a quarter share of the oldest guarded kind. Each noble villa uses half a share each of the oldest guarded craft and the oldest other guarded kind. Stores and the ledger mark these two goods **Nobles**. With one noble villa and one villa, a fresh shipment of the oldest kind lasts three seasons. Set routes to **Auto** to keep your households supplied.

The crafts are fine drinking cups, filled oil flasks and glazed beads. Select a **Pottery workshop** to choose one. Cups take 4 pottery, flasks take 2 pottery and 3 olives, and beads take 2 pottery and 1 copper. After the season's use, each working craft workshop makes one batch of 4 shares, in the order you built them. It makes a batch only when its stores hold 4 shares or fewer and a connected trade warehouse has room for the kind. A craft workshop makes no ordinary pottery and earns no local sales. One ordinary workshop and an olive grove can keep a cups workshop and a flasks workshop busy, so you can supply nobles without a harbour.

Cities that had noble villas before crafts keep them for four seasons on two imports. The villa panel counts down the seasons.

The requirements accumulate. Find the fountain, garden and physician under **Services**. A garden can serve several homes. A diagonal corner alone does not count.

## Temples and defence

Choose a **patron god** when you found Syracuse, a colony or a Freeplay city. The chooser shows the blessing at each stage. You can build sanctuaries only to your patron, and the choice is permanent. Quick start's Kallipolis honours Athena with a temple.

| Stage | Unlocks at | Footprint | Cost | Blessing |
| --- | --- | --- | --- | --- |
| Shrine | Founding | 2 × 2 | 60 drachmas, 10 timber, 15 marble | Half |
| Temple | 150 citizens | 4 × 4 | 160 drachmas, 22 timber, 40 marble | Full |
| Great temple | 400 citizens | 8 × 8 | 450 drachmas, 60 timber, 120 marble | One and a half |

Each stage stays unlocked if the population falls. Choose **Temples → Upgrade** and place the larger building beside a road. It can cover the old site or stand elsewhere. Blocked tiles turn red. The old sanctuary and its blessing stay until the new one is placed, and favour and any running festival carry over. Repair a ruined sanctuary before you upgrade it. One connected sanctuary of any stage lets homes grow beyond shanties.

| God | Influence | Temple blessing at normal favour |
| --- | --- | --- |
| Athena | Building | +4 timber and +3 marble per season |
| Poseidon | Seafaring | +6 food per fishing wharf and +10 drachmas per harbour per season |
| Demeter | Farming | +5 food per wheat farm per season |
| Apollo | Happiness | +8 happiness |
| Zeus | Protection | Regional disasters destroy 10% less of your stores and cost 5 less happiness |
| Hades | Mining | +4 ore per working mine per season, scaled by staffing and limited by storage |
| Hera | Families | Up to 2 more arrivals per season while the city has food, space and safety |
| Hermes | Trade | +6 drachmas for each cargo sold to a foreign city, by hand or on Auto. Transfers between your colonies earn nothing extra |

Favour starts at 60 and falls by 3 per season. A score of 80 doubles the blessing. Below 25 it becomes a penalty of the same size. Zeus can reduce a disaster's losses to nothing but never below. Cities saved before patrons keep their 4 × 4 temples to Athena, Poseidon, Demeter and Apollo and can build one to each of those gods.

Choose **Hold festival** to spend 300 drachmas and 100 food. The Great Temple of Zeus halves the cost. The festival restores the god's favour to 100, triples the connected sanctuary's blessing and gives the city 10 extra happiness for four seasons. Each city can host one festival at a time.

Each god has a [festival painting](ART.md#festivals-of-the-gods). Choose **Visit the Agora** to meet the crowd. Select guests or their speech bubbles to hear Greek greetings with translations and read their stories. Reopen the event from the objectives panel to see how long the celebration will last.

Build a barracks under **Defence** and connect it to recruit hoplites, peltasts and noble cavalry. Each barracks supports six recruits, subject to the population limit. Each **noble villa** can sponsor one rider, who uses a militia place, costs 400 drachmas and 10 iron, and contributes 12 defence in any region. Inspect a villa to check its rider. If the villa loses noble status or is destroyed, its rider leaves. Restoring the villa lets you recruit again. Automatic trade routes can renew expiring luxuries in time to keep riders on duty.

Defence resolves at the end of a raid season. **Close contest** means either side could win. When the band arrives, the game rolls a single modifier that raises or lowers militia strength by 1–10%. At equal strength each side has an even chance. The roll persists through saves and changes of city. The report shows the roll and adjusted strength. Tribute buys four years of peace, and the next demand increases by 50%, rounded up.

Choose **Watch the raid** to follow the battle in its own window, with a painted landscape for your region. Your city view stays in place. Use **Space** to pause, **1–3** to change speed or **City defence** to return to the decision screen. After the battle, the report opens automatically. A failed defence sends raiders into the city. They burn buildings, loot stores and take drachmas from the treasury. Select the Agora to check the treasury balance. The Agora itself can never burn down.

Each region has an illustrated raid screen. Look for red sails in Ionia, the slopes of Etna in Sicily, dusty coastal roads in Cyrenaica and snowy grasslands in Cimmeria. Thracian war bands raid the Propontis, Salyan hill tribes raid Liguria and Iberian warriors raid Iberia. The game pauses when the raiders arrive. If you pay tribute, the truce screen shows when peace ends.

Each band has distinct [close-combat and ranged figures](ART.md#regional-raiders-and-noble-cavalry). The Defence panel shows their numbers. During the two volleys, fallen fighters leave the field and the counts above the battle update. Only survivors take part in close combat. Paying tribute stops further casualties.

Each region has separate victory and defeat paintings. The report lists how many fighters took part, how many were lost and how many survived. It shows which losses occurred during the volleys. A hard-fought victory can cost militia. Lost recruits leave the roster and open places for replacements. The civilian population is counted separately.

The blue and red figures change poses as the groups meet. In large engagements, a miniature can represent several fighters. Only surviving raiders can enter the city after a defeat. Choose **Repair all** to restore damaged buildings. **Defence → View report** reopens the latest report, including the original losses after repairs.

## Controls and saves

- Drag to pan. Scroll or pinch to zoom. Use the minimap to travel.
- Press **Q** to rotate left or **E** to rotate right by 90°. The curved arrow buttons do the same. The minimap turns with the city and the red compass tip points north. [Compare the four views of Kallipolis](previews/rotation.png).
- Use the arrow keys or WASD to pan, H to return to the Agora, G to toggle the grid, U to hide or show the interface, and R for roads.
- Press Space to pause or resume. Keys 1, 2 and 3 select normal, double and quadruple speed.
- Right-click or press Escape to leave a tool. Use Command-Z or Ctrl-Z to undo recent construction.
- Select the gear to save a named snapshot, load a game or return to the main menu. Each campaign autosaves all its colonies together. A named save opens as a separate copy when loaded.
- Older games appear as **Classic**. They keep independent city dates, unrestricted founding and their original city-level snapshots. Restoring a Classic snapshot adds a copy to that game without any automatic orders.

Progress is stored in the current browser profile. Use the same browser and location for subsequent sessions. Moving the HTML file, changing origins, private browsing or clearing site data can make previous saves unavailable. Simulation time stops while menus are open or the page is hidden.

## Development

To work on the source, run `npm ci`, then `npm run build` after edits. The optional `npm start` serves the current source at [127.0.0.1](http://127.0.0.1:4173). This is a separate save location from the standalone file.

Run `npm test` for simulation tests, including all six chapters in each region. The browser checks use an isolated Chrome profile. Set `CHROME_PATH` if Chrome is installed in a nonstandard location. Run `npm run test:browser` and `node tests/features.mjs`. Run `npm run test:browser:all` to run every browser check in turn and list any that fail. Each pull request into `main` runs the build, `npm test` and every browser check through the **Test** GitHub Action in `.github/workflows/test.yml`. If a browser check fails there, its screenshots are attached to the run. To slow a browser check's CPU as on a slow runner, set `POLIS_THROTTLE`, for example `POLIS_THROTTLE=4 node tests/olympics.mjs`. The visual checks are in `tests/screens.mjs` and `tests/zoom.mjs`. Run `node tests/temples.mjs` to check all four temple bases against surrounding roads and verify selection at close zoom.

Run `node --test tests/rotation.test.mjs` to check the map coordinates, camera and artwork for every building at all four angles.

Run `node --test tests/fishing.test.mjs` to check that each fishing wharf's boat and each harbour's galley sail out to sea and back from every beach, and stay at their berths when the building is idle or a storm closes the sea.

Run `node tests/rotation.mjs` to check rotation, selection, road drawing, building placement, saves and touch controls in Chrome.

Run `node tests/festivals.mjs` to check all eight festival paintings, guest conversations, saved celebrations and phone layouts.

Run `node --test tests/patrons.test.mjs` to check the eight patrons, shrine costs, upgrade milestones, failed and covering upgrades, road loss, blessings at each stage, colony switching, saves and older cities. Run `node tests/patrons.mjs` to check the patron chooser, the Temples panel on a phone, upgrades and every sanctuary stage in four rotations.

Run `node tests/campaign.mjs` for the two modes, expansion through all seven regions, the shared calendar, game switching, saves and mobile layouts.

Run `node tests/ledger.mjs` to compare the ledger with a stocked city and check the responsive layout and regional animations. The battle tests also compare the casualty report with the saved roster.

Run `node tests/trade.mjs` to check the trade map, harbour construction, shipments and route persistence. Run `node tests/battle.mjs` to check both raid outcomes and `node tests/neighbourhood.mjs` to check citizen selection and housing changes on desktop and mobile.

Run `node tests/eclipse.mjs` to check the eclipse popup and reloads. `npm test` includes the rules in `tests/eclipse.test.mjs`.

Run `node tests/wonders.mjs` to check mine placement, smelter controls, imports, monument plans, saved construction, the dedication festival and phone layouts.

Run `node tests/regional.mjs` to check regional construction, the market, wharf or harbour each visitor needs, visitor selection, Etna, mobile layouts and saved cities.

Run `node tests/visits.mjs` to check the ships, harbour panels, translated lines and offline voice playback.

Run `node tests/olympics.mjs` to check the gymnasium, team selection, saved entries, results and rewards on desktop and mobile.

Run `node tests/raid-dialogs.mjs` to check raid alerts, cavalry recruitment, truces, all fourteen aftermath scenes and saved reports.

Run `node --test tests/notices.test.mjs` to check that a season with several events reports all of them in order of importance and records each one in the chronicle.

Run `node --test tests/regions.test.mjs` to check the Propontis, Liguria and Iberia: their bonuses, regional buildings, hazards and protection, their place in the campaign, and that the art for every region is bundled.
Run `node --test tests/crafts.test.mjs` to check pottery crafts: batches, scarce pottery and full stores, the noble rule and its grace period for older cities, villa use, and craft sales abroad and between colonies. Run `node tests/crafts.mjs` to choose a craft at a pottery workshop in Chrome, see a blocked batch and check the villa's advice on desktop and phone.

Run `node --test tests/saves.test.mjs` to check that the Load game menu splits games into Campaign, Freeplay and Classic tabs and groups freeplay and classic games by region.

Run `node tests/broken-saves.mjs` to check that a save the game cannot read is copied to `polis.cities.1.backup` before the next autosave, and that a bad current city falls back to a playable one. `tests/storage.test.mjs` checks how saves are read.

Run `node tests/disaster-dialogs.mjs` to check all seven regional disasters, earthquakes, rebuilding, reloads and overlapping events on desktop and phone.

Run `node --test tests/theatre.test.mjs` to check the yearly play schedule, the audience and theatregoers, the theatre's sounds, new 6 × 6 and saved 4 × 4 theatres, and the happiness and upkeep from plays. Run `node tests/theatre.mjs` to watch a play fill the theatre in Chrome and check the theatregoer panel.

Run `node tests/sounds.mjs` to check that the city sounds play without clipping, that building makes a sound and that the City sounds setting silences the ambience and that battles are heard and fall quiet when paused. `tests/sounds.test.mjs` checks how the soundscape follows the view, the seasons, pausing and the separate sounds of quarries, mines, smelters, the harbour, ships, farms and wildlife.

## Deploying to the web

You can host the game on Amazon CloudFront. The Terraform in [infra](infra/) creates a private S3 bucket and a CloudFront distribution in front of it. It can also give the game your own domain.

You need Terraform, the AWS CLI and AWS credentials. To deploy, run `npm run deploy`. The script builds the game, runs `npm test`, gzips `index.html` and runs `terraform apply`. It then prints the address. Add `-- --yes` to apply without asking, `-- --skip-tests` to skip the tests, or `-- --destroy` to remove everything. The script refuses to deploy uncommitted changes unless you add `-- --allow-dirty`, because the next push to `main` would replace them.

To use your own domain, copy `infra/terraform.tfvars.example` to `infra/terraform.tfvars` and set `domain_name` and `hosted_zone_id`. The domain must be in Route 53.

The game is on CloudFront's Free flat-rate plan, which never charges for overage. It allows 100 GB a month, about 2,800 full game loads. Beyond that, AWS may slow delivery, but it doesn't bill you. The plan needs an AWS WAF web ACL, which also blocks any IP address that makes more than 50 requests in 5 minutes. A game load is one request. To change the tier, set `pricing_plan_tier` in `infra/terraform.tfvars`, or set it to `null` for pay-as-you-go. `scripts/pricing-plan.sh` subscribes the distribution, because Terraform can't manage plans yet. `terraform destroy` cancels the plan first.

If a save can't be read, the game keeps a copy in the same browser under `polis.cities.1.backup` and tells you when you start playing. Every push to `main` deploys automatically through the **Deploy** GitHub Action in `.github/workflows/deploy.yml`. Changes to Markdown files, `previews/` and `unused-art/` don't trigger it. The Action builds the game, runs `npm test` and runs the same deploy script. It signs in to AWS through OIDC as the `polis-github-deploy` role, which is defined in `infra/ci/`. The repository variable `AWS_ROLE_ARN` holds the role's ARN, and no AWS keys are stored in GitHub. You can also run it by hand from the repository's **Actions** tab. Terraform state is kept in the S3 bucket `terraform-state-304707804854`, so local deploys and the Action share it. Use Terraform 1.6.5 locally to match the Action.

Saves are kept per address. Games saved in the standalone file or on `npm start` don't appear on the hosted copy.

## Art and historical inspiration

The [art prompts](ART.md) document the original illustrations in [assets](assets/). Fonts are Cinzel and Source Sans 3. Their licences are embedded in the HTML.

The silphium field represents a protected patch of wild plants. [Research on the silphium trade](https://www.mdpi.com/2571-9408/5/2/51) describes how the plant grew wild in Cyrenaica and became a valuable export for Cyrene.

Polis is historical fiction. The Cimmerian coast and its default city draw on the [Cimmerian Bosporus and Panticapaeum](https://www.iranicaonline.org/articles/black-sea/). The Greek physician’s office takes its name from the [iatreion](https://en.wiktionary.org/wiki/%CE%B9%CE%B1%CF%84%CF%81%CE%B5%CE%AF%CE%BF). Regional modifiers, raiding bands and divine blessings are game mechanics.
