# The room, the table and the showman's chest

Modelled, lit and baked in Blender (as a Python module, no window needed). Only the baked result ships, in `../../vr/room/`. The game reads it with `../src/40_room.js`.

## Make it again

```
python3.13 -m venv venv && venv/bin/pip install bpy==5.3.1 numpy scipy pillow
PY=venv/bin/python ROOM_WORK=/some/folder/ ./build.sh          # everything, as on the site: about 1 to 2 hours on 2 cores
PY=venv/bin/python ROOM_WORK=/some/folder/ ./build.sh draft    # low quality, for a look: about half an hour
PY=venv/bin/python ROOM_WORK=/some/folder/ ./build.sh fine     # finer light, for a fast machine
```

`ROOM_WORK` keeps the raw bakes (about 1 GB), so one step can be repeated alone:

| Step | What it does |
| --- | --- |
| `bake.py geo` | builds all models, finds every piece a place in its picture |
| `bake.py near A N Lc Lo Li` | chest and table: colour, direction of the surface, light with the chest shut, light with it open, light from the little world |
| `bake.py shell A L0 L` | room and furniture: colour, light shut, light open |
| `extras.py det pan env win` | fine grain, painted boards, what brass mirrors, the night outside |
| `ship.py` | removes noise, packs webp, writes meshes and `room.json`. New files replace the old ones in one go |

Options: `res=2048` (pixels), `spp=32` (light samples), `aa=2` (samples for colour), `only=chest`.
After a change to a model run `geo` and then everything that shows it: the places in the picture move.

## Where things are

| File | Holds |
| --- | --- |
| `chest.py` | chest, lid, doors, candles, picture frames. Sizes at the top |
| `table.py`, `shell.py` | the table and what lies on it; walls, stove, window, shelves, mask, fir, lamps |
| `carve.py` | the ornaments, drawn as height pictures from formulas |
| `geo.py`, `pack.py` | mesh building blocks; packing and the file format |
| `mats.py`, `scene.py` | Cycles materials; patches to Blender objects |

## Good to know

- **Three lamps in one picture.** Lights are baked pure red, green and blue on grey surfaces. Each channel is one lamp, so the game can dim and flicker each on its own. Chest and table: candles, room, moon. Room: candles with the hanging lamp, fire with the small lights, moon.
- **Brightness** lives in `EX` (each lamp) and `MOOD` (lamp, fire, moon for each game) near the end of `40_room.js`. No new bake is needed for it.
- **How shiny** the stove and the pottery are: `SHINE` in `ship.py`. Only `ship.py` has to run again.
- **More than the contract asks:** `Room.frames(true)` shows two carved frames for the title pictures on the shut chest. `Room.artMaterial(texture)` gives a flat picture the light of the room.
- **The kaleidoscope** is paint on the walls, in `KAL` in `40_room.js`. It takes its colours from the small picture of the little world (`s.snap`) and never moves anything.
- **Moving parts** share one draw call. Each point knows its part, and the vertex shader moves it (`uPart`).
- **The outside picture** (`win.webp`) is stretched over directions, not over the pane, so the view through the window has real distance.
