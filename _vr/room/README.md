# The room, the table and the showman's chest

Modelled, lit and baked in Blender (as a Python module, no window needed). Only the baked result ships, in `../../vr/room/`. The game reads it with `../src/40_room.js`.

## Make it again from nothing

```
python3.13 -m venv venv && venv/bin/pip install bpy==5.3.1 numpy==2.5.5 scipy==1.18.1 pillow==13.0.0
PY=$PWD/venv/bin/python ROOM_WORK=/some/folder/ ./build.sh          # everything, as on the site
PY=$PWD/venv/bin/python ROOM_WORK=/some/folder/ ./build.sh draft    # low quality, for a look
PY=$PWD/venv/bin/python ROOM_WORK=/some/folder/ ./build.sh fine     # finer light, for a fast machine. Never run in full so far
```

It runs on Linux; on Windows use WSL, because `ship.py` loads Blender's noise remover under its Linux name. Nothing is downloaded but the Python packages (Blender itself is 430 MB): all shapes, materials and pictures come from formulas in these files. `ROOM_WORK` keeps the raw bakes (about 1 GB). Without `ROOM_OUT=/other/folder/` the result goes straight to `../../vr/room/`.

What each step does, with the settings of the version on the site and the time it took on 2 processor cores that were shared with other work:

| Step | What it does | Picture | Samples | Minutes |
| --- | --- | --- | --- | --- |
| `bake.py geo` | builds all models, finds every piece a place in its picture | | | 1 |
| `bake.py near A res=2048 aa=2` | chest and table: colour | 2048 | 2 | 5 |
| `bake.py shell A res=2048 aa=2` | room and furniture: colour | 2048 | 2 | 2 |
| `bake.py near N res=2048 aa=1` | chest and table: direction of the surface | 2048 | 1 | 1 |
| `bake.py near Lc Lo res=1024 spp=14` | chest and table: light with the chest shut, light with it open | 1024 | 14 | 12 |
| `bake.py shell L0 L res=1024 spp=16` | room and furniture: light shut, light open | 1024 | 16 | 13 |
| `bake.py near Li res=768 spp=12` | chest and table: glow of the little world | 768 | 12 | 2 |
| `extras.py det pan env win` | fine grain, painted boards, what brass mirrors (96 samples), the night outside (48 samples) | 512, 1024, 6 x 64, 1024 | | 3 |
| `ship.py` | removes noise, packs webp, writes meshes and `room.json` | | | 2 |

All in all about 40 minutes. The draft takes the same steps with fewer pixels and samples: 16 minutes, tried from an empty folder with this one command. Each step can be run alone: set `ROOM_WORK` and `PYTHONDONTWRITEBYTECODE=1` and call it with the Python above.

- Other options: `only=shell` or `only=props` (also `chest`, `table`) bakes one picture of a pair.
- After a change to the room or the furniture (`shell.py`): `geo`, `shell A`, `shell L0 L`, `env`, `ship.py`. The pictures of chest and table stay valid as long as `chest.py`, `table.py`, `geo.py` and `pack.py` are untouched.
- The set on the site was made in two goes: chest and table first, the room again later, after the wreath, the skis, the clothes and the painted plates had come in. So the light on chest and table does not hold the faint shine of the wreath yet; a full run adds it.
- After a change to chest or table: `geo`, everything that starts with `near`, then `shell L0 L` for the shadows, then `ship.py`.
- `ship.py` writes under temporary names and renames at the end, so nobody catches half a set. `ROOM_OUT=/other/folder/` ships somewhere else for a try.

## Where things are

| File | Holds |
| --- | --- |
| `chest.py` | chest, lid, doors, candles, picture frames. Sizes at the top |
| `table.py`, `shell.py` | the table and what lies on it; walls, stove, window, shelves, mask, fir, wreath, skis, clothes, lamps |
| `carve.py` | the ornaments, drawn as height pictures from formulas |
| `geo.py`, `pack.py` | mesh building blocks; packing and the file format |
| `mats.py`, `scene.py` | Cycles materials; patches to Blender objects |

## Good to know

- **Three lamps in one picture.** Lights are baked pure red, green and blue on grey surfaces. Each channel is one lamp, so the game can dim and flicker each on its own. Chest and table: candles, room, moon. Room: candles with the hanging lamp, fire with the small lights, moon.
- **Brightness** lives in `EX` (each lamp) and `MOOD` (lamp, fire, moon for each game) near the end of `40_room.js`. No new bake is needed for it.
- **How shiny** the stove and the pottery are: `SHINE` in `ship.py`. Only `ship.py` has to run again.
- **Narrow strips** of light are evened out in `ship.py` (`mend`): the denoiser smears neighbours into anything only a few pixels wide.
- **Triangles that only look at a wall** are left out by `ship.py`. The bake still sees them, so shadows are right.
- **Moving parts** share one draw call. Each point knows its part, and the vertex shader moves it (`uPart`).
- **The outside picture** (`win.webp`) is stretched over directions, not over the pane, so the view through the window has real distance.
- **Colour pictures are packed on the chip** by the page after loading (`squeeze` in `../src/11_squeeze.js`: `tAlb`, `tPan`, `tWin`). They have to stay opaque, must never change after loading, and their width and height should divide by 4.
- **More than the contract asks:** `Room.frames(true)` shows two carved frames for the title pictures on the shut chest. `Room.artMaterial(texture)` gives a flat picture the light of the room.
- **The kaleidoscope** is paint on the walls, in `KAL` in `40_room.js`. It takes its colours from the small picture of the little world (`s.snap`) and never moves anything.
