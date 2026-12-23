# Fliegenpilz

Live at https://nomadjackalope.io/fliegenpilz/. A woodsman in December 1763 chops wood, creeps up on reindeer, gathers presents and eats twelve fly agarics, which turn him into Santa Claus. Then he flies and drops presents down 40 chimneys. Jekyll skips folders that start with an underscore, so nothing in this folder is served.

| Where | What |
|---|---|
| `../fliegenpilz/` | The live page: `index.html`, `a/` (pictures, voice, sounds, music), fonts, `three.min.js`, icons, `og.jpg` |
| `src/` | The game code. `build.sh` joins it into `index.html` |
| `blender/` | Makes the pictures in `a/*.webp`: spruce boughs, birch, bracken, the forest floor (`pip install bpy`) |
| `audio/` | `dl.py` fetches ElevenLabs recordings, `cut2.py` cuts, deepens and levels them into `voice3.mp3` and `sfx3.mp3`, `beds.py` makes the loops and music |
| `test/` | Bots and real-input tests |
| `tools/build_site.py` | Turns the built page into the site page. `pictures.py` makes the share picture and icons from it |

The same game is a claude.ai artifact named "Fliegenpilz" (slug `6706a8a5-6349-4f19-937e-b3d5b86e923e`). Update both together.

## Change the game and publish

1. Copy this folder to `/home/claude/flieg` (the test scripts use that path). Put `../fliegenpilz/a/` in it as `a/`, make `lib/` with `three.min.js`, and make `shots/`.
2. Edit `src/`, then run `./build.sh`. Every number worth tuning is in `TUNE` and `STAGES` at the top of `01_core.js`.
3. Test. `python3 test/shots.py 390 844 1 _l="$(cat test/bot3.js)" _a='go();return bot3(900)'` must end with `"mode": "launch"`. The same with `bot3(300,{rash:1,deerfirst:1})` must catch no reindeer. `python3 test/ui.py` must report no errors.
4. `python3 _fliegenpilz/tools/build_site.py /home/claude/flieg`, copy `src/` back here, then `git pull --ff-only`, commit and push to `main`. GitHub Pages deploys it.

The front page is built separately: see `_home/README.md`.

## Good to know

- **Sound files.** The page holds the cut points (`CLIPS`), the mp3 holds the words. If a recording changes, give the file a new name (see `fetch` in `06_sound.js`), or a cached copy will play the wrong words.
- **Chimneys.** `test/human.js` flies like a person, with slow reactions and a shaky finger, and lists the chimneys most often missed. Run it after any change to the course. The first house after each swoop used to be missed about half the time.
- **Reindeer.** Nothing he eats may make him quieter. That once removed the sneaking altogether.
- **Stats.** GoatCounter events: `fliegenpilz/start`, `/resume`, `/santa`, `/fly`, `/finish`.
