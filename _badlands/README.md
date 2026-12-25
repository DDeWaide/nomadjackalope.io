# Jackalope in the Badlands

You are a jackalope in a real piece of the South Dakota badlands, for a VR headset or a screen. This folder is the workshop; the page it builds is `../badlands/`.
The plan for the whole game (events, animals, the alien encounter on the plateau) is a Claude doc in Damon's "360 VR" project. `PROGRESS.md` says what is built.

Test builds: every push to the branch `badlands` is served at https://badlands-nj-site.ddewaide.workers.dev/badlands/ (see `../_preview/`).

## What is where

| Path | What it is |
| --- | --- |
| `bake/01_dem.py` | Elevation tiles in `data/tiles/` become an 8 m height grid of the map area and a 64 m grid of the country round it |
| `bake/02_route.py` | Lays a photo of the paper topo sheet on that grid and reads Damon's green trail and red mark off his marked copy into `data/route.json`. The two pictures are his and are not in the repository |
| `bake/03_maps.py` | From the heights: washes, grass, juniper, the plateau's rim, the horizon in 16 directions, and `../badlands/data/*` |
| `bake/04_places.py` | Finds eight places worth standing in and adds them to `world.json` |
| `src/` | The page, joined in the order of the file names by `build.py` |
| `audio/music.py` | Plays the background music from recordings of real instruments (see below) |
| `test/look.py`, `test/emu.py` | Pictures without a headset: on a flat screen, and inside an emulated Quest 3 |
| `test/reach.py` | Spreads a walker over the ground by the game's rules: the green trail must be the only way onto the plateau |
| `../badlands/` | What is served: `index.html`, `game.js`, `data/`, `audio/`. Built, never edited by hand |

## Build

```
python3 _badlands/bake/01_dem.py            # only when the tiles change
python3 _badlands/bake/03_maps.py && python3 _badlands/bake/04_places.py     # only when the maps or rules change
python3 _badlands/build.py                  # always: writes badlands/index.html and badlands/game.js
```
The bake needs numpy, scipy, opencv, pillow and pyproj. `build.py` needs node for a syntax check. Three.js r160 is the copy in `../krampusnacht/`.

Comments in `src/` are `/* */` only: a `//` in the middle of a long line silently ends it, and `build.py` refuses one.

## The ground

- **Area**: 12,288 m by 7,680 m round Sage Creek Basin, the Quinn Table SE sheet and part of the sheet east of it. Heights 2,550 to 3,248 ft.
- **Source**: public Terrain Tiles (Mapzen, hosted by AWS Open Data), built in the United States from USGS 3DEP elevation at about 10 m. Nothing from Google is in the game.
- **In the page**: x is east, z is south, in metres from the middle of the grid; y is height above 700 m. `W.spot(x, z)` in `src/10_world.js` is the one height function. The shaders hold the same sums, so the feet and the picture agree.
- **What the map cannot hold** is added by rule: wash beds cut where the rain would run, sod benches where grass grows, and on steep bare faces hard beds that stand out as ledges every 6 m and gullies that run down the fall line.
- **Rules of the ground**: ground steeper than 28 degrees is not climbed, only come down or crossed level. A marked trail always goes through. The plateau (the high ground above 2,950 ft that holds the mark, 0.76 km2) is lifted 3.5 m along its whole rim, except where the green trail comes up. So the green trail is the only way up, and `test/reach.py` checks it.

## The page

- `10_world` data and the height function, `20_sky` sun, moon, clock and light, `30_ground` the ground, `40_plants` junipers, sage, grass and every shadow, `50_things` skulls, bones, shells, agates, fossils, bison, `60_player` you and the controls, `70_stats` the numbers and the sign, `80_page` the page round the canvas, `90_main` the renderer, the headset and the loop.
- **Light**: the sun and moon stand where they stand at that place on that day (Mountain time). The land's own shadow comes from the baked horizon. Plants, things and you throw shadows by sliding every point of their shape along the light to the ground. Within 26 m of you those shadows are first drawn from straight above into a small map that the ground, the grass and the plants all read, so a blade of grass in a juniper's shadow is in shadow too. Farther off they darken the ground directly, each spot once.
- **A slow machine** first gets a smaller picture for each eye, then fewer plants in three steps (`BL.shed`). What it settled on is kept for the next visit. What was taken away comes back after half a minute without a miss. A desk machine that drives a headset over a link can miss frames though drawing is not late, so there nothing is taken away while the graphics chip reports time to spare, a kind of less that did not help twice running is given back, and when neither helps the full picture is left alone. `_badlands/test/pace.py` plays frame patterns to these rules and checks what they decide.
- **Depth** is logarithmic and written by every material, so a blade of grass at 5 cm and a wall at 15 km are in one picture.
- **Headset**: the same way in as the Christmas games (`../_vr/`): the classic layer on a PC, the projection layer in a headset's own browser. The eyes are moved from the room into the world each frame, scaled so the eyes are 0.30 m above the ground.

Address line: `?t=18.5` hour, `?day=140` day of the year, `?place=1..8`, `?at=x,z,yaw`, `?size=hare|person|giant`, `?q=low|mid|high`, `?scale=` sharpness in a headset, `?way=classic|layer`, `?rate=` game seconds to the second (30), `?fresh=1` forget where you were, `?hold=1&shots=1` for the tests, `?fix=1` never shrink the picture, `?shed=0..3` leave plants out, `?mask=0` no shadow map, `?ghost=1` walk anywhere.

## Music

`audio/music.py SAMPLES_DIR` plays a slow round for harp, cellos, violas and a flute from the VS Chamber Orchestra: Community Edition (CC0, recorded by Sam Gossner and Simon Dalzell, github.com/sgossner/VSCO-2-CE). Every note is one of those recordings tuned to pitch; nothing is synthesized. The recordings are not in this repository; the top of the script says how to fetch the 200 MB it uses.

## Tests

```
python3 _badlands/test/look.py /tmp/out 1280x720 "dusk=t=19.6&place=2&size=person"
python3 _badlands/test/emu.py /tmp/eyes.jpg "STICK('left', 0, -1); await F(40); return JSON.stringify(EYES())"
python3 _badlands/test/reach.py             # is the green trail the only way up?
```
All need Playwright and Chrome, and draw in software. The first two show that the page runs and what it draws. They cannot show how it feels in a headset, or how fast a real graphics chip is.
