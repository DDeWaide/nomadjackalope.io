# Krampusnacht in the chest: how its world is made

`vr/kn/` holds the village and the eight rooms as real shapes with painted pictures. `_vr/src/30_kn.js` is the adapter that plays the flat game with them. Both are made from this folder. The flat game in `krampusnacht/` and `_krampusnacht/` is only read.

## The idea

The flat game is one picture taken from one direction. Here the same models are cut down to about 200,000 triangles, and that picture is projected back onto them (page A). What the picture never saw is painted into a second page from renders at other angles (page S). `village_b.webp`, the flat game's smashed village, shows what is left when something breaks.

| File in `vr/kn/` | What |
|---|---|
| `village.bin`, `room0..7.bin` | Shapes, gzipped: corners, page positions, which thing they belong to, small lights |
| `*_s.webp`, `*_sl.webp` | Page S, and how much of its light is moon, lamps and fire |
| `*_k.webp` | Which thing owns each spot of page A (red), and where a thing hides the set (green). Exact values, lossless |
| `leaf.webp` | Fir boughs and sprigs, with holes |
| `peaks.webp` | The mountains, fir ridges and hamlet behind the village |
| `night.bin` | Every cobble (5,918) and icicle (683) of the village's own model, for the walk through it on a strong graphics card. Made by `python3 _vr/krampus/night.py vr/kn/night.bin` from the models that `setup.sh` fetches |

`_vr/src/kn/trim1_at.js` (where every bauble, bow, candle, bulb, garland and wreath hangs) comes from the same generators: copy `gen/finery.js` into the work folder's `gen/` and run `node gen/finery.js OUT.js` there.

## Rebuild from nothing

Needs node, Python 3.13 and 5 GB of free memory (the village bake peaks at 4.8 GB). Times are from two CPU cores that other jobs were also using, so expect less on a quiet machine.

```
_vr/krampus/setup.sh /home/claude/work-kn     # work folder, Blender as a Python module, the models
cd /home/claude/work-kn
./render_all.sh                               # about 95 minutes, only when a model changed
./bake_all.sh                                 # about 6 minutes
python3 dev/serve.py 8432 &                   # serves the work folder on this machine only
python3 dev/build_dev.py                      # the page with your adapter and data
./dev/publish.sh                              # into _vr/src/30_kn.js and vr/kn/
python3 _vr/build.py                          # in the repo: vr/kn.js
```

`setup.sh` was tried in an empty folder up to a baked room, with an existing Blender environment linked in. Its models matched ours byte for byte. The download of the Python packages by `setup.sh` was not tried again.

### Renders (`rview.py NAME VIEW:pixels per unit:samples`)

F looks as the flat game does, L and R come 50 degrees from the left and right, T from above (`views.json`). `pos` means places in space only, one sample, no light.

| What | View | Pixels per unit | Samples | Time |
|---|---|---|---|---|
| Village | F, places only | 76 | 1 | 3 min |
| Village | L | 44 | 12 | 22 min |
| Village | R | 34 | 8 | 18 min |
| Village | T | 26 | 6 | 11 min |
| Smashed village | F, places only | 76 | 1 | 7 min |
| Smashed village | L | 24 | 6 | 9 min |
| Each room | F, places only; L; R | 88; 32; 32 | 1; 8; 8 | 2 to 3 min |
| Each smashed room | F, places only | 88 | 1 | under 1 min |
| Boughs (`leaf.py`) | from above | | 24 | not timed |

Render the village one view at a time. Several views in one run took more than 5 GB and the system ended the job.

### Bakes

| Step | What it does | Time |
|---|---|---|
| `gen/low.js PLACE` | Runs the flat game's generators, notes every shape (`gen/record.js`) and makes a light version | village 25 s, a room a few seconds |
| `gen/bake.py PLACE` | Drops what cannot be seen from any seat, chooses page A or S for each piece, paints S, folds the boughs, writes the files | village 50 to 120 s, a room 7 to 20 s |
| `gen/leaf_pack.py` | `leaf.webp` from the bough render | seconds |
| `gen/peaks.py` | The mountains from a height field, no render needed | 70 to 90 s |

`RHO` is the wanted number of page S pixels per unit: 38 for the village, 60 for a room, where the page is then scaled down until it fits. The same input gives the same files: the village was made twice, byte for byte alike.

## The adapter

`src/30_kn_a.js` to `30_kn_z.js` are joined in name order into `_vr/src/30_kn.js`. Change them here. `dev/publish.sh` stops if someone has edited the joined file in the meantime, so that the edit can be brought into `src/` first.

| Part | Holds |
|---|---|
| a | What replaces the flat page: colour grade, words, fire, snow, soft shadows |
| b | The world: loading, pictures, shaders, the falling tree |
| c | The sky |
| d | Figures as one mesh each, loose pieces, the fallen, shapes made ahead of play |
| e | Halos of all small lights, breath |
| z | The wand, `warm()`, and the interface from `CONTRACT.md` |

New names start with `Vk` or `vk`. Check that a new function's name is not taken: a second function of the same name replaces the first without a word, and `publish.sh` looks for that.

## Tests

Run them in `dev/` against `serve.py`, after `build_dev.py`. They use software rendering.

| Command | Passes when |
|---|---|
| `python3 bot.py 0.9 0.4` | 17 children in each night, `faults` 0 |
| `python3 wreck.py` | Every place shows `left` 0 and all children still there, and the reset puts everything back |
| `python3 warm.py` | `progEnd` equals `progAtStart` (nothing is compiled during play) and `unsent` is 0 |
| `python3 most.py mid` | Under 250 draw calls and 700,000 triangles in every frame looked at. Last run: at most 198 calls and 657,000 triangles, both eyes with shadows, room and chest |
| `python3 point.py` | 8 houses entered and 17 children taken with the wand alone. Spots behind a tree or stall count as missed, because he goes to what the wand touches first |
| `python3 spike.py` | `thinMisses` near 0 |
| `python3 emu_kn.py OUT.png "$(cat emu_fight.js)" 'q=mid&scale=.5&hold=1'` | Both eyes in the emulated Quest 3. Slow: several minutes |
| `python3 cmp.py` | Puts the shapes beside the flat picture, seen from its own direction |

Look at pictures as well. The bots cannot see: once they passed with no picture loaded at all.
