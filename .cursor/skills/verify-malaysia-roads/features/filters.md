# State, district, type and sort filters

Filters narrow the road list by state, district, road type and sort order.

## Sub-features

- `filter-state` choosing a state filters the list and enables `县`.
- `filter-district` choosing a district narrows further.
- `filter-type` filters by road type.
- `filter-sort` changes ordering.

## How to get to it (user POV)

- Use the `州属`, `县`, `种类`, `排序` dropdowns above the list.

## Driving it with verify-browser

Preconditions:

- The instance passed `doctor.sh`, and `verify-browser.mjs start` has run.

- **State.** `node $B eval` to read options, then `node $B select '#fw' '<value>'`. `#fd` becomes enabled and results belong to that state.
- **District.** `node $B select '#fd' '<value>'`.
- **Proof.** `node $B aria` showing select values and the first results.

## Gotchas

- `#fd` is disabled until a state is chosen.
- Option values are codes; read them with `node $B eval '[...document.querySelector("#fw").options].map(o=>[o.value,o.text])'`.
