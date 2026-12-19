# Three new regions: the Propontis, Liguria and Iberia

Status: the code is written and tested, but not committed. Each region stays hidden until Codex has painted its terrain and its selection card (see [For Codex](#for-codex)). Until then, the region borrows the art of an earlier region.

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

## For Codex

Please paint the three terrain paintings first. They unlock the regions. Use the prompt below once for each region, as an **edit of the existing terrain painting named in that region's block**. The game's build grid, beaches, quarries and mines are already mapped onto those shorelines, so the coast must stay where it is.

For each region, save:

* `assets/<region>.webp`: the terrain, 1536 × 1024. Use `propontis`, `liguria` and `iberia`.
* `assets/landscape-<region>.webp`: the selection card, 884 × 440. Paint it as a wide vista to match the other four cards (see "Region selection landscapes" in ART.md). Keep the same motif as the terrain block. The game needs this file before it will show the region.

Record the prompt in ART.md as usual.

### Prompt: terrain painting for a later colony

> Use case: stylized-concept, image edit. Asset type: wide terrain background for a premium modern isometric city-builder game. Edit the supplied reference painting. KEEP ITS COMPOSITION EXACTLY: the shoreline, every bay, inlet and headland, the water/land boundary, the beaches, and the positions of the rocky outcrops, cliffs and tree groves around the margins must stay pixel-aligned with the reference. Change only the surface: the colour of the sea, the kind of rock, the grass and the trees, as described below. A gorgeous, highly detailed digital matte painting seen from very high above at a steep 55 degree downward angle. Orthographic aerial strategy game view, absolutely NO sky or horizon. Landscape 3:2, 1536 × 1024, FULL BLEED to all edges.
> This is empty terrain on which a playable city will be placed later. Sea in the lower left with underwater reefs, little creamy white foam wavelets, rocks and glints and a thin beach, exactly where the reference has them. LAND covers the rest of the map, including the entire centre. A big, broad, uninterrupted LEVEL meadow for building a city: keep the middle of the land OPEN, EMPTY and flat. Small groves of trees and rocky crags only along the top and right margins, where the reference has them. Very important scale: zoomed far out, trees are TINY, each single tree only 1% of image width, room for 60 buildings.
> Bright warm sunlight from the upper left, thoughtfully art directed, atmospheric bounce light, vivid but tasteful colour, sparkling intricate details, painterly brushwork with precise believable textures, lavish handcrafted isometric game environment, beautifully crisp consistent scale edge to edge. No marked tiles or grid, NO roads, no paths, no buildings or ruins of any kind, no people, no ships, no UI, no text, no watermark, no vignette.
>
> **PROPONTIS** (reference: `assets/ionia.webp`). The Sea of Marmara near the mouth of the Bosporus in late spring. The sea is a deep cool green-blue, darker and less turquoise than the Aegean, with silver-grey ripples where a shoal of fish breaks the surface far out. Low grey-brown schist and sandstone outcrops at the water's edge in place of white limestone. The meadow is lush green Thracian grassland with patches of red poppies and pale yellow broom. The groves along the margins are dark umbrella pines, oaks and a few chestnuts, with slender cypresses. The crags at the top and right are rounded, wooded, grey-green hills, softer than the Aegean cliffs. Slightly hazy, humid morning light with a cool blue cast in the shadows.
>
> **LIGURIA** (reference: `assets/sicily.webp`). The coast near Massalia in early summer: a sheltered bay among white limestone calanques. The sea is a brilliant clear turquoise over white sand, deepening to sapphire. Replace all the dark volcanic basalt with dazzling white and pale grey limestone cliffs, scored and fissured. Remove the volcano and its smoke completely: the top right corner becomes a high, bare white limestone ridge with scrub. The meadow is silvery green garrigue grassland with purple lavender, yellow broom and pale stony patches. The groves along the margins are Aleppo pines leaning in the wind, holm oaks and rows of dark cypress. Clear, sharp, windswept light under a cloudless deep blue sky, crisp cool shadows.
>
> **IBERIA** (reference: `assets/cyrene.webp`). The Gulf of Roses near Emporion in high summer, with the far-off Pyrenees suggested only by the colour of the top-right rocks. The sea is a deep Mediterranean blue with green shallows over sandbars and a wide pale golden beach in the bay. Replace the sandstone mesas with warm ochre and rust-red rocky hills and low granite outcrops. Replace the palms with stone pines and umbrella pines. The meadow is dry golden grassland mixed with grey-green esparto grass in tufts, with olive-green patches of rosemary and mastic scrub. Hot, bright, dry afternoon-gold light, with warm violet shadows.

### Art still on loan

The regions are playable once the terrain and cards exist. Until the following art is painted, the game lends the art named in brackets. Each item is listed with its file name, size and where it's used.

* **Regional buildings**, 3 × 3 isometric sprites to match the outpost and stoa, each with a back view (`back-<name>`):
  * `lookout`: a tall timber tuna watchtower on a stone base, with a ladder, a lookout platform, nets drying and jars of salted fish. (Steppe trading post.)
  * `depot`: a walled trading yard with mules, packs, stacked tin ingots and a scale. (Steppe trading post.)
  * `ropewalk`: a long, low open shed on posts, with coils of rope and bundles of esparto. (Poets' stoa.)
* **Visitor portraits**, cut-outs like `scythian` and `breeder`:
  * `thracian`: a Thracian horse trader in a fox-skin cap and patterned cloak. (Merchant.)
  * `celt`: a Celtic trader with a torc and a checked cloak, carrying a tin ingot. (Scythian trader.)
  * `tartessian`: a Tartessian merchant in a fine white tunic, carrying a silver bar. (Merchant.)
* **Raider portraits** `raider4`, `raider5` and `raider6`, plus a new row on the battle rank sheets for each band:
  * Thracian peltasts with crescent shields and javelins. (Etna hill clans' portrait, Steppe Riders' and Maeander Reavers' ranks.)
  * Salyan hill warriors with axes and slings. (Etna hill clans.)
  * Iberian warriors with round shields and curved falcata swords. (Steppe Riders' portrait, Red Dune Raiders' ranks.)
* **Event strips** in each region's colours: `raid-<region>` and `disaster-<region>` (1320 × 439), and `field-<region>` (884 × 441). The disasters show fever on the quays, the mistral stripping olive groves, and Punic galleys across a bay. Add a fifth to seventh row to `raidVictory` and `raidLoss`. (The art of the region each one follows.)
* **Sea chart.** `mediterranean.webp` stops at Sardinia, so Massalia and Emporion are pinned at its western edge. A wider chart that shows Gaul and Spain would let their pins sit on the true coast.

When new raider ranks or report rows arrive, Claude will update `raiderModels` in `src/battle-art.js` and `sceneRows` in `src/raid-ui.js`, and restore the full uniqueness check in `tests/raids.test.mjs`.
