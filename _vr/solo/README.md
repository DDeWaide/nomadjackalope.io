# Fliegenpilz alone: the version for the store

`_vr/build.py` builds `/vr/` first (both games, unchanged) and then calls `_vr/solo/build.py`, which writes `/fliegenpilz/vr/`: the same Fliegenpilz with a page, a name, an icon and an address of its own. Nothing of the other game is in it: the build stops if a trace of it is left.

| File | What it is |
| --- | --- |
| `app.json` | **The name**, the short name, the lines under it, the address, the privacy page. The name is a suggestion. Change it here, build again, and change it by hand in `privacy/fliegenpilz.md` |
| `build.py` | Takes `_vr/src` as it is and cuts the other game out by named places. If one of those places changes, the build says which one instead of building something wrong |
| `src/04_net.js` | Waits and goes on by itself when the internet is gone while the game is being packed |
| `src/80_page.js` | The page before the headset. `?app=1` (the start address of a package) goes into the headset by itself. The first time the game asks for the view, with the warnings; after that it starts straight away in the last view |
| `page.html`, `offline.html`, `sw.js` | The page, the page without internet, and the small worker that shows it |
| `room.py` | Makes `fliegenpilz/vr/room/` from `vr/room/` without the horned mask and the birch rods, and mends the wall behind them. Only needed when the room changes. Needs numpy and Pillow |
| `icon.py` | Draws the icon, 512 and 192. Needs Playwright |

The music, sounds and models are the flat game's own files in `fliegenpilz/`; they are not copied.

Tests: `_vr/test/solo.py FOLDER` checks what the store asks of the page (icons, app details, no strange files, the way in, no internet). All other tests take `PAGE=/fliegenpilz/vr/` and then run on this version, for example:

    PAGE=/fliegenpilz/vr/ UA=quest FAKE=1 python3 _vr/test/emu.py OUT.png _vr/test/xr/visit_fp.js "q=mid&room=0"

Still open, and Damon's: the name, a run on a Quest 3 with its numbers, the final address with `/.well-known/assetlinks.json`, the signed package, the store pictures.
