# Two-season construction

The [front views](previews/building-construction.png) and [four rotations](previews/building-rotations.png) show the four buildings that share the construction timer with the Large Barracks and [theatre](THEATRE-CONSTRUCTION.md).

Keep each building's existing footprint, bottom anchor and orientation. Append `Foundations` or `Scaffold` to the oriented image key. Keep the flip flag. Use the original key on completion. Each harbour stage keeps the existing shoreline offset. The jetty piles need transparent water gaps.

| Building | Base views | Available after completion |
| --- | --- | --- |
| Gymnasium | gymnasium, side-gymnasium, back-gymnasium | Athletics, training and Olympic entry |
| Council house | council, back-council | The policy chooser and policy effects. Reserve the single council site immediately. |
| Harbour | harbour, back-harbour | Harbour goals, income, galleys, traders, escorts and trade routes in both active and dormant colonies |
| Shipyard | shipyard, back-shipyard | Orders and vessel production. Keep vessel progress separate from building work. |

A site reserves its plot immediately. Only active, connected, undamaged sites advance. Use `sim.connected` for road access and `sim.live` for completed services. Saved buildings with no `buildLeft` remain complete. A shipyard’s vessel order keeps its own progress.
