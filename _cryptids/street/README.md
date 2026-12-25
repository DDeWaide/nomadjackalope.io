# The streets: first tests

Written on December 25, 2026, before the museum. Not part of the page yet; this is where the next stage starts.

| File | What it is |
| --- | --- |
| `finder.js`, `try.mjs` | Which few blocks of a zip code were photographed best. Pure functions, no network. `node try.mjs` runs them on a made-up town with traps in it |
| `kit.js`, `street.js` | A house from a card of 600 to 1,000 characters: shape, roof, windows, colors. `street.js` holds the cards of four houses of a real street in Lund, Sweden, measured from Mapillary's sample photos (CC BY-SA) |
| `match.py`, `colors.json` | Measures the colors in the photo and compares them with the built house |
| `sim.mjs` | Breaks a house into its parts with Rapier: `node sim.mjs` writes `broken.json` |
| `view.js`, `page.html`, `shoot.py`, `jobs*.json` | Pictures of all that |

Packages: three 0.188.0, @dimforge/rapier3d-compat 0.21.0 (`npm install` in this folder). The photos themselves are not in the repository.
