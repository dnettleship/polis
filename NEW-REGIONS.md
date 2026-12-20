# Three new regions: the Propontis, Liguria and Iberia

All three regions are visible. The expanded chart and regional art are in place. The battle ranks and result scenes still use stand-ins pending [integration](#battle-sheets-for-claude).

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

* `src/world.js` adds the three regions after Cimmeria. Their order keeps the seeds of existing saves, raids and Olympic rotations. Each region names the region it follows in `like`, and copies its land outline, coast, hills and beaches. `playable(id)` hides a later region until `ART[id]` and `ART['landscape-'+id]` are both bundled. `lendArt` fills missing raid, disaster, battlefield, raider, visitor and building art from earlier regions. `main.js` calls it at start-up.
* `src/regional.js` adds the tuna lookout, tin road depot and esparto ropewalk, and their seasonal stories.
* `src/game.js` adds the bonuses, the three hazards and the three raiding bands. A region can now set the resource its disaster takes (`loss`). `src/metals.js` adds the depot's tin. `src/trade.js` stops trade during a blockade.
* `src/campaign.js` adds the three milestones. The journey lists only coasts with art, plus any coast already settled. `campaign-ui.js` and the region chooser follow it, and no longer assume four regions.
* The other changes add entries to existing tables: disaster and raid text, stand-in battle models, visitor portraits, workers, sea-chart pins and lanes, coastal scenery, and the mistral's weather effect.
* Tests: new `tests/regions.test.mjs`. Existing tests now cover seven regions, accept stand-in art, and skip unpainted regions in the browser (`bundled()` in `tests/browser.mjs`).
* README and `src/guide.js` describe all seven regions.

Saves need no new fields. No game state changed.

## Artwork and integration

All three regions have terrain, selection cards, front and back building views, visitors, raider portraits, raid warnings, disaster illustrations and battlefields. See [ART.md](ART.md) for the prompts. The sea chart now reaches eastern Iberia. Its western edge is x = −512 in the original chart coordinates.

### Battle sheets for Claude

The four new sheets use the same row order from top to bottom. The Propontis comes first, then Liguria, then Iberia. The original four regions keep their existing sheets. The new sheets are bundled separately so the current renderer can still crop the original sheets correctly.

* `regionalMelee.webp` and `regionalRanged.webp` are 1984 × 1152 with four columns and three rows. Each cell is 496 × 384. The figures face right. Use x = 248 and y = 376 within a cell as the starting foot anchor. The poses show a run, a strike or throw, a crouch and a wind-up. Wire these into `src/battle-art.js` and restore the uniqueness check across all 14 models in `tests/raids.test.mjs`.
* `regionalVictory.webp` and `regionalLoss.webp` are 1448 × 1086. Each scene is 1448 × 362. Use three rows for these sheets in `src/raid-ui.js` and the aftermath styling. Keep four rows for the original sheets.

### Browser checks for Claude

With all seven regions visible, `tests/campaign.mjs` expects three locked coasts when there are six. The title table in `tests/disaster-dialogs.mjs` and the report row list in `tests/raid-dialogs.mjs` cover only the original four regions. In `tests/regional.mjs`, visitors need a fishing wharf in the Propontis, a market in Liguria and a harbour in Iberia before the guest action appears.
