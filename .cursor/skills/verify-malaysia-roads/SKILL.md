---
name: verify-malaysia-roads
description: "Drives the 马来西亚路名 static road-name map (malaysia-roads) in headless Chrome: search, state/district filters, the 路名 and 大道和收费 tabs, and map toggles. Use after changing anything under public/ to prove the page still loads and responds."
---

# Verify malaysia-roads

Primary surface: a static browser page served from `public/` (no build, no backend). A map plus a list of 161,913 named roads and 35 expressways with tolls.

Serve `public/` on the verification port. Do not drive port 8000 or a deployed site.

Read [features/README.md](features/README.md) before driving. One convenient control is not proof of the other entry points listed there.

## Launch

From the repo root, on a fresh run directory:

```bash
export VERIFY_RUN=/tmp/verify-malaysia-roads VERIFY_EVIDENCE=/tmp/verify-malaysia-roads-evidence
rm -rf "$VERIFY_RUN"
.cursor/skills/verify-malaysia-roads/launch.sh 4823        # optional port argument; default 4823
```

No build step. `launch.sh` runs `python3 -m http.server` on `public/`.

`launch.sh` refuses a port that is already taken, records the server pid in `$VERIFY_RUN/server.pid`, the URL in `$VERIFY_RUN/url`, and waits until the URL answers. Ready means HTTP 200 from `/`; Doctor then checks it is this app.

## Doctor

```bash
.cursor/skills/verify-malaysia-roads/doctor.sh
```

Read-only. Exits 0 only when the recorded server pid is alive, `$VERIFY_RUN/url` returns HTTP 200 with a page containing `马来西亚路名`, and the process listening on that port is the recorded pid or one of its children. Run it first whenever the page looks wrong. If it fails, do not drive whatever else is on that port; relaunch on a free port.

## Drive

Harness: [`verify-browser.mjs`](verify-browser.mjs), a zero-dependency headless-Chrome CDP driver (Node 22+). It finds `google-chrome`/`chromium` on PATH, the macOS Chrome path, or `$CHROME`. It renders WebGL through SwiftShader, so 3D scenes draw without a GPU.

```bash
B=.cursor/skills/verify-malaysia-roads/verify-browser.mjs
URL=$(cat "$VERIFY_RUN/url")
node $B start                 # one headless Chrome for this run, isolated profile
node $B goto "$URL/"          # clears the recorded console/network log, then loads
node $B aria                  # outline of visible controls: role, name, pressed/selected state, id
node $B click '#some-id'      # real mouse click; also: click-text 'Label', click-at X Y
node $B shot after.png        # screenshot into $VERIFY_EVIDENCE
node $B log                   # console errors, page errors, HTTP >= 400, failed requests since goto
node $B stop
```

Other commands: `eval 'JS'`, `save NAME.json 'JS'`, `fill SEL VALUE`, `select SEL VALUE`, `check SEL on|off`, `press KEY`, `keydown CODE`/`keyup CODE`, `drag X1 Y1 X2 Y2`, `wheel X Y DY`, `upload SEL FILE`, `text [SEL]`, `viewport W H`. `node $B help` prints the list.

Stable handles in this app:

| Handle | What it is |
| --- | --- |
| `#t-road` / `#t-toll` / `#t-trip` | tabs `路名` / `大道和收费` / `算过路费` (`role=tab`, `aria-selected`) |
| `#q` | search `搜路名` |
| `#fw` / `#fd` | `州属` / `县` selects (`#fd` disabled until a state is chosen) |
| `#ft` / `#fs` | `种类` / `排序` selects |
| `#ta` / `#tb` / `#tsw` / `#tcl` | trip start, trip end, swap, clear; the result is in `#tout` |
| `#more` | load more results |
| `#zin` / `#zout` / `#zall` | `放大` / `缩小` / `全马` |
| `#ztol` / `#zend` | `收费站` / `起点终点` toggles (`aria-pressed`) |

## Evidence

Write proof under `$VERIFY_EVIDENCE/<feature-id>/` (set `VERIFY_EVIDENCE` to that subfolder before `shot`/`save`, or move the files there).

A proof drives the real user path (clicks, typing, keys), not internal state setters. For each driven sub-feature keep:

- the action and the resulting state: a screenshot after the action is required, and the page identity (马来西亚路名) must be visible or recorded in `state.json`
- `node $B aria` or a `save state.json '...'` snapshot of the relevant DOM state (pressed/selected attributes, text, hash)
- `node $B log > $VERIFY_EVIDENCE/<feature-id>/console.log` so silent load failures are visible


Do not report a skipped entry point as verified through a different one.

## Cleanup

```bash
.cursor/skills/verify-malaysia-roads/cleanup.sh
ls "$VERIFY_EVIDENCE"
```

Stops this run's Chrome and the server pid recorded at launch (only if it still owns the port), removes the Chrome profile, and never deletes `$VERIFY_EVIDENCE`. Afterwards check the evidence files still exist and the port is free (`ss -ltn | grep :4823` prints nothing).

## Helpers

All helpers live beside this file and are executable:

| Helper | Invocation |
| --- | --- |
| `launch.sh` | `.cursor/skills/verify-malaysia-roads/launch.sh [PORT]` |
| `doctor.sh` | `.cursor/skills/verify-malaysia-roads/doctor.sh` |
| `verify-browser.mjs` | `node .cursor/skills/verify-malaysia-roads/verify-browser.mjs <command> ...` |
| `cleanup.sh` | `.cursor/skills/verify-malaysia-roads/cleanup.sh` |

They share `VERIFY_RUN` and `VERIFY_EVIDENCE`.
