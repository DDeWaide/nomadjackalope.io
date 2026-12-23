# Krampusnacht

Live at https://nomadjackalope.io/krampusnacht/. You are Krampus in a 1763 Alpine village: fill the sack with 17 children (never hurt), fight off the villagers, finish before six. Jekyll skips folders that start with an underscore, so nothing in this folder is served.

| Where | What |
|---|---|
| `../krampusnacht/` | The live page: `index.html`, pictures, sounds, fonts, `three.min.js`, icons, `og.jpg` |
| `src/` | The game code. `build.sh` joins it into `page/index.html` |
| `gen/` | Makes the pictures. `village.js` and `rooms.js` build the models, `render.py` renders them in Blender (`pip install bpy`), `pack.py` writes the colour, light and height maps, `stage.js` writes `stage.json` |
| `fire/`, `audio/` | Flame simulation, and how the ElevenLabs recordings were fetched and packed |
| `test/` | Bot nights, live play by touch and mouse, picture tools |
| `tools/build_site.py` | Turns the built page into the site page |

The same game is a claude.ai artifact named "Krampusnacht" (slug `7883e10f-ff44-4e56-9d76-908327ceea97`). Update both together.

## Change the game and publish

1. Copy this folder somewhere to work in, for example `/home/claude/krampus/v2` (scripts in `gen/` and `test/` use that path). Make `page/` in it and copy the pictures, sounds and JSON files from `../krampusnacht/` into it.
2. Edit `src/`, then run `./build.sh`.
3. Test: `python3 test/night.py 0.9 0.4` must reach 17 kids, and `python3 test/play.py touch 150` and `python3 test/play.py mouse 120` must report `longestStuck` under 0.5 and no errors.
4. `python3 _krampusnacht/tools/build_site.py /home/claude/krampus/v2/page`, copy `src/` back here, then `git pull --ff-only`, commit and push to `main`. GitHub Pages deploys it.

New pictures are only needed when the village or a room changes. The village takes about 47 minutes on 2 CPU cores, a room 3 to 5.

## Good to know

- **Movement.** `survey()` in `07_game.js` maps the ground he can walk, and he can never be anywhere else. Without it, lunging at a child behind the baker's counter wedged him for good.
- **Touch.** `fingers()` in `08_main.js` trusts only the list of fingers in each touch event. Phones sometimes never report a lifted finger, and the old code then ignored every new touch.
- **Stats.** GoatCounter events: `krampusnacht/start`, `/win`, `/dawn`, `/mob`.
