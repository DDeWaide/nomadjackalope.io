# Somebody's Home

A ghost hunt for a Quest 3 that takes place in the player's own house. The controller becomes a brass spirit lantern with a talking flame in it. Six ghosts and the flame itself want something
from whoever carries it, and each of them lights a lamp on its rim. When all burn, a door opens in a real wall. After that the ceiling opens on the stars, a certificate unrolls, and a new, very small flame leads the
player through night rounds without an end: seven kinds of strays to catch, and a dance when all lamps are full again.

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
| `audio/cut.py`, `voices.py`, `bank.py` | cut the recordings, pack every spoken line by itself, lay the noises on a tape, play the music | `ghosts/audio/*` |
| `test/` | see below | |

| Source | What it does |
| --- | --- |
| `15_room.js` | what is known about the house, on a map of ten centimetre fields. `ROOM.spot`, `ROOM.wall`, `ROOM.table` find places for a haunting, `ROOM.route` the way there on foot |
| `16_lock.js` | stakes (anchors) in the real house. In every frame the game's world is laid over them again, so that nothing slides when the headset corrects itself |
| `17_see.js` | fetches a small picture of the headset's distances back, ten times a second, and draws the map from it. No room scan needed. What only one picture shows does not count |
| `18_lost.js` | when the headset loses its place: keeps a copy of the map, compares what is seen now with it, finds the way back by turning and shifting one over the other, and holds the world in place where there are no anchors |
| `19_floor.js` | what lies under the feet: tells a floor that is counted from another height from real stairs, and takes the whole game along without a word when it is only the count |
| `20_glow.js` | light on the real room: how far everything is (depth picture, else the scan), then dusk, torch, ghost light and frost laid over the camera's picture |
| `26_guide.js` | what to do next: the card, the golden sparks along the way, the light that hovers where somebody hides |
| `30_tool.js` | the lantern: scope, needle, numerals, lamps, valves, flame, card |
| `35_hand.js` | head, controllers, keys. The lantern stands upright over the fist and faces the player, only its light follows the controller |
| `50_body.js`, `52_people.js` | how ghosts are drawn, and how each one stands and moves |
| `53_tell.js` | how events follow each other (generators), the signal, calling a ghost out, prints, lamps |
| `54_haunts.js`, `55_haunts2.js`, `58_door.js`, `60_story.js` | the seven, the door, the evening from the first word to the farewell |
| `59_strays.js` | the strays: seven little lights with eyes, all drawn at once |
| `61_stars.js` | after the farewell: the sky behind the ceiling with everybody as a picture of stars, and the certificate (the same drawing is on the start page, to keep as a picture) |
| `62_rounds.js` | the new flame, the seven ways to catch a stray, the rounds, the book that keeps the score, the dance |
| `70_stats.js` | the numbers and the diary behind "My sessions" |

## How the picture is made

Everything is laid over the camera's picture. A pixel's colour is added to the room, its alpha takes light away. So a glow is colour without alpha, and dusk is alpha without colour.
Before the main picture two small ones are made: `tRoom` (distance and facing of the real room) and `tLight` (what lamps, torch and ghosts do to it).

## The headset's boundary, and staying put

- The game asks for the `unbounded` space first and lives in it. Where a browser refuses it the boundary stays on the whole time; the start page notices that after a hunt and says what can be done (a newer browser, or the flag "WebXR experiments"). Asking for `bounded-floor` makes a Quest stop and draw a boundary, and `local-floor` is only a fallback.
- `unbounded` has no floor and may wander. The floor is found from the distances (the lowest height with much that faces up). The wandering is taken out by the stakes.
- The first build placed things once and never looked again, and it asked for `local-floor`. On its first real headset the boundary came up and things slid.

## Keeping it smooth

- Everything is built, uploaded and drawn once while the page loads (`GH.warm`), and once more in the headset in its first second (`GH.shy`).
- Noises are unpacked while the page loads, music when it is needed and at 24 kHz, a spoken line shortly before it is said. Everything at once would be 160 MB.
- A headset starts at 90 percent sharpness and coarse edges. `GH.learnt` makes the next evening sharper or coarser by what the last one showed.
- "My sessions" lists every hold-up over 42 ms with what had just begun, the chip's own time where the browser tells it, and by how much the world had to be moved back.

## Tests

    python3 _ghosts/test/look.py OUT.jpg W H '0,0,20,-8:.5' '@js'      a photograph in the practice house
    python3 _ghosts/test/hunt.py OUT.jpg '' 0                          somebody plays the whole evening on the screen in seconds, and then a night of rounds up to the dance. `rounds`, `curtain` or `ball` in place of the 0 begins there, `UNTIL=curtain` in front ends before the rounds. With `FENCE=0,0,.5` in front the player cannot leave a small patch of floor, so the ghosts have to come nearer
    python3 _ghosts/test/page.py PREFIX                                the start page on a PC, a phone, a Quest
    python3 _ghosts/test/emu.py OUT.jpg @_ghosts/test/emubot.js        the whole evening in an emulated Quest 3 in a simulated room

With `WANDER=metres per minute` in the script before `emubot.js` the emulated headset loses its bearings slowly, as a real one does. With NOPLANES=1 the house was never scanned. With NODEPTH=1 NOPLANES=1 NOHIT=1 NOANCHOR=1 the headset gives nothing but head and controllers, as it may do when its room features are switched off. With `FROM = 'rounds'; NIGHT = 2` the player does a whole night of rounds. With `STAIRS=[seconds, ...]` the player goes up to a second storey and down again, with `LOSE=[seconds, ...]` the headset goes blind, counts from another point afterwards and has lost all its anchors.

    python3 _ghosts/test/emu.py OUT.jpg @_ghosts/test/floor.js "scare=spooky"       fourteen things that look like stairs and are none, and whether the floor is right afterwards
    python3 _ghosts/test/emu.py OUT.jpg @_ghosts/test/lost.js "scare=spooky"        ten ways to lose the place, one after the other, and by how much the house is off afterwards. With `window.NOISE = .025` in front, every distance is wrong by about two and a half hundredths, as from a real camera. With `window.REFUSE = 1` the headset takes no anchors from the wide space, as a Quest is reported to do

`emu.py` needs `npm i iwer @iwer/sem esbuild` and one file made from them; how is written at its top.

In the address: `?q=two|three|pc` picks the settings of a headset, `?scale=` the sharpness, `?way=classic|layer` how pictures reach the headset, `?sums=0` leaves the guarded maths out, `?scare=`, `?dark=`, `?name=`.

## Rules this game keeps

- The real room is never blacked out: at most 58 percent darker, less round the player's feet.
- Nothing chases, nothing touches from behind, no sudden loud noise. The tall one comes once in an evening in "Spooky", where he only stands there and goes by himself, and in "Brave", where he comes closer and speaks, and stops two metres away; and before every fourth round of a night. "Kind" goes without him. The start page says so.
- Hauntings are put where the floor has been seen and is free, and never within half a metre of stairs that lead down. On stairs everything stops, but only on real ones: three steps up or down that the distance camera has seen under the feet. On another floor the lantern looks for the floor again, takes the whole game there and begins the same hunt afresh.
- The microphone is off until a grown-up switches it on.
- Nothing about the player leaves the browser: name, settings, lamps and diary stay in its own storage.
