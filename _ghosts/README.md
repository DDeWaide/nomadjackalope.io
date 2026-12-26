# Somebody's Home

A ghost hunt for a Quest 3 that takes place in the player's own house. The controller becomes a brass spirit lantern with a talking flame in it. Six ghosts and the flame itself want something
from whoever carries it, and each of them lights a lamp on its rim. When all burn, a door opens in a real wall.

What the browser gets lies in `ghosts/`. This folder is the workshop: sources, sculptures, sounds, tests.

    python3 _ghosts/build.py            joins src/*.js into ghosts/game.js, makes ghosts/index.html

Comments in the sources are `/* */` only: a `//` in a long line ends it without a word, so the build refuses it.

## Where things are

| Folder | What | Makes |
| --- | --- | --- |
| `src/` | the game, one part per file, read in the order of the names | `ghosts/game.js`, `ghosts/index.html` |
| `bake/plates.py`, `device.py` | the scales and the lantern (Blender, `pip install bpy`) | `ghosts/data/tool.*` |
| `bake/house.py` | the practice house, its light baked in | `ghosts/data/house.*` |
| `bake/ghosts.py`, `clay.py`, `forms.py` | the ghosts, sculpted in clay with bones inside; Pip's sheet is a cloth that falls over a child | `ghosts/data/ghosts.*` |
| `bake/props.py` | the door and the music box | `ghosts/data/props.*` |
| `audio/lines.json` | every spoken line and whose voice it is | |
| `audio/cut.py`, `bank.py` | cut the recordings, lay them on tapes, play the music | `ghosts/audio/*` |
| `test/` | see below | |

| Source | What it does |
| --- | --- |
| `15_room.js` | what is known about the house: walls and things from the room scan, rays, and where somebody has walked. `ROOM.spot`, `ROOM.wall` find places for a haunting |
| `20_glow.js` | light on the real room: how far everything is (depth picture, else the scan), then dusk, torch, ghost light and frost laid over the camera's picture |
| `30_tool.js` | the lantern: scope, clear glass, needle, numerals, lamps, valves, flame, paper strip |
| `35_hand.js` | head, controllers, keys |
| `50_body.js`, `52_people.js` | how ghosts are drawn, and how each one stands and moves |
| `53_tell.js` | how events follow each other (generators), the signal, tuning, prints, lamps |
| `54_haunts.js`, `55_haunts2.js`, `58_door.js`, `60_story.js` | the seven, the door, the evening from the first word to the last |
| `70_stats.js` | the numbers and the diary behind "My sessions" |

## How the picture is made

Everything is laid over the camera's picture. A pixel's colour is added to the room, its alpha takes light away. So a glow is colour without alpha, and dusk is alpha without colour.
Before the main picture two small ones are made: `tRoom` (distance and facing of the real room) and `tLight` (what lamps, torch and ghosts do to it).

## Tests

    python3 _ghosts/test/look.py OUT.jpg W H '0,0,20,-8:.5' '@js'      a photograph in the practice house
    python3 _ghosts/test/hunt.py OUT.jpg '' 0                          somebody plays the whole evening on the screen in seconds
    python3 _ghosts/test/page.py PREFIX                                the start page on a PC, a phone, a Quest
    python3 _ghosts/test/emu.py OUT.jpg @_ghosts/test/emubot.js        the whole evening in an emulated Quest 3 in a simulated room

`emu.py` needs `npm i iwer @iwer/sem esbuild` and one file made from them; how is written at its top.

In the address: `?q=two|three|pc` picks the settings of a headset, `?scale=` the sharpness, `?way=classic|layer` how pictures reach the headset, `?sums=0` leaves the guarded maths out, `?scare=`, `?dark=`, `?name=`.

## Rules this game keeps

- The real room is never blacked out: at most 58 percent darker, less round the player's feet.
- Nothing chases, nothing touches from behind, no sudden loud noise. The tall one comes only when "Brave" was chosen, and it stops two metres away.
- Hauntings are put where somebody has walked or where the floor is known to be free. On stairs everything stops.
- The microphone is off until a grown-up switches it on.
- Nothing about the player leaves the browser: name, settings, lamps and diary stay in its own storage.
