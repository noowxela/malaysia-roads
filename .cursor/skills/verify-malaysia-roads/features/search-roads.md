# Search road names

The search box filters the list of named roads by road, garden or area name.

## Sub-features

- `search-match` a query narrows the list to matching roads.
- `search-open` clicking a result shows it on the map.
- `search-empty` a query with no match shows an empty state.

## How to get to it (user POV)

- Type in `搜路名、花园或地区，例如 Jalan Meru`.

## Driving it with verify-browser

Preconditions:

- The instance passed `doctor.sh`, and `verify-browser.mjs start` has run.

- **Search.** `node $B goto "$URL/"`, wait about 3 s, `node $B fill '#q' 'Jalan Meru'`. The list shows roads matching `Jalan Meru`.
- **Open.** click the first result button. The map moves to that road.
- **Empty.** `node $B fill '#q' 'zzzzqqq'`. No result buttons remain.
- **Proof.** screenshots and list text.

## Gotchas

- Search is debounced; wait for the list to update.
- Clearing the input restores the full list.
