# Fliegenpilz

Live at https://nomadjackalope.io/fliegenpilz/. A woodsman in December 1763 chops wood, creeps up on reindeer, gathers presents and eats twelve fly agarics, which turn him into Santa Claus. Then he flies and drops presents down 40 chimneys. Jekyll skips folders that start with an underscore, so nothing in this folder is served.

| Where | What |
|---|---|
| `../fliegenpilz/` | The live page: `index.html`, `a/` (pictures, voice, sounds, music), fonts, `three.min.js`, icons, `og.jpg` |
| `src/` | The game code. `build.sh` joins it into `index.html` |
| `blender/` | Makes the pictures in `a/*.webp`: spruce boughs, birch, bracken, the forest floor (`pip install bpy`) |
| `audio/` | `dl.py` fetches ElevenLabs recordings, `cut2.py` cuts, deepens and levels them into `voice3.mp3` and `sfx3.mp3`, `beds.py` makes the loops |
| `carols/` | The music. `carols.py` holds the seven arrangements, `orch.py` plays them with recorded instruments, `tune.py` checks that a recording really plays the carol it should |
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

- **The music** is seven old carols, one for each part of the game: O Tannenbaum, Deck the Halls, Carol of the Bells, We Wish You a Merry Christmas, Jingle Bells, then Joy to the World with Angels We Have Heard on High and Jingle Bells for the flight, and Silent Night at the end. All are old enough to be free. The instruments are the VSCO 2 Community Edition samples (CC0) plus the celesta, music box and choir from FluidR3 (MIT).
- **To change a carol:** clone `sgossner/VSCO-2-CE` to `/home/claude/lib_audio/vsco` (about 1 GB is enough, see the folders in `bank.py`), put the FluidR3 notes from `gleitz/midi-js-soundfonts` in `lib_audio/fluid`, run `bank.py` once, then `carols.py c0` and so on. It writes WAVs to `/tmp` and the loop points and chords to `table.json`. Turn the WAVs into `a/c0.mp3` to `a/c6.mp3` at 112 kbit/s and copy `end` and `ch` into `CUES` in `06_sound.js`.
- **Bells ring in tune.** `Snd.ring` looks up the chord the orchestra is playing at that moment and rings the next note of it.
- **Exit game** goes to `/#fliegenpilz` on the site (`FP_HOME`, set by `build_site.py`) and to the title page in the artifact. The player's place is kept in the browser. From the air, he comes back to a finished sleigh.

- **Sound files.** The page holds the cut points (`CLIPS`), the mp3 holds the words. If a recording changes, give the file a new name (see `fetch` in `06_sound.js`), or a cached copy will play the wrong words.
- **Chimneys.** `test/human.js` flies like a person, with slow reactions and a shaky finger, and lists the chimneys most often missed. Run it after any change to the course. The first house after each swoop used to be missed about half the time.
- **Reindeer.** Nothing he eats may make him quieter. That once removed the sneaking altogether.
- **Stats.** GoatCounter events: `fliegenpilz/start`, `/resume`, `/santa`, `/fly`, `/finish`, `/exit`.
