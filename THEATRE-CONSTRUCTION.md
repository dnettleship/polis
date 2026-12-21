# Theatre construction

The theatre and Large Barracks use the same two-season construction timer. See the [in-game views](previews/theatre-work.png) and [art prompts](ART.md#theatre-construction).

New theatres reserve 6 × 6 tiles and start with 36 seconds of work at normal speed. Only connected, undamaged sites in the active city advance. The save stores the time left in `buildLeft`. Older theatres without the field stay complete and keep their original footprint.

In `src/game.js`, `analyse` keeps working sites in `constructionSites` and operational buildings in `live`. Use `connected` for road access. Completion enables jobs, housing and local benefits. The theatre joins the next annual show on `firstShowTurn` so an existing performance keeps its audience and upkeep.

## Sprite keys

| View | First season | Second season | Complete |
| --- | --- | --- | --- |
| Front | theatreFoundations | theatreScaffold | theatre |
| Side | side-theatreFoundations | side-theatreScaffold | side-theatre |
| Rear | back-theatreFoundations | back-theatreScaffold | back-theatre |
| Other side | Mirror the side | Mirror the side | Mirror the side |

The game places the mason and carpenter by their feet, measured as fractions from the top left of the trimmed sprite. Mirror both workers with the painting.

| View | Mason | Carpenter |
| --- | --- | --- |
| Front, both stages | 0.37, 0.76 | 0.52, 0.70 |
| Side, both stages | 0.345, 0.655 | 0.475, 0.56 |
| Rear foundations | 0.43, 0.56 | 0.575, 0.49 |
| Rear scaffolding | 0.43, 0.37 | 0.55, 0.35 |
