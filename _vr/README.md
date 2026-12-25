# The Showman's Chest: Krampusnacht and Fliegenpilz in VR

One WebXR page, `/vr/`, for a headset linked to a PC or for the headset's own browser. Both games play as living miniatures inside a chest on a table, in god mode or in first person. The two flat games are read, never changed.

- `CONTRACT.md`: how the pieces fit (space, the chest, a game's adapter, the shader patch, the budget)
- `VIEWS.md`: the three views and what each game adds to them (`src/fp/`, `src/kn/`)
- `STORE.md`: playing without a PC, and what is missing for the Meta Horizon Store
- `PROGRESS.md`: where things stand, what was decided and why, what is measured, what is next
- `src/`: `05` wrapper round the flat games, `10` shader patch and shadows, `11` pictures packed on the graphics chip, `12` engine and both eyes in one walk, `14` hands and the giant's lantern, `15` what the giant's hands touch, `18` snow in the hand, `16_gloves*` the showman's gloved hands, `16_ui` counters and menus, `17` firs and fire, `20` Fliegenpilz, `30` Krampusnacht, `40` room and chest, `45` the flow of an evening, `47` how sharp the picture is on a PC, `48` warm-up, the sounds made in code, `49` ears: every sound from its own place, `50` the numbers and the hand that keeps it smooth, `80` the page
- `build.py`: `python3 _vr/build.py` writes `vr/index.html`, `vr/host.js`, `vr/fp.js`, `vr/kn.js`. Run it after any change here or in a flat game's `src/`
- `room/`, `krampus/`: Blender and Node scripts that made `vr/room/` and `vr/kn/`. The two title pictures in `vr/cards/` are photographs of the miniatures themselves
- `test/look.py OUT.png "js"`: the page without a headset, stepped by hand. `test/emu.py OUT.png "js"`: both eyes in an emulated Quest 3 (with `PACK=1` and `room=0` for a whole visit). `test/bots.py`: the flat games' own test players, playing through the VR page. `test/ears.py OUTDIR "js"`: records what reaches the two ears, with loudness, peak and a picture (`PIC=1`). `test/hands.js`: in front of a `look.py` script, both controllers' hands without a headset. `test/bots_page.js`: the same players on a real card, in half a minute. `test/cost.js`: what a picture costs on a real card. `test/balls.js`: thirty snowballs in all directions, and nothing that counts may change. `test/pack.py`: the picture packing, checked against another decoder

Useful addresses: `?view=chest|god|first` starts in that view without asking, `?way=classic|layer` forces how the pictures travel to the headset, `?game=fp` or `?game=kn` skips the doors, `?q=low|mid|high` forces a tier, `?scale=1.4` sets the sharpness, `?room=0` uses the plain chest, `?clip=0` turns off hardware clipping, on a PC `?pair=0` draws the eyes one after the other, `?size=0` never makes the picture smaller (`?size=.8` holds it there), `?shade=0` looks shadows up the old way, `?kick=0` sends everything in one go, `?pack=0` leaves the pictures unpacked, `?hz=90` asks for another frame rate, `?warm=0` skips the warm-up, `?ears=0` lets all sound come out of the box as before, `?gloves=0` leaves the showman's hands away.

Every push to a branch other than `main` is served at `https://BRANCH-nj-site.ddewaide.workers.dev/vr/`.
