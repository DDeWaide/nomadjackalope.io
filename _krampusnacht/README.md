# Krampusnacht

Live at https://nomadjackalope.io/krampusnacht/. You are Krampus in a 1763 Alpine village: fill the sack with 17 children (never hurt), fight off the villagers, finish before six. Jekyll skips folders that start with an underscore, so nothing in this folder is served.

| Where | What |
|---|---|
| `../krampusnacht/` | The live page: `index.html`, pictures, sounds, fonts, `three.min.js`, icons, `og.jpg` |
| `src/` | The game code. `build.sh` joins it into `page/index.html` |
| `gen/` | Makes the pictures. `village.js` and `rooms.js` build the models, `render.py` renders them in Blender (`pip install bpy`), `pack.py` writes the colour, light and height maps, `stage.js` writes `stage.json`. For breakage: `queueb.sh`, `boxes.py`, `queuec.sh` and `breakmap.py` (see below) |
| `fire/`, `audio/` | Flame simulation, and how the ElevenLabs recordings were fetched and packed |
| `test/` | Bot nights, live play by touch and mouse, picture tools |
| `tools/build_site.py` | Turns the built page into the site page |

The same game is a claude.ai artifact named "Krampusnacht" (slug `7883e10f-ff44-4e56-9d76-908327ceea97`). Update both together.

## Change the game and publish

1. Copy this folder somewhere to work in, for example `/home/claude/krampus/v2` (scripts in `gen/` and `test/` use that path). Make `page/` in it and copy the pictures, sounds and JSON files from `../krampusnacht/` into it.
2. Edit `src/`, then run `./build.sh`.
3. Test: `python3 test/night.py 0.9 0.4` must reach 17 kids, `python3 test/wreck.py` smashes everything and must show `left` 0 and every child still there, and `python3 test/play.py touch 150` and `python3 test/play.py mouse 120` must report `longestStuck` under 0.5 and no errors.
4. `python3 _krampusnacht/tools/build_site.py /home/claude/krampus/v2/page`, copy `src/` back here, then `git pull --ff-only`, commit and push to `main`. GitHub Pages deploys it.

New pictures are only needed when the village or a room changes. The village takes about 47 minutes on 2 CPU cores, a room 3 to 5. The smashed versions add about 15 minutes for the village and 2 to 3 for each room.

## How breaking works

- In `gen/village.js` and `gen/rooms.js`, `thing(S, kind, x, z, build, { hp, r })` marks something as breakable. Every place is rendered twice: whole, and with all of its things gone (`queueb.sh`).
- `breakmap.py PLACE` compares the two pictures. It writes `PLACE_b.webp` (the smashed picture) and `PLACE_h.webp` (red: height whole, green: height smashed, blue: which thing owns the spot). Run `pack.py` first.
- Things that stand behind other things need a small picture of their own: `boxes.py` finds them, `queuec.sh` renders them, and `breakmap.py` packs them into `PLACE_c.webp` and `PLACE_ch.webp`.
- In the game, `src/05b_wreck.js` keeps a small table of what still stands. The backdrop shader reads it and switches each spot between the two pictures. `FALL` says which pieces each kind breaks into, `SOFT` lists what he can run straight through, `BLOW` the reach and damage of each attack.
- To make something new breakable: wrap it in `thing()`, add a line to `FALL`, render that place whole and smashed, then run `pack.py`, `breakmap.py` and `stage.js`.

## Good to know

- **Movement.** `survey()` in `07_game.js` maps the ground he can walk, and he can never be anywhere else. Without it, lunging at a child behind the baker's counter wedged him for good.
- **Touch.** `fingers()` in `08_main.js` trusts only the list of fingers in each touch event. Phones sometimes never report a lifted finger, and the old code then ignored every new touch.
- **Comments.** The source has long lines. A `//` comment in the middle of one switches off the rest of the line, so use `/* */`. One did this to the line that keeps Krampus on the ground.
- **Stats.** GoatCounter events: `krampusnacht/start`, `/win`, `/dawn`, `/mob`.
