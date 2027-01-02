# The street becomes a game: brief for everyone who builds a piece of it

Read `BRIEF.md` first (rules, world, budget, `Build`, `WD.solid`, style). This one says how the creature, the breaking and the neighbors fit together.

## What it is

You are the creature. The first one is Mothman, 2.4 m tall, in the real street that stands (`cryptids/block`). You fly over it, look at people until they freeze, dive through a wall at the speed of a car, put out every lamp. Whatever you hit comes apart, and the wreckage stays. People stare, film and run. A little blood: a red burst, a stain that stays, one shoe left standing. Not more.

The player's bar, in his words: "real dialed in", and for the looks "at least 8 out of 10". The street itself is graded 7 to 7.5 by AI helpers who had never seen it. **Whatever you add must look at least as good as what already stands there**: same light, same surfaces, real thickness, real weight. A gray box that flies through the air is a fault, a wall that opens on nothing is a fault, a person who slides is a fault. Look at your own pictures like a hard critic, name the three worst things, fix them, look again.

It must run on a Quest 3 (72 pictures a second) and in a simpler form on a Quest 2 (`WD.low`).

## Who owns what

| File in `src/` | Holds | Owner |
| --- | --- | --- |
| `61_touch.js` | `WD.touch` (what is solid), `WD.hit` (a blow goes to everybody), `WD.after`, `WD.sunDirty` | coordinator |
| `62_bits.js` | `WD.bits`: dust, splinters, glass, sparks, leaves, blood, stains, and heavy bodies that tumble | bits |
| `63_beast.js` | `WD.wear`: the 24 creatures of the museum in the light of the street, worn whole, walking, flying | body |
| `64_wreck_house.js` | `WD.wreck`: houses that break, with rooms behind the walls | houses |
| `65_wreck_things.js` | cars, poles, wires, lamps, hydrants, signs, mailboxes, fences: break, grab, throw | things |
| `66_wreck_trees.js` | trees, bushes, hedges | trees |
| `67_fear.js` | `WD.fear`: what the neighbors do, and what happens to them | people |
| `75_move.js`, `76_powers.js`, `77_show.js`, `90_page.js`, `80_street.js`, `20_light.js` | the player: input, walking, flying, powers, light, page | coordinator |
| `70_sound.js`, `../audio/` | sounds | sound |
| `79_paper.js`, `87_sees.js` | the local paper; what houses hide is left out | coordinator |

Work only in your own files. If a file of somebody else needs a change, say so in your report, or (when it is one line that only adds a hook) message the coordinator. **No git commands that change anything, no pushing: the coordinator commits.** `cryptids/block.js` and `block.html` are built by the coordinator; build your own copy with `try_play.py` (below), never into `cryptids/`.

## The shared words

World: meters, x east, y up, z south. `THREE` r160. Helpers `PI clamp lerp smooth hash dice V3(x, y, z)` are there. `WD.low`: Quest 2. All page sources are joined into one function in the order of the file names, so everything may use everything at run time, but at load time only what stands before it.

```
WD.after.push(async J => { ... })      runs once, when the street stands (houses, plants, things, people are there), before the first picture. J: the description of the place
WD.steps.push((eye, dt) => { ... })    runs every picture. dt in seconds, up to .1; never count pictures
WD.sky                                 'afternoon' 'evening' 'dusk'; may change at any time
WD.blood                               0 none, 1 a little (default), 2 more
```

### The player (coordinator)

```
WD.me = { as: 'mothman' or '' (a person), s: how many times as large as a person's own body the visitor is (1.17 for Mothman; the world is scaled by it, up to 6 later),
  H: height in meters, eye: V3, q: Quaternion of the head, fwd: V3, face: angle around y (as Math.atan2(-fwd.x, -fwd.z)),
  p: V3 the lowest point of the body (feet), v: V3 meters a second, speed (along the ground), mode: 'walk' 'jump' 'fly' 'dive' 'land',
  air: 0 on the ground .. 1 flying, lean: 0 upright .. 1 flat in the air, bank: roll in radians, open: [left, right] 0 wing folded .. 1 spread, beat: [left, right] -1 .. 1 (wing up .. down), 
  hands: [left, right] each { on, p: V3 (palm), q: Quaternion, v: V3 (m/s, in the world), grip 0..1, trig 0..1, g, t: pressed, gHit, tHit: pressed in this very picture, held: what it holds or null },
  first: true when seen from inside (VR), false when the camera stands behind it }
```

### What is solid (coordinator, `61_touch.js`)

```
WD.touch.floor(x, z, y)        { y, what, who }: the highest surface at or below y (plus a step of .4 m): ground, roof, porch, car. what: 'ground' 'house' 'thing'
WD.touch.push(p, r, h)         moves the point p = V3 (feet of an upright body, radius r, height h) out of walls, trunks, cars; returns { what, who, n } or null
WD.touch.ray(o, d, max, o)     { t, at: V3, n: V3, what: 'ground' 'house' 'thing' 'tree' 'person', who } or null. who: the house of WD.homes.list, the thing of WD.stuff.list, the tree of WD.plants.near, the person of WD.crowd
WD.touch.asks                  { house: { floor(q, x, z, y), push(q, p, r, h), ray(q, o, d, max) }, thing: {...}, tree: {...}, person: {...} }: put your own answers here for what has been broken. Each may return undefined: "as if it were whole"
```

### A blow (coordinator, `61_touch.js`)

```
const got = WD.hit({ at: V3, dir: V3 (length 1, where the force goes), power, r, kind: 'claw' 'ram' 'dive' 'stomp' 'thrown' 'blast' 'fall', by: 'me' 'thing' 'rival', what: what strikes, if it is a thing })
```
It asks every hitter: `WD.hitters.push({ name, hit(h) { ...; return 0..1 } })`. The number says how much of the striker's speed you take away (glass .1, a door .3, a wall .7, a car .6, a thick trunk .9); 0: you were not touched. A hitter makes its own noise, dust and pieces, and tells the neighbors (`WD.fear.noise`).

A blow of one's own body (`claw`, `ram`) that meets nothing goes on down to what stands below it, when the creature has grown (`WD.powers.sink(at, r, no)`, `76_powers.js`); then `h.sunk` is true and `h.at` is the place it found. `WD.stats` (`79_stats.js`) counts.

**power**: 1 = one blow of the claw of a creature of 2.4 m: breaks a window or a door, tears a hole of half a meter into the outer wall, dents a car, kills a person, bends a mailbox. 3 = Mothman's dive at 35 m/s: a hole of 1.3 to 1.6 m through wall or roof, throws a car three meters, snaps a pole or a trunk of 25 cm. 10 = a creature of ten meters: a third of a house. **r**: how far it reaches around `at`, in meters; the caller sets it.
A blow comes often (two claws, five times a second). A hitter answers in under 2 ms; what takes longer is cut into slices over the next pictures (`WD.steps`), or done ahead while the creature comes near.

### Drawn once before one arrives (coordinator, `90_page.js`)

A graphics chip needs up to a second to get ready for a kind of surface it has never drawn: in the live page the first hole in a wall held the picture for .7 seconds. So `WD.once()` draws everything once behind the front page. It shows every mesh that stands in `WD.scene` unseen for that one picture, and the meshes that the functions in `WD.warm` give back:

```
WD.warm.push(() => [mesh, ...])      one mesh for every material (shader) that only appears later: with a triangle or two, its real material and the attributes and instancing it will have. They are taken out again afterwards
```
To see what still comes late: `WD.R.info.programs.length` before and after your blow. `userData.cold = true` on a mesh keeps it out.

Better: `python3 try_first.py REPO "as=NAME&sky=evening"` plays near a neighbor, a car and a house and names everything that the chip meets for the first time only then; the list must be empty. On a real chip: `?salt=N` (any number not used before) makes every program new, as on a first visit after an update; then no picture may take longer than 30 ms. This found the hair and lashes of the neighbors, which show only close by: the first one who came near held the picture for 1.3 seconds on a PC.

### What houses hide (coordinator, `87_sees.js`)

`q.hid` (a house of `WD.homes.list`, a thing of `WD.stuff.list`) and `p.hid` (a plant) are true while nobody at about the player's eye can see it past the walls: then it is not drawn, and nothing else changes: it still stands there, can be hit, throws its shadow. A house with a hole in it (`WD.wreck.by.get(q).seen`) hides nothing. A picture from another eye goes through `WD.sees.whole(f)`. `?sees=0` turns it off. The houses of a town are drawn in pieces out of one long list (`WD.gather` in `85_place.js`).

To look at a street other than Brookside without the net: `places/12zz_town.js` and `places/12zz_city.js`, how is written at their top.

### Bits (`62_bits.js`)

```
WD.bits.burst(kind, { at, dir, speed, spread: 0..1, n, size, life, color })   kinds: dust smoke splinter glass brick shingle siding plaster leaf twig spark ember dirt grass water steam paper metal blood cloth
WD.bits.stain(kind, { at, n, size, turn })                                     kinds: blood soot oil wet crack. On ground, roofs, walls; stays, the oldest ones go when there are too many
const b = WD.bits.fling(object, { v, w, half: [x, y, z], mid: [x, y, z], mass, bounce, grip, life, keep, on(b, at, speed, what) })
     a heavy thing on its own: flies, tumbles, strikes ground and houses, comes to rest and lies. object: a THREE.Object3D that already stands where it starts. half: half its size in its own axes, mid: the middle of that box in its own axes
     b.at, b.q, b.v, b.w, b.rest; b.hold(true) while a hand carries it (then set b.at and b.q); b.gone()
```

**In detail** (what the bits builder added):
- burst: `at` and `dir` may be V3 or [x, y, z]; `color` '#rrggbb', [r, g, b] 0..255 or THREE.Color. `r`: how wide the place is that it comes from, in meters (a hole of 1.5 m: r .7). `for`: seconds that it goes on (a hydrant: `burst('water', { at, dir: [0, 1, 0], for: 8 })`, a torn wire: `burst('spark', { at, for: 3 })`); then it gives back { at, dir, stop() }. One more kind: fire.
- stain: `n` only for walls and roofs. `dir`: the direction of the blow, the drops lie that way.
- fling: the object keeps its place in the scene, mesh or group. `b.at` is the MIDDLE of its box, also while `b.hold(true)`. `shape`: 'box' 'rod' 'wheel' 'car' (rod and car are found by their size; say 'wheel' for a wheel, it rolls). `done(b)` when it has come to rest. `life`: seconds it lies before it sinks away (without: it stays). `b.kick(at, push)` with push = mass x speed, `b.wake()`, `b.gone()` takes the object out of the scene, `b.gone(true)` leaves it standing.
  `on(b, at, speed, what, who, n)`: what is 'ground' 'house' 'tree' 'thing' 'body', who = the house, tree, thing or other body, speed in m/s against the surface. Called once for each blow, BEFORE it is thrown back. If on() gives back a number 0..1, it broke through and loses that share of its speed: hand back `WD.hit(...).stop` directly. Without a number it bounces off.
  Things larger than about half a meter throw a moving shadow by themselves while they fly, and where they come to rest they go over into WD.casts and WD.sunDirty by themselves: do not register them again (`shade: false` turns that off, `dark`: a material for objects with a vertex shader of their own).
- tumble: `WD.bits.tumble(A, i0, i1, dt)` with A = { p, v, q, w, r, state, half } gives back how many still fly. `half` (Float32Array, 3 for each, half sizes in own axes) makes a board lie flat on its broad side; without it each piece counts as a cube of half size r. Optional `A.drag` (per meter, .03 a stone, .1 a board), `A.bounce`. state: 1 flies, 2 lies; set it to 1 again and it falls again.
- pieces and bodies ask `WD.touch.asks.house.push` (null: a hole, they fly through) and `.floor`, and read WD.touch.maps, so WD.touch.set(...) counts at once. After a hole in a roof or floor: `WD.bits.stir(x, z, r)`, then what lies there falls. `WD.bits.count()` tells how many are alive.

### The neighbors (`67_fear.js`)

```
WD.crowd                       the list: { who, step(dt, eye) }; who.p is the person of 60_people.js
WD.fear.noise(at, loud)        something was loud there; loud = how far it is heard, in meters (glass 25, a wall 70, a crash 120)
WD.fear.near(x, z, r)          who stands there: [w, ...]
WD.fear.freeze(w, seconds)     the red stare met them
WD.fear.call(at)               the creature called: everybody within 70 m turns and looks
WD.fear.take(w, i)             hand i has them; .drop(w, v): let go with the speed v
WD.fear.hurt(w, h)             a blow h as above
w.state                        'calm' 'stare' 'film' 'run' 'hide' 'frozen' 'held' 'fly' 'down' 'gone'
```

### Things in the hand (`65_wreck_things.js`, `64_wreck_house.js`, `66_wreck_trees.js`)

`WD.grabs.push({ name, find(p, r, me) -> { d: distance, weight, take(i) } or null })`: when a hand closes, the coordinator asks everybody and takes the nearest that is not too heavy. `take(i)` returns `{ move(p, q, dt) (every picture, palm and turn of the hand), drop(v, w) (let go with this speed) }`.

### The local paper (coordinator, `79_paper.js`)

What the town says about it afterwards. While one plays, a neighbor who films takes the picture: `WD.paper.shoot(eye, 'neighbor')` draws the street once as that phone sees it, if the creature is large in it, faces it, nothing is in between and something is going on. Only the best picture is kept. `WD.paper.tally()` counts what broke, from the street as it stands. `WD.paper.page()` sets the front page of a made-up paper (its name is always "The <town> Porch Light"): headline, story, damage, small ads, all with the real names of the streets. It is there when one leaves the headset, behind a button on the front page on a PC, and hangs before both players when a match is over. A new creature needs a sentence in `SAW`: what a neighbor says it looked like. No real person is quoted, and nobody is named.

### Two on one street (coordinator, `78_rival.js`)

`WD.rival` is the other player or null: a plain object with the fields of `WD.me` (`as, s, H, eye, q, fwd, face, p, v, speed, mode, run, air, lean, bank, open, beat, hands, act`) and `stare`, `life`. It moves a tenth of a second late. Every blow of `WD.hit` with `by: 'me'` that met something is struck again on the other side with `by: 'rival'`: so whatever breaks must break in the same way from the same blow (the same net of cells for the same house, no dice for what matters). What flies afterwards may differ.
Whoever strikes says whether a blow met the other one, whoever is struck says what it did. What an attack without a blow does to the sufferer (a stare, the dark) is worked out on the sufferer's own page from `WD.rival`.
`WD.net.on`, `.friend`, `.host` (this page thinks for the neighbors), `.life`, `.wins`. The bytes are a matter of that file alone: at most 64 a message, some 40 messages a second.
Try both sides at once: `WORKERD=.../workerd python3 _cryptids/test/duel.py OUT.jpg mothman bray SCRIPT.py`.

**Heavy things for two** (what the things builder added, `65_wreck_things.js`):

```
WD.ruins.pack()                   about ten times a second: at most 60 bytes about what MY player moved (heavier than 30 kg, or lighter if it was in the hand), or null. After someone new has come it waits until the old blows are over there, then it tells where everything lies
WD.ruins.unpack(buffer)           the other page: brings its own piece there within .3 s; what flies gets the speed that was told
WD.ruins.inHand                   [number, number]: what the other one holds in his left and right hand, -1: nothing
WD.ruins.carry(number, p, q)      once a picture for each hand of the other one with a number: the thing follows that hand (p: V3, q: quaternion, the same two that the other page gives to held.move)
held.number                       the number of what a hand of mine holds (-1: a tree, a person)
```
Whoever moved a thing last tells where it is. A thing in my own hand is never taken from me by a message. Trees and people are not in it.

**Wires** (`65_wreck_things.js`): `WD.ruins.wire(at, r, power)` gives back how many: every wire that passes within r of at (V3) comes loose and tears there, power .5 for a thin one, 1.5 for a thick cable. Live ones flash, and the lamps within 45 m go out a moment later. Whatever falls through wires calls it. A blow of `WD.hit` higher than 2.6 m does the same by itself.

**For the powers of single creatures** (`65_wreck_things.js`, end of the file):
```
WD.ruins.shove(at, dir, speed, r, by)   a current, a jet, a gust: what is loose or light goes with it, cars a little. How many it moved
WD.ruins.hold(q, by)                    a thing or a piece in the hands of somebody without hands (a flood): { piece, weight, half, move(place, turn, dt), drop(speed, spin) }
WD.ruins.tilt(q, { x, z, hx, hz, side, deep, d, by })   a car goes down into a gap beside it
WD.ruins.readyStep(q)                   makes a car ready in slices of a millisecond, true while there is more to do: call it before you do something large to a car that nobody has come near
WD.ruins.toss(q, speed, spin, by)       a car or a thing off its place at once: a kick, a gust, a tail. Gives back the piece
WD.ruins.rest(p, x, y, z)               the other page says where a piece came to rest: it slides there
WD.ruins.spring(at)                     water shoots up there; WD.ruins.springs: where it does right now
WD.ruins.rock(at, size, seed), .hurl(p, speed, spin, by)   a boulder like any other heavy thing, and off it goes
WD.ruins.rocksReady()                   its four forms are made ahead, one in a picture: call it once when somebody who throws them is chosen
WD.ruins.fire({ at, w, h, t, n, rise, smoke }), .burn(q)   a fire (ten at once, the oldest goes), a car begins to burn; .hot(q, d): its paint burns, d more (0..1)
WD.ruins.brand(at, n, w, t)             a mark that glows and cools within t seconds, on a wall, a car, a post
WD.ruins.flash(at, w, t, color)         a short light. .light(x, y, z, w, a, color, w2, a2): a halo and its shine on the ground for this one step. .mist(x, y, z, w, a, seed, big): a puff of spray for this one step
```
by: 'me' or 'rival': whose it is; only what is mine is told to the other page.

### Light (coordinator, `20_light.js`, `80_street.js`)

```
WD.sunDirty(x, z, r)           what throws a shadow there has changed: that part of the shadow map is drawn anew, soon. Keep WD.casters true: what is gone must not be in it, what lies there now should be (WD.casts(mesh))
WD.moves(mesh, darkMaterial)   what flies or walks throws a shadow of its own, drawn for every picture. Only large things
WD.lampOff(lamp)               this lamp (of WD.stuff.lamps or a house) is dead: its pool of light and its glow go out
WD.dark                        0..1: Mothman's blackout. All lamps are off; what you light yourself (sparks, fire) still shines
```

### Sound (`70_sound.js`, `../audio/`: sound)

```
WD.move.say(name, { at, gain, rate, man, who, for })   null when there is no such sound (yet): so write say('song', o) || say('call', o)
const h = say(name, { at })                             a round goes on until h.stop(seconds). h.move(place) and h.level(0..1) once a picture. Without at: in one's own head
```
A name with several takes chooses by itself and never repeats at once. In one's own head a call is softer than at a place, so give `at` only for what others do. Each creature has a tape of its own, fetched as soon as one of the two players is that creature: what stands below for it only sounds then. Head of `70_sound.js`: the rest of the words. `python3 -I _cryptids/audio/game_check.py NAME` says how long and how loud each one is.

**There for everybody.** Steps: `step_` `big_` + asphalt grass gravel porch shingle, `land_soft land_hard take_off thud_grass thud_asphalt`. Air: `whoosh cloth wing_beat wing_open wing_fold`. Wood: `knock creak wood_snap wood_fall beam_fall wall_break siding roof_crack crash_wall crash_roof collapse pole_snap branch leaves tree_fall`. Stone: `brick stone rubble`. Glass: `glass_crack glass_break glass_pane glass_settle`. Metal: `metal_hit metal_dent metal_drag hubcap garage mailbox sign car_open car_close car_alarm crash_car car_land car_pop horn`. Claws: `claw_wall claw_metal claw_ground claw_body body_hit body_fall wet`. Water: `splash`, rounds `hydrant hose`. Fire and wires: `spark transformer lamp_die power_down power_up wire_whip`, rounds `arc fire fire_small`. People (man: true or false): `gasp scream scream_man shout breath run_away`, round `panic`. `boom_low` under everything heavy. `bird dog_far`.

**The creatures.** (n) takes, seconds. R: a round. By itself: the far one from 45 m on. *there*: on the tape already; the others keep these names and about these lengths, whether they are there or not. FIRST, SECOND, LAST: the three powers. What has a beginning, a round and an end is called `mist_on` `mist` `mist_off`: play the first, start the round a third of a second later, stop it with `h.stop(.3)` and play the last.

| Creature | Names |
| --- | --- |
| Bray *there* | `howl` (3) 2.2, far by itself; `growl` (4) 1.3; `snarl` (3) 1.6; `pounce` (3) .7; `paw_`+ground (6) .3; `heartbeat` one beat (4); `hunt` R, ends after 20 s |
| Medusa *there* | `hiss` (4) 1.3; `snake_strike` (4) .4; `snake_bite` (3) .3; `stone_turn` (4) 1.3; `stone_break` (4) 1.1; `gray` 2.7; `slither_`+ground (4) .9; `glide_grass glide_road` R |
| Minotaur *there* | `bellow` (3) 2.2; `snort` (5) .9; `hoof_`+ground (6) .5; `horn_hit` (4) .5 (comes by itself with a ram); `toss` (3) .8; `skid` (3) .8; `labyrinth` 3; `maze_down` 2.1; `charge` R |
| Siren *there* | `siren_song` R 16.6, up to 12 m as loud as at her side; `siren_call` (3) 2.6, far by itself; `high_note` (2) 2.4: .3 s of breath, the voice from .33 s on, it breaks off at 1.73; `glass_ring` (3) .5; `tail_road tail_grass` (4) .5; `tail_splash` (3) .9; `sea_in` 4.1: it draws back, from 1.3 s on it rolls in; `sea` R; `rock_up` (3) 1.4; `fog_horn` (2) 3.7; `dream` (man: true or false, 2 each) .8 |
| Circe *there* | `wand` (3) .4; `pig_turn` (4) .8, the pig squeals at .4; `pig_back` (3, man) .8, the cough at .4; `pig_squeal` (5) .4 to .7; `pig_grunt` (6) .2 to .5; `pig_held` (3) 1.2; `trot_road trot_grass` (4) .35; `pigs` R; `cup_throw` (2) .4; `cup_land` (3) .7; `wine_fizz` (2) 1.5; `circe_call` (3) 1.2; `circe_spell` 2.75 |
| Jersey Devil *there* | `shriek` (4) 1.4, the front from .15 s on, far by itself; `jersey_call` (3) 1.8, far by itself; `jersey_snort` (3) .6; `clop_`+ground (6) .3; `gallop_roof` R; `wing_snap` (8) .33; `chimney_in` (3) .9; `chimney_run` (2) 1.35, inside the flue; `chimney_out` (3) 1.15; `fire_catch` (3) 1.2; `clop_fire` (4) .4, a hoof that leaves fire; `roof_fire` R |
| Van Meter Visitor *there* | `beam_on` (2) .6; `beam` R; `beam_off` (2) .6; `scorch` (4) .9, where the light touches; `stench` (3) 1.6; `stench_cloud` R; `cough` (man, 3 each) .9; `wing_leather` (8) .5; `visitor_call` (3) 1.95, far by itself; `talon_`+ground (6) .3; `shaft_open` (2) 3.3; `shaft` R, breath from below; `climb_out` (2) 1.6 |
| Cerberus *there* | `bark` (4) .7, three at once, a blow, far by itself; `bark_one` (6) .45; `snap3` (3) .6; `snarl3` (3) 1.5; `argue` (2) 1.8; `hound_`+ground (6) .35; `earth_break` (3) 1.1, a hand comes up; `graves` 4.2, the whole street, they groan from 2.3 s on; `moan` (man, 4 each) 1.1 to 2.3; `moans` R; `bones` (4) .5 |
| Bigfoot *there* | `foot_`+ground (6) .5, quiet; `wood_knock` (4) .8 to 1.3, once or twice, the woods answer, far by itself; `whoop` (3) 2.3, his call: up from a growl for 1.4 s, then the echo, far by itself; `ape_roar` (3) 2.6, far by itself; `ape_grunt` (4) .6; `rock_out` (3) 1.4, the turf breaks, free at .4 s (`rock_wrench` is the same); `hurl` (4) .7; `boulder_whistle` (3) .9, on its way down, loudest at the end: start it .9 s before it strikes; `boulder_land` (6) 1.1 on earth; `boulder_road` (4) 1.2; `hide` `unhide` (3) 1 |
| Cyclops *there* | `giant_`+ground (6) .7; `stomp` (3) 1.9; `cyclops_roar` (3) 2.9, far by itself; `cyclops_grunt` (4) .9; `bus_lift` (2) 1.9; `house_creak` (2) 1.7, he takes hold of it: beams, cracks; `house_out` (2) 4.2, it breaks out at once, then pipes, water, falling earth; `house_land` 3.9; `rock_out` `hurl` `boulder_whistle` `boulder_land` `boulder_road` as Bigfoot |
| Poseidon *there* | `trident` (4) .75; `crack_run` (2) 3.1, a blow every .12 to .26 s, each farther off; `flood` R 12.6, the wall of water with what it carries; `flood_in` 4.6, it swells at once, breaks at 1 s, holds until 3 s; `flood_out` 4.8, it runs off, a gurgle from 1.5 s on; `jet` R 6.6, hoses on asphalt and sheet metal (`arc` is the live wire); `hydrant_burst` (3) 1.5; `wave_hit` (4) 1.3; `puddle` (6) .45, a bare foot in water; `drip` (6) .4; `flood_call` (3) 2.6, a shell, far by itself |
| Talos *there* | `talos_step` `talos_step_grass` `talos_step_gravel` `talos_step_shingle` (6) .7; `talos_heat` (2) 1.7; `talos_glow` 4.5, the fire breaks out at 2.4 s; `talos_cool` 3.4, it goes out; `furnace` R 9.2, the fire in his chest; `sizzle` (4) 1.1; `quench` (2) 1.6, water on hot bronze; `rock_out` (3) 1.4, the turf breaks, free at .4 s; `talos_throw` (3) .7; `boulder_land` (6) 1.1 on earth; `boulder_road` (4) 1.2; `bronze_creak` (6) .4 to .7; `bronze_hit` (4) 1.1, when he is struck; `talos_call` (3) 2.9, far by itself |
| Hodag *there* | `hodag_call` (3) 2.1, a bull with a frog in it, far by itself; `stump_`+ground (6) .35, four short heavy legs; `hodag_snort` (4) .75; `hodag_hurt` (3) .55 to .75. FIRST: `tail_rattle` (3) .65, the tail comes up; `spikes_off` (4) .55, a handful flies; `spike_wood` `spike_metal` `spike_road` (4) .25, where one sticks. SECOND: `plow_hit` (3) .85, his forehead meets the car; `plow` R 5.8, he pushes it over the road; `plow_off` (2) 1.1, it comes loose. LAST: `fuse` R 4.2, it burns; `gulp` (2) .65 to .85, he swallows it; `belly_boom` (2) 2.1, it goes off in him, dull and deep; `hiccup` (5) .95, each with a small blast at .2 |
| Chupacabra *there* | `chupa_call` (3) 1.4, thin and hoarse, far by itself; `bare_`+ground (6) .25, almost nothing; `chupa_hiss` (4) .7; `chupa_hurt` (3) .6; `goat` (4) .9, a goat somewhere. FIRST: `fang` (3) .25 to .4, two teeth; `drain` R 4.8; `drain_off` (3) .6, it lets go; `heal` 1.4, what was open closes. SECOND: `spring` (3) .6, off the ground; `leap_air` (2) 1.2, over the roof; `leap_down` (4) .25. LAST: `quills_up` (2) .8, every spike rises; `quills_off` (2) 1, all at once; `quill_hit` (6) .1 to .15 |
| Flatwoods Monster *there* | `flat_call` (3) 1.9, a hiss that turns into metal, far by itself; `drift` R 8.2, how it moves (`h.level` with the speed); `pleats` (5) .7, pleated metal, when it turns; `flat_hurt` (3) .75. FIRST: `mist_on` (2) 1; `mist` R 6.2; `mist_off` (2) .95; `mist_burn` (4) .95, where it touches. SECOND: `wall_in` (2) 1.1; `wall_inside` R 5.4, the house hums; `wall_out` (2) 1.1. LAST: `fireball_call` 1.2; `fireball_fall` 3.2, lower and louder, loudest at the end: start it 3.1 s before it strikes; `fireball_hit` (2) 3.7 |
| Lizard Man *there* | `lizard_call` (3) 2, an alligator, far by itself; `scale_`+ground (6) .4, wet feet with three toes; `lizard_hiss` (4) .9; `lizard_hurt` (3) .85. FIRST: `roof_rip` (3) 1.4, a car's roof comes off; `roof_block` (4) .4 to .75, a blow on the roof that he holds; `roof_drop` (2) 1.1; `chrome` (4) .45, a strip of chrome. SECOND: `tail_sweep` (3) .9, over the road; `tail_smack` (4) .55, what it meets. LAST: `swamp_in` 4, the road grows soft; `swamp` R 11.4; `swamp_sink` (3) 1.5, something goes down in it; `swamp_out` 3.2 |
| Frogman *there* | `frog_call` (3) 1.3, far by itself; `flipper_`+ground (6) .3, wet webbed feet; `frog_hop` (4) .45; `frog_croak` (6) .45; `frog_hurt` (3) .55. FIRST: `wand_spit` R 6.8, the wand crackles over his head (`wand` is Circe's); `wand_bolt` (4) .55; `wand_strike` (4) .55, where it strikes. SECOND: `tongue_out` (3) .3; `tongue_stick` (4) .2; `tongue_back` (3) .4. LAST: `friends_call` 2.6, he croaks, two answer from under the bridge from 1.1 s on; `friends_up` (2) 1.5, they climb out of the water; `friend_croak` (6) .45, a lower and a higher one; `friends_gone` 1.3 |
| Mongolian Death Worm *there* | `worm_call` (3) 1.9, a throat without a mouth, far by itself; `burrow_road` `burrow_grass` R 6.4, earth that moves under the street and under a lawn; `worm_up` (3) 1.2, out of the ground; `worm_down` (3) 1; `worm_sway` (5) .7, wet skin, when it bends; `worm_hurt` (3) .85. FIRST: `acid_spit` (4) .6; `acid_jet` R 5.2; `acid_hit` (4) .7; `acid_eat` (3) 1.8, it eats through metal and tar. SECOND: `floor_burst` (3) 1.6, up through a floor. LAST: `wires_live` 2.7, a crack of lightning that runs on from pole to pole: at 0, .36, .81, 1.06, 1.52, 1.75 and 2.18 s; `wires` R 7.4; `wires_dead` 1.3; `worm_shock` (4) .5, a blow from far away that nobody sees |
| Fresno Nightcrawler *there* | cloth and almost nothing else: `fresno_call` (3) 1.1, a breath through cloth, far by itself; `linen_`+ground (6) .25 to .35; `fresno_hurt` (3) .55, a seam; `camera` (3) .6, a security camera that turns after it. FIRST: `kick` (3) .4, a trouser leg that cracks; `kick_car` (3) 1.3, the car goes over. SECOND: `legs_long` (2) 1.8, cloth that grows; `stilt` (6) .45, a step from high up; `legs_short` (2) 1.1. LAST: `static_on` .85; `static` R 6.6, meant for one's own head: without `at`; `rewind` (2) 1.1, a tape that runs back; `static_off` .75 |
| Hydra *there* | `hydra_call` (3) 2.3, many throats, far by itself; `lumber_`+ground (6) .65, a clawed foot and the tail dragged after it; `hydra_hiss` (6) .65, one head; `quarrel` (3) 1.4, two that do not get along; `neck` (4) .35 to .45, one that stretches; `hydra_hurt` (3) .95. FIRST: `bites3` (3) .8, three jaws, one after another; `bite_one` (5) .3. SECOND: `poison_on` (2) .9; `poison` R 6.2; `poison_off` (2) .7; `poison_burn` (4) .8, where it touches. LAST: `heads_up` 3, neck after neck tears itself out, a new throat every .36 s from .6 s on; `heads` R 8.6, twice as many; `heads_down` 2.1 |
| Chimera *there* | `chimera_call` (3) 2, the lion, the goat and the serpent, far by itself; `lion_`+ground (6) .35; `lion_growl` (4) 1; `goat_bleat` (4) .85, the one in the middle; `chimera_hurt` (3) .9. FIRST: `fire_on` (3) .8, breath, then it catches at .25; `fire_breath` R 6.2; `fire_off` (2) .8; `fire_touch` (4) .85. SECOND: `serpent_strike` (4) .25 to .45, the tail, backward; `serpent_bite` (3) .3; `serpent_hiss` (4) .85. LAST: `three_on` 2.5, each draws breath in its own voice, it catches at 1.7; `three_fires` R 7.4; `three_off` 1.4 |
| Harpy *there* | `harpy_call` (3) 1.5, far by itself; `plume_beat` (8) .4, large feathered wings; `plume_open` `plume_fold` (3) .55; `perch_`+ground (6) .3, a bird's feet; `harpy_laugh` (3) 1; `harpy_hurt` (3) .75; `plate` (3) 1, an empty plate that comes to rest. FIRST: `snatch` (4) .45, claws that close in passing; `let_go` (3) .45. SECOND: `gust` (3) 1.6, drawn in for .3 s, then the wall of air; `gust_car` (2) 1.5, one that turns over in it. LAST: `twister_on` 3.7, dust first, it turns from 1 s on, boards fly in it from 1.9 s on; `twister` R 9.6; `twister_hit` (6) .2 to .45, what flies in it strikes; `twister_off` 3.9 |
| Arachne *there* | `arachne_call` (3) 1.6, far by itself; `eight_`+ground (6) .3, eight feet, one after another; `silk_sing` (5) .9, a finger along a taut thread; `loom` (3) .6; `arachne_hurt` (3) .55. FIRST: `web_throw` (4) .4; `web_stick` (4) .35; `web_pull` (5) .75, somebody pulls against it, and it sings; `web_tear` (4) .7, he breaks through. SECOND: `thread_up` (3) .6, to a roof; `thread` R 7.2, she is drawn along it; `thread_off` (3) .5, it is cut. LAST: `weave_on` 1.3; `weave` R 7.6; `weave_shut` 3.3, ten threads down the street within 1.9 s, each farther off, drawn taut together from 1.7 s on, shut at 2.8 |

## Budget for all of the game together, both eyes, Quest 3

Now, without the game: 103 draws, 905,000 triangles. The game may add at most 50 draws and 150,000 triangles in the worst moment: the creature 4 draws and 25,000; bits 10 draws and 25,000; two houses open at once 8 draws and 50,000; things 14 draws; trees 6 draws; people as they are. Quest 2: half of it. Blended surfaces that fill the view (dust, smoke) cost most of all on these headsets: few, small, short, and gone close to the eye (under 1.2 m). No `discard` in materials that cover much of the picture. No allocation in the loop that adds up: reuse vectors and arrays.

## How to look at it

`_cryptids/world/try_play.py`: the whole page, joined from `src/` in memory, in a browser without a screen; the clock stands still between your commands. Read its first lines. One picture of the whole street takes most of a minute on this machine, so make one run give you several pictures, and use `skip=` to leave out what you do not need. `stage.py` for a single thing in the real light is faster still. Both wait in line when somebody else draws. Pictures of 960 x 540 are enough.
For movement look at a row of pictures (every tenth of a second or so) in one sheet. Numbers help: is the foot still while it stands, does a piece end up in the ground, how long does the longest step take.

Report at the end: what is done, how to call it, what it costs (triangles, draws, milliseconds of the longest step), what is still weak, honestly. Do not contact the player.
