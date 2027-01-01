# Jackalope in the Badlands

You are a jackalope in a real piece of the South Dakota badlands, for a VR headset or a screen. This folder is the workshop; the page it builds is `../badlands/`.
The plan for the whole game is a Claude doc in Damon's "360 VR" project. `PROGRESS.md` says what is built, what was checked and how.

Test builds: every push to the branch `badlands` is served at https://badlands-nj-site.ddewaide.workers.dev/badlands/ (see `../_preview/`).

## What is where

| Path | What it is |
| --- | --- |
| `bake/00` to `14` | Make everything in `../badlands/data/`. Each script says at its top what it reads and writes |
| `bake/land.sh` | Makes the land anew from the public maps, all steps in their order. Twelve minutes, and 660 MB to fetch the first time |
| `bake/02_route.py` | Reads Damon's green trail and red mark off his marked copy of the topo sheet. The two pictures are his and are not in the repository; what was read from them is in `data/route.json` |
| `audio/score.py` | The music: six calm pieces made with ElevenLabs, made quiet and even here (see below) |
| `audio/sounds.py`, `audio/music.py` | Every other sound, cut from recordings; the round for harp that was the music at first and is still the trailer's |
| `src/` | The page, joined in the order of the file names by `build.py`. The first lines of each file say what it is for |
| `offline/` | The page one sees without the internet, and the small worker that shows it. `build.py` makes `../badlands/sw.js` of them |
| `store/` | Films the trailer and draws the store's pictures and covers from the game itself. How to use it is in `STORE.md` |
| `test/` | Checks and pictures without a headset (see below) |
| `../badlands/` | What is served: `index.html`, `game.js`, `data/`, `audio/`, and `three.min.js`. Built, never edited by hand |

## Build

```
python3 _badlands/build.py                  # always: writes badlands/index.html, badlands/game.js and badlands/sw.js
```

The bakes run only when something in them changes:

- **The land**: `sh _badlands/bake/land.sh`, or some of its steps with `LAND="04_places 11_spires" sh _badlands/bake/land.sh`. The order is `00_air` (fetches the aerial pictures and the laser scan, then tells juniper, sod, clay and shadow apart), `01_dem` (only if the far land is missing), `02_relief` (the ground, its cliffs and the trails), `03_maps`, `05_erode`, `04_places`, `12_patches`, `12_water` (after `12_patches`: it carves the beds into the ground of the 2 m grid), `12_trees`, `10_hare`, `11_spires`. After `04` always `11` again: it finds the pinnacles' own viewpoint. `12_patches` writes `cover.png` and `marks.png` anew from what `03` left in `data/maps.npz`, and the ground of the 2 m grid as eight strips (`fine-0.webp` to `fine-7.webp`), so that a headset never has to unpack the whole of it at once.
- `06` the ten surfaces of the ground: two to a file, a thousand dots each (`skin-0` to `skin-4`, `relief-0` to `relief-4`), so that no large picture is ever unpacked whole; and all in one at half the size for a phone (their colours and the sizes and colours of the stones are measured from Damon's pictures; the pictures are not in the repository), `07` sprigs, `08` animals, `09` stars, `10` finds, `13` the walker of the waiting place and `14` the icons (both from the studio's jackalope in `_home/art/jack/`). These stand alone. `08_beasts.py name --add` puts a new animal behind the ones already baked, `08_beasts.py name --only` makes one anew and leaves the others byte for byte.

They need numpy, scipy, opencv, pillow, pyproj, numba, scikit-learn and gcc, and `00_air.py fetch` has to reach `imagery.nationalmap.gov` and `elevation.nationalmap.gov`. `build.py` needs node for a syntax check. Three.js r160 is the game's own copy, `../badlands/three.min.js` (the same file as in `../krampusnacht/`, copied on December 31, 2026 so that the game no longer breaks if that folder moves).

Comments in `src/` are `/* */` only: a `//` in the middle of a long line silently ends it, and `build.py` refuses one.

## The ground

- **Area**: 12,288 m by 7,680 m round Sage Creek Basin, the Quinn Table SE sheet and part of the sheet east of it. Heights 2,550 to 3,248 ft.
- **Source**: the U.S. Geological Survey's laser scan of the ground (3DEP, flown 2018 to 2020, a height every metre) and its aerial pictures (NAIP Plus, a metre to the point). Both are in the public domain. The land beyond the map's edge is from public Terrain Tiles (Mapzen, hosted by AWS Open Data). Until December 27, 2026 all of it was, with a height every 10 m, and it had no cliffs. Nothing from Google is in the game.
- **Junipers** (`bake/12_trees.py`, `data/trees.bin`): 11,132, each where it stands in the aerial pictures, thick in Deer Haven and round the southeast end of the table, large and by itself elsewhere. A juniper and a green bush look the same from above but for the shadow and what is round them; `judged()` in `00_air.py` learned it from six woods and five open stretches.
- **The cliffs** (`sheer()` in `02_relief.py`): a grid leans every wall outward by a cell or two. Wherever level ground ends over a drop of more than 6 m the wall is drawn in under its edge again.
- **Deer Haven** (place 11): slumped ground under a cliff in the east of the map, with the thickest juniper wood. The cliff above it is the one thing here that a jackalope cannot climb (`W.cliffAt`): two deer trails lead up, and only they. They are laid where they would cost an animal least over the measured ground.
- **In the page**: x is east, z is south, in metres from the middle of the grid; y is height above 700 m. `W.ground(x, z)` in `src/10_world.js` and `land()` in its shader hold the same sums, so the feet and the picture agree. A PC keeps the finished heights on the 2 m grid. A headset alone keeps the measured heights and one byte for every spot of the 2 m grid, and adds them up where it needs them (`W.slim`, `W.worn`, `wornAt`): the same land in 27 MB instead of 94.
- **What the map cannot hold** is added by rule: ledges, wash beds, prairie dog mounds, 2,023 pinnacles in 300 uneven groups on the sharp crests, and 48 hoodoos (`11_spires.py`). A stone's foot goes down to the ground on every side (`seat()` in `48_stones.js`), so nothing stands open underneath or hangs over an edge.
- **Water lies level** (`bake/12_water.py`, `data/water.png`, `test/water.py`). Every creek has a height of its own at every spot, which only ever falls downstream, and a bed that is cut into the ground of the laser scan. One spot in ten lies steeper than half a degree. The ground's shaders and the page ask the same map (`waterAt`), so one wades where one sees water. On an ordinary day it stands low, at the bottom of its bed: a thread some four metres wide in the larger creeks, with pools, and stretches where a smaller one goes under its gravel. When the creek runs after a storm it rises as one to the level of its banks; the third channel of the map says how far. How deep it stands at a spot is `BL.deep` (`45_sound.js`), and a foot in it sounds like one (`BL.wade`). Until December 27, 2026 water was only a colour on bumpy ground, and a tenth of it stood steeper than 18 degrees.
- **Only what is level may look like water.** Rain on clay shines dully (`film` in `30_ground.js`), and light in the shade has the colour of the clay that throws it there: white clay in blue shade, and a wet slope that mirrors the sky, had both looked like a pool that goes uphill.
- **The patchwork** (`bake/12_patches.py`): where grass and where bare clay is, the aerial pictures say, and how high the sod stands above the clay the laser scan says. `sod.webp` says how far it is to the edge of the sod, `bank.webp` how high the bank stands there, `stony.webp` where the ground is stony. In the high banks lies a bed of cobbles, with a shoulder of loose ones under it (`bankUp`, `bedIn`). The meadow of the lights and the turf round the great hare are left whole.
- **Climbing**: a jackalope gets up anything but the cliff above Deer Haven. The steeper it is, the slower it goes, down to about half a metre a second on a wall. The green trail is the quick way onto the plateau.
- **Who stands on the ground stands on the ground as it is drawn** (`W.drawn` in `30_ground.js`, `drawnAt` in the shaders): far off the triangles are wide and cut the points off narrow crests, by up to 20 m where the land is torn. Animals, far trees and pinnacles are set down on what is seen. Until December 27, 2026 only the animals were, and pinnacles hung in the air above far peaks.
- Near things are reckoned from a middle that moves along with you (`BL.org`, `uOrg`). Kilometres from the middle of the map a chip's numbers are too coarse, and a blade of grass at your nose would tremble.

## The page

- **Light**: sun, moon, 8,400 stars and the Milky Way stand where they stand over that place at that hour of that day. The colour of the sky comes from the air itself. Three kinds of shadow: the land's, the clouds', and that of everything that stands or walks, in four sheets round you.
- **The year** (`58_small`, and the colours of the prairie in `42_grass`): spring, summer and winter can be chosen on the front page and in the menu, K goes on to the next, and with the right grip held (Shift on a keyboard) the clock turns days. Snow lies on what is level enough to hold it. Spring is green to the horizon, in flower, with orange calves beside their mothers; by late July the grass has cured to gold, the air is thick, the bulls fight, dust devils walk and storms build; in winter there are snow, northern lights, a sleigh one night of the year, and ice: the water has a clock of its own (`uFlow`) which stands still in the cold, so nothing on the creek moves, and nothing is heard there. October is still on the way from summer to winter for whoever lets the days go by, with a low sun and yellow willows. Until January 1, 2027 there were four parts, and the colours of the first three lay so close together that nobody could tell them apart.
- **Animals**: 27 bones each, one way of walking for all four-footed ones, hair grown on the chip in thin skins. What is far off stands still. Nobody appears or vanishes in view: whoever comes begins behind a rise or far off, and leaves the same way (`from`, `leave` and `away` in `52_life`).
- **The wild jackalope** (`53_kin`): it comes, sits, looks at you and hops off. Whoever runs after it on four legs is led somewhere, along ways it finds over the real ground, and it waits when you fall behind. The first time it leads to a hollow where the others dance, later to the nearest thing that is not yet in the field book.
- **What happens** is in `52_life` (herds, towns, coyotes, the lion), `53_birds`, `55_lights` (the encounter), `56_weather` (a storm that comes up from the west, stands over you and leaves to the east), `57_places` (the camp, the coiled rattlesnake, the gathering in the storm), `57_snake` (one that crawls across your way), `58_small` and `59_events` (the rut, a dust devil, the creek when it runs, the ferret, falling stars, northern lights, Christmas Eve, badger and coyote, stones on clay stems after rain). `61_secrets` holds what nobody points out: the foil hat, the ring of mushrooms, and the great hare, which `bake/10_hare.py` treads into the trail map. The bull who is taken along is in `55_lights`. `54_turkeys` is a flock in the junipers, `49_banks` holds the junipers that hang off undercut banks and the swallows' nests, `41_willows` the thickets along the creeks.
- **What lies about** (`46_finds`, sculpted in `bake/10_finds.py`): bones, shells, agates and relics, each where it belongs. No dinosaur has been found in the Badlands: that rock was the floor of a sea. So ammonites and three skeletons of a sea lizard lie at the bottom of everything, along the low creeks, the big mammals of later at the foot of the walls, and stone points and old hearths at the worn edge of the sod. The sea lizard comes with the bank of shale it lies on; `finds.bankAt` lets the player stand on it.
- **The menu** (`67_menu`): the left trigger opens one board, O on a keyboard, a button on a telephone. On it: the field book, the season, sunrise, noon, sunset or night, whether the clock runs, a storm, the places, the size, the dark halo while moving, the music, the numbers and a recorded minute. It stands still in the room; one points at it with the right hand and pulls the trigger, or goes over it with the left stick and presses A. While it is up, sticks and triggers are its own (`BL.menuTake`). The older buttons for the same things still work.
- **The field book** (`65_log`): 72 things to come across. It is kept from visit to visit, marks what is new, and can be emptied on the front page. Its last page holds the credits. A page holds as many entries as fit, four when each has its picture, so the book has 8 pages while it is empty and 20 when it is full; a left stick that is held goes on turning them, and the book opens at whatever was written down last.
- **Its pictures** (`66_album`): every entry keeps a picture of what you were looking at when you found it, 512 by 384. It is drawn once more for that, before the eyes get theirs: from where the eyes are, level, turned toward the thing and brought nearer when it is far off (a herd at 45 m fills the picture), never further aside than the land is laid out for the eyes, and without the sign, the book, the menu and the halo. Where the land hides the thing (a hare's eyes are a foot above the ground, and a herd behind a bank counts as looked at), the entry is written as ever and the picture waits until it is in plain view (`BL.clear`). An entry from an earlier visit gets its picture the next time the thing is looked at. The lights and a falling star are gone when their entries are written, so their pictures are taken a little earlier and held. The points come back from the chip through a buffer of its own a few pictures later, so nothing waits; if that fails twice they are read at once, and if that fails too, or anything throws, there are no more pictures on that visit and the game goes on. They are kept in this browser only (IndexedDB `bl-album`, about 50 KB each), are emptied with the book, and can be looked at and saved from the front page.
- **The way in** (`85_wait`): one may enter while the land is being laid out, and waits at a horizon at dusk while the studio's jackalope walks across it. `?app=1`, or a package from Meta's store, enters by itself. When the headset's menu is open the world stands still, it is quiet, and the buttons count for nothing (`BL.asleep`).
- **Without the internet**: every file of the land is fetched by `BL.get`, which waits for a connection and says so (`BL.cut`). `badlands/sw.js` only steps in when the page itself cannot be fetched. It keeps no copy of anything: a new build reaches everybody at once, as before.

### Music

Damon asked for "some sort of peaceful music" at first and for "more peaceful" on December 27, 2026. `79_music.js` plays one of six pieces of four minutes, whichever belongs to the hour, and then for 45 to 95 seconds nothing: a place like this is mostly quiet. It is about 5 LU softer than the harp was, steps back further under a storm and is silent while the visitors sing. If the clock is turned far, the piece fades and one for the new hour comes. A piece is fetched when its turn comes (2.3 MB) and unpacked little by little by the browser's own player, where the harp had taken 80 MB.

| Piece | Hours | What it was asked to be |
| --- | --- | --- |
| `m-dawn` | 4 to 9 | warm soft pads, a rare single note |
| `m-morning` | 7 to 12 | a felt piano, slow and plain |
| `m-noon` | 10 to 17 | a nylon guitar, very few notes over a low tone |
| `m-afternoon` | 13 to 20 | a pedal steel that swells every quarter of a minute, with silence between |
| `m-evening` | 18 to 23 | long quiet tones of strings |
| `m-night` | 21 to 5 | hardly moving, deep and dark |

No words, no singer, and nothing that imitates the music of the people of that land. What the pieces are like was measured (loudness, how often a note begins, whether they are in tune), not judged by ear: nobody has listened to them in the game yet.

### Speed

- **On a PC with a headset** (`17_eyes.js`, measured on Damon's machine): the page's time and the card's time add up, and once a picture comes late Link gives every second beat only. So both eyes are drawn in one walk, into a picture of their own that gets smaller before one is missed.
- **In a headset's own browser** the setting `solo` is used (`SOLO` in `10_world.js`, the table in `90_main.js`): about 0.25 to 0.6 million triangles instead of 4 to 6, one surface's grain on the ground (two where two meet) instead of eight, plainer rock, far trees thinned out evenly and drawn a little larger, two looks into the shadow sheets instead of five, and the chip's own sheets drawn by turns. The ground round you is written down on four sheets, 42 to 900 m wide (a PC has three with twice as many dots to the side), and they share one spare: whichever is worst off is laid out next, ahead of where you run, a strip with every picture, and for a runner the two finest are laid wider (`slimStep` in `30_ground`; `test/keep.py` measures whether they keep up). Beyond them the lean of the land is kept for every two metres (`tFarL`). What a square of ground was given is kept while it stays in reach (`choose` in `40_plants`, `rockyStep` in `42_grass`), so walking asks only the ground that is new. The rules that draw less when frames are missed (`70_stats.js`, checked by `test/pace.py`) come on top. `?q=solo` shows it anywhere, `?q=mid` gives the older, heavier setting. **Look at this setting at full size before calling anything finished**: until the afternoon of December 26 its far land was smooth and its clouds had steps, and nobody had looked.
- **How sharp the picture is in a headset alone** (`70_stats.js`, `soloPace`). Meta's own size for a Quest 3 is 1680 by 1760 dots for each eye. The game begins with 80 % of that to the side, takes a step up every ten seconds in which fewer than one picture in twenty-five is missed, and a step down when one in ten is missed for six seconds running. 70 % is the least. When the smallest picture is as late as the first one was, its size is not the cause: it gets its size back for a minute and a half, and plants are tried by the same rule. Moments in which the page is busy with something else (the clock is turned, a leap to another place) do not count. Until December 30, 2026 it went down to 48 % and hardly ever came back. The edges of the view are drawn a little coarser (`fov`, a third of what the headset can do; two thirds for the two smallest steps); at the full amount one saw a hard line across the ground. The headset is asked to keep the edges when it draws the picture through its lenses (`quality`, WebXR Layers). *My sessions* tells for every minute what it came to, and for how long the clock was turned.
- **Nothing in lumps** (`BL.tick` in `90_main.js`). In a headset alone every picture gets about as much of the chip's own work as the next: a slice of the hills' shadows, one small square of the clouds, a strip of the ground's sheets. While the clock is turned it is twice as much, not ten times. What is not drawn anew yet takes on the new light meanwhile (`uTintA`, `uTintB` in `22_clouds.js`).
- **What stands on the ground stands on the ground one sees.** Its triangles are 12 cm wide round a jackalope in a headset alone (25 until December 30, 2026) and cut across every crest. `standAt` in a shader and `W.near` on the page give the height of the triangles, `groundAt` and `W.ground` that of the land. A plant asks for each of its stems (`aF`), a stone leans with the slope (`lies`), a fence for each of its posts (`fenceVert` in `57_places.js`). Whatever is longer than a few metres needs the ground at more than one spot.
- **Count the triangles.** Over Link the card's time goes with them, not with the points of the picture. `test/weigh.py` says what a picture weighs at 39 places and which plants and stones make it, and fails over 9 million (.9 on a headset alone). A speed measured on the PC's own screen says little about the headset.
- **What the software chip here forgives, a Quest does not.** A picture in half floats loses everything below .00006 there, each colour by itself: the dark sky of a storm broke into flat patches of red, green and blue. So the sky's light is stored a thousand times as strong (`LOUD` in `15_press.js`), and its samplers are `highp`. `?flush=1` makes the software chip do the same, and `test/storm.py` looks at the sky that way. The same numbers end at 65,504: whatever is declared `mediump` and then squared must stay under 255, or the brightest thing in the picture turns black there and nowhere else (the sun, December 30 and 31, 2026; `out8` in `20_sky.js`, `test/bright.py`). Smaller copies of a picture that the chip draws into one another can stay empty there; sum them up on the page (`press.copies`). Whatever is finer than a point of the picture flickers: look noise up (`dice`, `dice3`, `roll3` in `GLSL.dice`, with the size of a point as their last number) instead of reckoning it, let lines widen to a point and pale, and take no bump from `dFdx`.
- Shadows: each of the light's squares has its own short list (`shadeLists` in `40_plants`).
- The page keeps a small diary of its speed in the browser, one line for each minute in a headset, last four visits (`localStorage`, `bl:diary`). It stays on that machine. The front page shows it, with the recorded minutes, under *My sessions*, in letters large enough to photograph in a headset. Players see that button only once they have recorded a minute; a test address shows it after any visit. Visits that broke off stand there too, with what the page was doing (`11_note`).

### Address line

`?place=1..12` `?t=18.5` hour `?day=140` day of the year `?at=x,z,yaw` `?size=hare|person|giant` `?q=low|mid|high` `?rate=30` game seconds to the second `?fresh=1` forget where you were. `?app=1` go into the headset at once. `?sessions` only the numbers of the last visits, without the land.
For tests: `?hold=1&shots=1` step by hand, `?fix=1` never shrink the picture, `?pair=0|1` one walk for both eyes, `?clip=0`, `?size=0|.8` the eyes' own picture, `?kick=0`, `?dome=` size of the cloud dome, `?ani=`, `?way=classic|layer`, `?scale=`, `?crisp=0` without the headset's own sharpening, `?flush=1` faint light is lost and the brightest overflows as on a Quest (in the chip's own pictures, in the film, and in the haze the ground's corners hand on), `?novisit=1` keeps the lights away, `?album=0` takes no pictures for the field book and `?album=sync` reads them from the chip at once, `?shed=0..3`, `?tier=sheet:1024,n:96` single numbers of the setting (the table in `90_main.js`).

### Keys

WASD and mouse, Shift runs, C creeps, Space stands tall, `[` `]` turn the clock (with Shift the days), K next season, P stops the clock, 1 to 9 and 0 places, B next place, G size, O the menu (arrow keys, Enter), L field book, T calls a storm, Q E turn, N numbers, R one recorded minute, M music.
Places 11 and 12 come after the tenth with B.
Headset: left stick moves, right stick turns you and the clock (with the right grip the days), right trigger runs, A stands tall, B next place, X stops the clock, Y size (with the left grip held: a storm), left trigger the menu, with the field book as its first button (while the book is open the left stick turns its pages, and goes on turning while it is held, and the left trigger shuts it), left stick pressed the numbers, right stick pressed the music.

## Tests

```
python3 _badlands/test/look.py /tmp/out 1280x720 "dusk=t=19.6&place=2&size=person"
python3 _badlands/test/emu.py /tmp/eyes.jpg "STICK('left', 0, -1); await F(40); return JSON.stringify(EYES())"     # PC=1 before it: a PC with the headset linked
python3 _badlands/test/pair.py /tmp/pair 900x420 "a=place=4&t=11"     # both eyes in one walk against one after the other
python3 _badlands/test/soak.py 12           # the trail, a wall, and a long simulated walk through the whole year
python3 _badlands/test/pace.py              # the rules that draw less
python3 _badlands/test/near.py              # does a grasshopper or a butterfly fly into the player's eyes?
python3 _badlands/test/heights.py           # does the far land have its heights, and are the smaller copies of that picture right?
python3 _badlands/test/animals.py           # nobody travels lying down or stands in another, feet stand on the ground that is drawn, every animal is one piece
python3 _badlands/test/storm.py             # does a storm get dark, and bright again when it has passed, without patches of colour? Measured on the pictures
python3 _badlands/test/water.py             # does water lie level, on the page and on the chip?
python3 _badlands/test/wade.py              # do feet in the creek sound like water, and only there? Does the water move, and does the ice lie still and silent?
python3 _badlands/test/menu.py /tmp/menu    # every button of the menu, as a hand in the emulated headset uses it, and by keys on the page
python3 _badlands/test/bright.py            # is the sun white where a headset's short numbers overflow, and does every fence post have its own ground?
python3 _badlands/test/music.py             # does a piece for the hour play, is there quiet between two, does it step back for the storm and the visitors?
python3 _badlands/test/finds.py             # does everything lie on its ground, can one see the sea lizard, does the snake find its way?
python3 _badlands/test/album.py /tmp/album  # the field book's pictures: taken, not empty, nothing before the head in them, nothing missing at their edges, kept, shown, emptied; also in the emulated headset. A quarter of an hour
python3 _badlands/test/guests.py            # does anybody appear or vanish in view, is the cliff of Deer Haven closed but for its trails, does the wild jackalope lead somewhere?
python3 _badlands/test/nan.py               # sums without an answer, which a headset's own chip paints black
python3 _badlands/test/work.py              # how long the page itself is busy with a picture: before and after every round of better looks
python3 _badlands/test/weigh.py             # how many triangles a picture has, at 39 places, and what makes them. Before and after every round of better looks
python3 _badlands/test/keep.py              # does a list of plants run full, and does the fine ground keep up with a runner?
python3 _badlands/test/shade.py             # do the light's short lists leave out a shadow?
python3 _badlands/test/wait.py /tmp/wait    # start as a package from the store would, the headset's menu, the way out
python3 _badlands/test/offline.py /tmp/off  # what one sees without the internet, on the page and in the headset
python3 _badlands/test/memory.py            # how much the chip and the page keep, at worst and afterwards
python3 _badlands/test/long.py              # does it grow over thousands of pictures?
node _badlands/test/size.mjs                # the rule that makes the eyes' picture smaller on a PC, only while that helps
```
`test/cost.js` is pasted into the open page on a real PC and says what a picture costs there.
Tests that step the game without drawing anything (`guests.py`, `soak.py`, `keep.py`, `weigh.py`) switch the field book's pictures off (`BL.album.on = false`): a picture of nothing comes back empty, and the album would say so as a fault. A test that draws must also give the browser a breath between two pictures now and then (every 200 at the least), or the chip never gets to say that a field book picture is done.
The others need Playwright and Chrome, and draw in software. They show that the page runs and what it draws. They cannot show how it feels in a headset.

## Whose work is in it

- The ground: U.S. Geological Survey, 3D Elevation Program, laser scan of 2018 to 2020. The junipers and the grass: U.S. Geological Survey, The National Map, aerial pictures (USDA NAIP). Both public domain. Far land: Terrain Tiles, Mapzen and AWS Open Data. Topo sheets: USGS, used to place the trail.
- Stars: Yale Bright Star Catalog, public domain, put into JSON by B. Wrensch.
- The visitors' voices, and the harp piece of the trailer: played from recordings in the VS Chamber Orchestra: Community Edition (CC0, Sam Gossner and Simon Dalzell, github.com/sgossner/VSCO-2-CE).
- The music: made with ElevenLabs Music (`eleven_music_v2_5`) in Damon's own account on December 27, 2026. **It is part of this game and not free to take**: ElevenLabs' terms allow it in an indie game, but not as music that is offered to others. The feet in the creek are made with ElevenLabs too (`eleven_text_to_sound_v3`, January 1, 2027, see `water()` in `audio/sounds.py`). Everything else one hears is recorded.
- Sounds of the place: field recordings from freesound.org, each given to the public domain (CC0). `../badlands/audio/sounds.json` names the recordist of every one.
- The recordings themselves are not in this repository. The top of each script says how to fetch what it uses.
