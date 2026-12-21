// Single-tile decorations. They need no workers, and none needs a road.
// Their benefits are small and capped, so they never replace a service.
// `w` is the drawn width beside a 17-pixel citizen, and `base` lifts each
// painting so its foot sits on the tile.
const d=(name,cost,w,base,effect,info,extra={})=>({name,cost,w,base,effect,info,...extra})
export const decorations={
  decorAltar:d('Wayside altar',{coins:15,stone:2},12,.13,'altar','A small altar where passers-by leave offerings. Every two altars slow the loss of favour by 1 a season, up to 2.'),
  decorWell:d('Well',{coins:18,stone:3},16,.15,'well','Water for homes within 3 tiles. Well water alone lets a shanty grow to a house but no further.'),
  decorFruitStall:d('Fruit stall',{coins:16,wood:2},17,.13,'stall','A stall of figs and grapes. Each earns 2 drachmas a season, up to five stalls.'),
  decorOliveBench:d('Olive tree and bench',{coins:10},20,.13,'pleasant','A shady seat. Pleasant corners near homes add up to 4 happiness across the city.'),
  decorAmphorae:d('Amphorae',{coins:6},12,.14,null,'Painted storage jars. Purely decorative.'),
  decorFruitBaskets:d('Fruit baskets',{coins:5},11,.16,null,'Baskets of grapes and figs. Purely decorative.'),
  decorLogs:d('Timber and rope',{coins:4,wood:2},15,.16,null,'Stacked logs and coiled rope. Purely decorative.'),
  decorHaystack:d('Haystack',{coins:4},15,.14,null,'A stack of hay and a fork. Purely decorative.'),
  decorCypress:d('Cypress tree',{coins:8},13,.1,'pleasant','A slender cypress. Pleasant corners near homes add up to 4 happiness across the city.'),
  decorPergola:d('Vine pergola',{coins:12,wood:2},20,.13,'pleasant','A shaded walk under the vines. Pleasant corners near homes add up to 4 happiness across the city.'),
  decorFlowers:d('Flower pot',{coins:5},9,.12,'pleasant','Geraniums in a painted pot. Pleasant corners near homes add up to 4 happiness across the city.'),
  decorPool:d('Ornamental pool',{coins:20,stone:4},22,.17,'pleasant','A still pool with a key border. Pleasant corners near homes add up to 4 happiness across the city.'),
  decorBrazier:d('Bronze brazier',{coins:12},10,.1,null,'A burning brazier on a tripod. Purely decorative.'),
  decorHelmet:d('Hoplite helmet monument',{coins:25,stone:3},14,.12,'monument','Honours the militia. Each monument or banner adds 1 happiness, up to 3.',{unlock:100}),
  decorTrough:d('Water trough',{coins:8,stone:2},17,.17,null,'A stone trough for animals. Purely decorative.'),
  decorBanner:d('City banner',{coins:10,wood:1},11,.08,'monument','The city’s colours. Each monument or banner adds 1 happiness, up to 3.')
}
export const isDecor=type=>Object.hasOwn(decorations,type)
export const decorLimits={pleasant:4,monument:3,stalls:5,stallCoins:2,altarSlow:2,wellRadius:3,pleasantRadius:3}
