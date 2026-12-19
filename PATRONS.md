# Patron deities — handoff to Claude

The artwork is ready. The patron choice, new gods, tier progression and larger footprints still need gameplay and UI work. See the [roster and benefits](previews/patron-roster.png), [scale study with walkers](previews/patron-scale.png) and [original founding concept](previews/patron-temples.png). Use the individual WebPs in the game. The previews include illustrative text and are for reference only.

## Founding and housing

Let players choose one patron for each new city, including Syracuse, new colonies and Freeplay. Show the blessing before they confirm. Only offer that patron’s sanctuaries in that city. Keep Quick Start’s existing Athena temple. Show the patron, current blessing, favour, next upgrade, space needed and festival action in Temples. Reuse the same benefit text in the chooser, inspection panel and guide. Show the actual numbers when the balance is set, including any conditions.

One connected sanctuary should serve the whole city. The existing housing check in `src/game.js` gates every upgrade above shanties. Count a working shrine from founding so players can grow to the next milestone. Keep the first shrine affordable alongside the first harbour and granary. Preserve the existing noble consumption of two luxuries and same-season Auto deliveries.

The following milestones and footprints are proposals for playtesting. Unlock each tier permanently when the city first reaches the milestone. Avoid automatic downgrades when the population falls.

| Stage | Available from | Occupied tiles | Sprite width at 1× |
| --- | --- | --- | --- |
| Shrine | Founding | 2 × 2 | 64 px |
| Small temple | 150 citizens | 4 × 4 | 128 px |
| Great temple | 400 citizens | 8 × 8 | 256 px |
| Theatre | Existing unlock | 6 × 6 | 192 px |

A centred upgrade would cover the road serving the previous temple. Let players position a larger footprint with one entrance edge on the same road or move to another valid plot. Highlight blocked tiles. Keep the old sanctuary and blessing until placement succeeds. Never remove roads, buildings or stock on a failed preview. Carry favour and a running festival across the upgrade. Count the blessing once. If tiers also gate housing, check the Civic Life goal before requiring a great temple for noble villas.

## Art and blessings

All keys below omit `.webp`. For each lowercase ID use `patron-{id}` for the gold emblem, `shrine-{id}` for the shrine, `greatTemple-{id}` for the great temple and `festival-{id}` for the 1350 × 450 banner. Prefix each building key with `back-` for its reverse. All 64 images are embedded by the existing build. No additional dependencies or network requests are needed.

| ID | Small temple key | Influence | Normal blessing or proposed effect |
| --- | --- | --- | --- |
| athena | hall | Building | 4 timber and 3 marble per season |
| poseidon | poseidon2 | Seafaring | 6 food per fishing wharf and 10 drachmas per harbour per season |
| demeter | demeter | Farming | 5 extra food per wheat farm per season |
| apollo | apollo | Happiness | 8 happiness |
| zeus | temple-zeus | Protection | Proposed reduction in food or treasury losses from regional disasters. Keep regional defences useful. |
| hades | temple-hades | Mining | Proposed extra iron and copper ore from working mines, subject to staffing and storage. |
| hera | temple-hera | Families | Proposed extra arrivals when growth is positive and there is food and space. |
| hermes | temple-hermes | Trade | Proposed extra drachmas on completed foreign exports. Apply to manual and automatic sales, excluding transfers between colonies. |

The first four effects already exist. Claude should balance the other four, tier benefits, costs and festival multipliers. Check low favour, double blessings and festivals. Cap reductions so a disaster cannot turn into a windfall. The new banners show Zeus after a storm, miners honouring Hades, a wedding for Hera and merchants greeting one another for Hermes. Add the corresponding entries in `src/festivals.js`, festival dialogue, colours, attendants in `src/people.js` and recorded lines as required by AGENTS.md. Test the Temples panel and festival reports on a phone.

## Scale, rotation and old saves

- Keep deity IDs separate from image keys. The Agora uses `agora`. The sprite `hall` depicts Athena. Reuse `facing()` in `src/view.js` for the mirrored quarter turns. Add `greatTemple-apollo` to `facesRight` alongside `apollo`. The Apollo shrine faces left. The other new sprites use the default orientation. No separate side paintings are needed.
- Make `size(b)` aware of tier and legacy footprints. Use that same size for construction plans, cells, road access, centres, hit testing, overlays, shadows, drawing, undo and repairs. Check direct reads of `buildings[type].n`. In `src/render.js` replace the fixed temple width with `size(b) * 2 * DX` and keep the base at `DY / (2 * DX)`. The precincts include paving. Check each plinth against roads on all sides at full zoom.
- Existing theatres occupy 4 × 4. Preserve their plots on load. For new 6 × 6 theatres use the existing front, side and back images with the original seating coordinates. The study uses a base of 0.22. In `audience()` use `ah = 17 * img.width / o.w` so actors match the 17-pixel walkers at any scale. In `theatreMix()` replace the fixed 1.5 centre offsets with the actual footprint centre.
- Preserve `polis.cities.1`, Classic mode and the existing save format. Default missing fields on load. Treat old temples as 4 × 4 small temples. Keep older multi-god cities playable with their existing temples, gifts and festivals. Do not silently pick a patron or delete buildings. Distinguish legacy theatres from newly placed ones.
- Add simulation and browser coverage for all eight choices, switching colonies, saves, failed upgrades, road loss, reconnection, blessing changes, festivals, theatre audiences and four rotations. Play all six chapters in each region. Update README.md and `src/guide.js` with the final numbers. Follow AGENTS.md for builds, voices and tests.
