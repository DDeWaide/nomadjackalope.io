# The streets

The scout is part of the page. The rest are first tests from December 25, 2026; the next stage starts here.

| File | What it is |
| --- | --- |
| `finder.js` | Which few blocks were photographed best, and which photo shows which front. Pure functions, no network. `node try.mjs` runs them on a made-up town with traps in it (`town.mjs`) |
| `scout.js`, `scout_net.js` | From a zip code to the best block: outline (U.S. Census), photographed streets (Mapillary's coarse tiles), houses (OpenStreetMap), then every photo and every wall in the five best squares. `scout_net.js` is the part that asks the net |
| `try_scout.mjs`, `try_scout.py` | The scout on the made-up town, in the library's own tile format, packed by somebody else's packer; and a slow full count as a second opinion |
| `kit.js`, `street.js` | A house from a card of 600 to 1,000 characters: shape, roof, windows, colors. `street.js` holds the cards of four houses of a real street in Lund, Sweden, measured from Mapillary's sample photos (CC BY-SA) |
| `match.py`, `colors.json` | Measures the colors in the photo and compares them with the built house |
| `sim.mjs` | Breaks a house into its parts with Rapier: `node sim.mjs` writes `broken.json` |
| `view.js`, `page.html`, `shoot.py`, `jobs*.json` | Pictures of all that |

Packages: three 0.188.0, @dimforge/rapier3d-compat 0.21.0 (`npm install` in this folder). The photos themselves are not in the repository.
