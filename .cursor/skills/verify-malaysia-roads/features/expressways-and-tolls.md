# Expressways, tolls and map toggles

The `大道和收费` tab lists expressways with start, end, toll plazas and toll prices. Map toggles show or hide toll plazas and endpoints.

## Sub-features

- `tab-toll` opens `大道和收费`.
- `toggle-toll` toggles `收费站`.
- `toggle-ends` toggles `起点终点`.
- `zoom-all` `全马` fits the whole country.

## How to get to it (user POV)

- Choose the `大道和收费` tab.
- Use `收费站`, `起点终点`, `全马`, `+`, `−` on the map.

## Driving it with verify-browser

Preconditions:

- The instance passed `doctor.sh`, and `verify-browser.mjs start` has run.

- **Tab.** `node $B click '#t-toll'`. `#t-toll` has `aria-selected=true` and expressways are listed.
- **Toggle.** `node $B click '#ztol'`. `aria-pressed` flips.
- **Proof.** `node $B aria` and screenshots.

## Gotchas

- Toggles are visual on the map; keep screenshots.
