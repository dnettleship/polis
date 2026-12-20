# Three new regions: the Propontis, Liguria and Iberia

All three regions are playable with their own art throughout: terrain, cards, buildings, visitors, raiders, battle ranks, raid and disaster scenes, and the extended sea chart.

## Outline

Syracuse's campaign moves on from the Black Sea to the far west. All three colonies were founded by Greeks between about 667 and 575 BC, within the game's span.

| | Propontis | Liguria | Iberia |
| --- | --- | --- | --- |
| Default city | Byzantion (Megarians, about 667 BC) | Massalia (Phocaeans, about 600 BC) | Emporion (Phocaeans from Massalia, about 575 BC) |
| Sea | Sea of Marmara | Ligurian Sea | Iberian Sea |
| Campaign milestone | Syracuse reaches 500 citizens | 600 citizens | 700 citizens |
| Standing bonus | Tuna shoals double every fishing wharf's catch to 32 food. Each wharf also sells 10 drachmas of salt fish. | Celtic buyers double pottery and olive oil sales. | Tartessian silver: each staffed iron or copper mine earns 12 drachmas. |
| Regional building | **Tuna lookout** (Food, 3 × 3). 10 drachmas a season plus 6 for each of the first three connected fishing wharves. The autumn tuna run adds 16 food. | **Tin road depot** (Trade, 3 × 3). Delivers 3 tin and 8 drachmas a season. The tin needs a trade warehouse. | **Esparto ropewalk** (Trade, 3 × 3). 12 drachmas a season plus 10 for each of the first two connected harbours. |
| Visitor | Thracian horse trader at a fishing wharf | Celtic tin trader at a market | Tartessian silver merchant at a harbour |
| Hazard | **Ship fever.** Half the workforce stays at home for two seasons. It costs 30% of the treasury. | **Mistral.** Wheat and olive yields fall by half for two seasons. It costs 30% of stored food. | **Punic blockade.** Harbours earn nothing and trade routes stop for two seasons. It costs 30% of the treasury. |
| Protection | Two physicians | Three sacred groves (cypress windbreaks) | Two barracks (crews for guard ships) |
| Raiders | Thracian War Bands. They take food. Your peltasts fight them best. | Salyan Hill Tribes (axes). They take drachmas. | Iberian Warriors (falcata swords). They take marble. |
| Lends its layout from | Ionia | Sicily | Cyrenaica |

**Why these three.** Byzantion controls the straits on the way to Cimmeria, and the autumn tuna run through the Bosporus made it rich. Massalia traded wine and oil to the Celts and Ligurians for tin brought down the Rhône. The mistral is the region's famous north wind, and Provence still plants cypress rows against it. Emporion traded with Tartessos, whose silver the Greeks prized. It also faced Carthaginian rivals at sea, which led to the Battle of Alalia in about 540 BC. Strabo describes the esparto plain near Emporion.

**Balance.** In the scripted play-through in `tests/game.test.mjs`, each new region reaches its wonder in about the same time as the old ones: Propontis at turn 130, Liguria at 110 and Iberia at 127, against Ionia's 129. The script builds one regional building, plus a fishing wharf and a second physician in the Propontis and a second mine in Iberia, as a player there would.

## Code changes

* `src/world.js` adds the three regions after Cimmeria. Their order keeps the seeds of existing saves, raids and Olympic rotations. Each region names the region it follows in `like`, and copies its land outline, coast, hills and beaches.
* `src/regional.js` adds the tuna lookout, tin road depot and esparto ropewalk, and their seasonal stories.
* `src/game.js` adds the bonuses, the three hazards and the three raiding bands. A region can now set the resource its disaster takes (`loss`). `src/metals.js` adds the depot's tin. `src/trade.js` stops trade during a blockade.
* `src/campaign.js` adds the three milestones to `expansion`. `campaign-ui.js` and the region chooser list all seven regions and no longer assume four.
* `src/battle-art.js` reads the later raiders from `regionalMelee` and `regionalRanged`. `src/raid-ui.js` takes their aftermath scenes from the three-row `regionalVictory` and `regionalLoss` sheets.
* `src/city-ui.js` offers to build the market, fishing wharf or harbour that a visitor needs, as it already did for the Cimmerian market.
* The other changes add entries to existing tables: disaster and raid text, visitor portraits, workers, sea-chart pins and lanes, coastal scenery, and the mistral's weather effect.
* Tests: new `tests/regions.test.mjs`, which also checks that every region's art is bundled. Existing simulation and browser tests cover all seven regions, including the uniqueness of all 14 raider models.
* README and `src/guide.js` describe all seven regions.

Saves need no new fields. No game state changed.

## Artwork and integration

All three regions have terrain, selection cards, front and back building views, visitors, raider portraits, raid warnings, disaster illustrations and battlefields. See [ART.md](ART.md) for the prompts. The sea chart now reaches eastern Iberia. Its western edge is x = −512 in the original chart coordinates. On a narrow chart, the ports show their names only. Athens's name sits a little east of its pin so that it stays clear of Corinth.

### Battle sheets

The four battle sheets use the same row order from top to bottom: the Propontis, Liguria, then Iberia. The original four regions keep their existing sheets.

* `regionalMelee.webp` and `regionalRanged.webp` are 1984 × 1152, with cells of 496 × 384. The figures face right. The columns show a run, a strike or throw, a crouch and a wind-up. The game orders them by pose. Close-combat raiders run with the plain and raised-blade frames, guard in the crouch and lunge to strike. Skirmishers run, throw, crouch, and thrust with the wind-up in close combat. Each foot anchor is the centre of the figure's lower legs on the ground line.
* `regionalVictory.webp` and `regionalLoss.webp` are 1448 × 1086, with three scenes of 1448 × 362. The aftermath view crops three rows from these sheets and four from the original ones.
