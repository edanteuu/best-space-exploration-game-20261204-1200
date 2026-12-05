# STARLEDGER

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/edanteuu/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/edanteuu/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A complete, original space exploration game that runs offline in a desktop
browser from static files. No network, no downloads, no build step.

**9 sectors · 54 charted systems · 324 survey sites · 12 planet/site kinds · 104 discoveries that
reroute you · 20 ship refits · 48 ledger contracts · 56 feats · 5 modes**

You are the chart-keeper of the needle-ship *Ledgerline*. Burn fuel to push
further from Ledgerhome Port across a brass-and-ink star chart. Scan before
you commit fuel — the ping answers with the kinds of uncharted systems.
Every discovery is written into the ship's ledger and **rewrites the plotted
course**: a ghost fleet, a lantern array, a star-map fragment each mark a new
system and change what the next jump costs. The RETURN MARGIN is always on
the ledger strip, so every route is a decision: jump cost is distance ×
drift, deeper sectors drift harder, and the DRIFT PRESSURE rises every
15 sols (×1.08, ×1.16, ×1.24…) so waiting and backtracking both get
dearer the longer the voyage runs. Storm lanes double the drift, gas
giants refill the tank but cost
sol-clock time, and deep finds pay distance-scaled ledger credit with **no
cap** — the further out you gamble, the richer the find, if the margin home
still holds. Land the rover on cratered surfaces to haul ore, ice and relics
back to the lander before the surface window closes.

## Modes

| Mode | Key | What it is |
| --- | --- | --- |
| Chart Run | 1 | Reach the Sector 9 beacon and come home by Sol 120 |
| Deep Ledger | 2 | Endless — bank as much credit as the dark allows |
| Contract Circuit | 3 | Seal 10 ledger contracts |
| Storm Season | 4 | Beacon + home by Sol 150; every deep lane stormed, finds pay ×1.5 |
| Ledger Sprint | 5 | Bank 1,500 credit by Sol 60 |

## How to play

| Action | Controls |
| --- | --- |
| Plot a course | Click a system (or Tab to cycle) |
| Jump | ENTER / J, or the JUMP button |
| Scan (reveals nearby kinds, 1 sol) | SPACE, or the SCAN button |
| Land rover | L, or the LAND ROVER button |
| Scoop fuel at a giant/comet | F, or the SCOOP FUEL button |
| Open the ledger (contracts, refits, feats, sector map) | C / R, or the LEDGER button |
| Buy a refit / port service | In the ledger at a port: click a refit, P for service |
| Drive the rover | WASD / arrow keys |
| Mute | M |

## The chart

- **54 systems in 9 sectors** — Home Reach to Beacon Rim, each sector's
  finds paying a higher uncapped Deep Bonus the further they sit from home.
- **12 kinds of place** — banded giants you scoop, ringed worlds, crater
  moons, ice shelves, derelict hulks, signal buoys, wreck fields, garden
  worlds, forge worlds, silent stations, comet roads and black reefs, each
  drawn as its own silhouette with terminator shading.
- **104 discoveries, each a reroute** — derelict caches, comet tailwinds,
  storm fronts, ghost fleets, frozen choirs, void blooms and first-light
  beacons that mark new systems and bend jump costs up or down.
- **20 refits** — aux tanks, scan arrays, scoop rams, drift sails, ledger
  holds, reef plating and deep appraisers that change which routes exist.
- **48 contracts and 56 feats** — chart so many systems, reach a sector,
  haul so much, cash a ×4 deep find; every seal and stamp lands in the log.
- **Surface landings** — a 45-second rover drive per world: gather ore,
  water ice (straight into the tanks), relics and glass spores, then make
  the lander before the window closes.

## Running it

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). The make.fun program is `main.ts` (Node 22, standard library
only): `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `game/`, `screenshots/`
and `dossier.json` to the output directory. Two runs are byte-identical.

## Source layout

One job per file under `game/js/`: `star-chart` (54-system chart + painterly
places), `route-planner` (jump costs, return margin, reroutes),
`fuel-and-drift` (thrust/drift flight, scooping, the needle ship),
`discovery-ledger` (104 finds + 56 feats), `scan-reveals` (the answering
ping), `surface-landing` (rover drives), `ship-refits` (20 refits + port
service), `contract-board` (48 contracts), `hud-ledger` (ledger-strip HUD,
log, cards, title/ledger/end pages), `audio-synth` (all-synthesized sound),
and `main` (voyage loop, modes, input).
