# Luxury crafts for noble villas

Design brief for Claude. These are proposed rules and starting values for playtesting. The game has not changed.

## What the player can do

Supply noble villas from your own workshops, buy finished goods abroad or combine the two. Sell spare batches through the harbour. You can support nobles in every region without a harbour or imported ingredients.

For example, keep one pottery workshop making ordinary pots. Set a second to make drinking cups and a third to make oil flasks. Connect an olive grove and a trade warehouse. Once both batches arrive, a villa with a physician and an adjoining garden can become a noble villa. If you prefer to keep the third workshop making pots, buy the flasks from Kition instead.

## Three new goods

Add a choice of craft to each pottery workshop. Keep ordinary pottery as the default. Use the existing workshop building and show the selected craft when you inspect it.

| Craft | Inputs for four shares | Buy from | Sell to | Buy / sell in drachmas per batch |
| --- | --- | --- | --- | ---: |
| Fine drinking cups | 4 pottery | Corinth | Kition | 60 / 32 |
| Filled oil flasks | 2 pottery and 3 olives | Kition | Sardis | 70 / 40 |
| Glazed beads | 2 pottery and 1 copper | Sardis | Corinth | 80 / 48 |

Give each good its own identity in stores. Filled oil flasks contain ordinary olive oil in fine ceramic vessels. Keep Corinthian scented oil, Athenian painted vases and all other existing imports distinct. Use the bundled sprite keys `cups` for fine drinking cups, `flasks` for filled oil flasks and `beads` for glazed beads. Pass each key to `img()` and show the full product name alongside it.

### Production

- A workshop making luxuries gives up its ordinary pottery output and local sales. Keep its jobs and road requirements. Changing its craft affects the next season and leaves finished stock alone.
- After ordinary production, wonder deliveries and household consumption, let each working craft workshop make at most one batch. Resolve competing workshops in saved building order. Deduct ingredients only when the whole batch fits. Show the missing ingredient or storage limit when production stops.
- Store shares in the existing luxury inventory. Each new kind can hold eight shares and takes one of the four slots per connected warehouse. Top up only at four shares or fewer. Keep the existing guard, raid and happiness rules. Topping up a kind preserves its place in the queue.

## Noble households

Keep the existing services, garden and population limits. Any one guarded luxury still qualifies a home for villa status. **Noble villas need two different guarded luxuries, including at least one of the three new crafts.** Imported crafts count equally. Two batches of cups count as one kind.

Keep the city’s demand of one share per guarded kind each season. For noble demand, choose the oldest guarded craft and the oldest other guarded luxury. Each noble villa uses an extra half share of each selected good. Use the same pair for the ledger, consumption and household inspection.

If the last craft runs out, show “Supply fine drinking cups, filled oil flasks or glazed beads.” If only one kind remains and it is a craft, show “Supply a second kind of luxury.” Check status after production, damage and automatic deliveries, before releasing cavalry. A replacement that arrives in time keeps the rider.

For existing saves, give cities that already have noble villas four seasons under the old two-kind rule. Determine eligibility using the old housing conditions before applying the new rule. Save the expiry turn once per city and show the countdown in the villa panel. Mark new and ineligible cities as having no grace period. Reloading must never restart it. Keep Classic saves and the current storage key.

## Trade and controls

- Offer four-share lots in both directions, including between player colonies. For colony transfers use the seller’s listed export price, debit the buyer and credit the seller. Check both ports, funds, guarded stock and space before moving goods or drachmas.
- Auto buys when a kind runs out, after local production. Auto sells at most one batch per route per season and leaves at least four shares at home. Recheck balances after each transaction. A manual sale may use the last batch. Warn before a sale that would cost noble status and update cavalry immediately afterwards.
- Show shares, seasonal use and seasons left in Stores and the ledger. Label the two goods used by nobles. Show the lot size and price beside Buy and Sell. Keep ordinary ten-unit trades separate.

## Implementation and checks

Claude should update production, housing and seasonal order in `src/game.js`, route handling in `src/trade.js`, and the workshop, housing, trade and ledger views. Update `src/guide.js` and `README.md` together.

| Check | Expected result |
| --- | --- |
| Local production without a harbour | One ordinary workshop and one grove supply the cups and flasks example. Two noble villas use two shares of each per season. |
| Scarce inputs or full stores | Two workshops competing for the last four pots make one batch. A blocked workshop spends nothing and earns no ordinary sales income. |
| Housing and cavalry | Two old imports alone stop at villa after grace. A craft plus either import qualifies. A third, newer craft still counts when two older imports occupy the first slots. Same-season replenishment keeps the rider. |
| Trade and saves | Check each good in both directions, failed sales, storm closures, automatic reserves, colony balances, fractional shares and a Classic save reloaded during grace. |
| Browser play-through | Choose a craft, inspect a blocked batch, reach noble status, sell surplus, stop production and replace it with an automatic import. Check the ledger against actual consumption. |

Extend the housing, trade and ledger simulation tests and the noble-city, trade and ledger browser checks. Run the build, simulation suite and affected browser checks. Check the live panels at narrow and wide widths. Playtest the proposed prices against ordinary pottery sales and check whether a city can afford to keep its first noble villa.
