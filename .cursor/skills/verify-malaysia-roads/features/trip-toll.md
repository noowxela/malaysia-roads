# Trip toll calculator

The `算过路费` tab takes a start and an end, finds a route in the browser, draws it and adds up the tolls on it.

## Sub-features

- `trip-type` typing a Malay, English or Chinese place name suggests places; choosing both ends shows the total.
- `trip-map` clicking the map fills the missing start or end.
- `trip-swap` `对调，算回程` gives the return trip, which can cost a different amount.
- `trip-link` the address keeps the trip, so a reload shows the same result.

## How to get to it (user POV)

- Choose the `算过路费` tab, or open an address that starts with `#trip`.

## Driving it with verify-browser

Preconditions:

- The instance passed `doctor.sh`, and `verify-browser.mjs start` has run.

- **Open.** `node $B click '#t-trip'`. `#tout` asks for two places once `route.txt` has loaded.
- **Start.** `node $B click '#ta'`, `node $B fill '#ta' 'kl'`, `node $B press Enter`. `#ta` shows `Kuala Lumpur 吉隆坡`.
- **End.** `node $B fill '#tb' '槟城'`, `node $B press Enter`. `#tout` shows `RM41.25` with Jalan Duta → Juru and the Penang Bridge.
- **Swap.** `node $B click '#tsw'`. The total changes to `RM35.51`; the bridge is free in that direction.
- **Proof.** `node $B text '#tout'` and a screenshot with the yellow route.

## Gotchas

- `route.txt` (about 2.5 MB) loads on the first visit to the tab, not with the page.
- Once both ends are set, map clicks do nothing until `清掉重选` or a field is focused.
- Peninsular Malaysia, Sarawak and Sabah are not joined by road; such trips show a message instead of a total.
