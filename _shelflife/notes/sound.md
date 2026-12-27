# Sound: ids and how to play them (sound owner; recordings only, all CC0)

`SL.SOUND.play(id, { x, y, z, vol, rate, loop, force }) -> handle` (never throws; before the first press of a button it returns a handle that is silent)
- without x, y, z the sound is in the player's own head (cough, page, eating). With them it stands in the store and the hall answers
- `vol` 1 is the natural level, `.3` a quiet one. `force` 0..1 for `hit:` and `drop:` picks the hard or the soft recordings and the level by itself
- handle: `.stop(fade = .15)`, `.move(x, y, z)`, `.vol(v)`, `.rate(v)`, `.done`. `SL.SOUND.stop(handle or id)`; ids marked *loop* go round until stopped if `loop: true` is given; without it they last a few seconds (`secs`), longer if asked for again
- unknown ids fall back: `join:tin` -> `put:tin`, `hit:sponge` -> `hit:soft`, `can_open` = `can:open` = `canopen`, and at last nothing at all (listed in `SL.SOUND.missing`)
- `SL.SOUND.keep(key, id, { x, y, z, vol, rate })`: a loop that lives as long as it is called at least every 2 s. The player does this by itself for everything in `SL.W.items` that is lit, running or boiling (`noThings = true` turns it off)
- `SL.SOUND.mat(productId)` -> the material of a product

Materials (after `pick:` `put:` `drop:` `hit:` `join:`): `tin glass plastic card bag paper wood metal cloth produce soft` (also taken: `can box foil leather rubber ceramic food stone sack tool`)

| group | ids |
| --- | --- |
| feet | `step` (= `step:vinyl`) `step:concrete` `step:gravel` `step:card` `step:soil` `step:wet` `step:metal` (ladder, roof) `step:rug` `step:glass` |
| cart | `cart:roll` *loop* (= `cartroll`) `cart:rattle` `cart:hit` |
| hands and tools | `tape` `tear:card` `tear:paper` `tear:cloth` `tear:bag` `velcro` `cut` (scissors) `cut:knife` `cut:food` `saw` `hammer` `drill` `screw` `ratchet` `zip` `spray` `spray:can` `rope` `sand` (scraping) `broom` `dig` `plant` (seeds) `watering` `write` `page` `book` `wash` |
| packs | `can:open` `can:tab` (drink can) `bottle:open` `bottle:close` `cork` `jar:open` `bag:open` `box:open` `pills` |
| breaking | `glass:crack` (cracks but holds) `glass:break` `glass:big` (a pane comes down, long tail) `glass:screen` (television) `glass:step` (= `step:glass`) `ceramic:break` `jug:split` `splat` `shelf:hit` (something heavy lands among goods) |
| pouring, tearing, seating | `pour:soil` *loop* `pour:grain` *loop* `pour:water` *loop* `spill` `tear:sack` `sweep` (broom with glass) `gas:screw` `clunk` (metal seats) `snapin` (plastic seats) `battery:door` |
| liquids | `pour` `fill` `splash` `drip` `water:run` *loop* `toilet` `drink` `gulp` |
| eating | `eat` `eat:crunch` `eat:soft` `eat:chips` |
| fire, heat | `match` `lighter` `fire:small` *loop* `fire:big` *loop* `fire:start` `fire:out` `boil` *loop* `sizzle` *loop* `steam` `whistle` (kettle) `gas` *loop* (camping stove) `extinguisher` |
| power | `switch` `battery` `click` (torch) `plug` `crank` *loop* `radio` *loop* `fan` *loop* `alarm` *loop* (smoke alarm) `spark` |
| store | `glass:break` `wood:break` `door:open` `door:close` `door:creak` `grille` `chain` `knock` (at the grille) `snap` (a trap) `shelf` `thunder` `thunder:far` `creak` (far, overhead) `plane` |
| animals | `fly` *loop* `fly:by` `rat` `bird` `cat:meow` `cat:purr` *loop* `owl` |
| body | `gasp` `cough` `yawn` `sneeze` `shiver` `breath` `sick` `snore` *loop* `heart` *loop* |
| moments | `success` `found` `newday` `danger` `death` |

Always on: `ambience({ hour, rain, wind, smell, dread, fire })` a few times a second (all 0..1 but hour; it does the beds, the far noises, thunder and the music by itself), `listener(matrixWorld)` every frame, `room(id)` when the room changes, `sleep(on)`, `unlock()` from the first press, `load()` once, `music(on or 0..1)`, `hush(on)` (suspends everything), `volume(0..1)`.
Thunder comes by itself when rain is over .6: `SL.on('lightning', d => ...)` is told first (`d.near` 0..1), the noise follows after `d.wait` seconds. `noThunder = true` turns it off, `SL.SOUND.thunder(near)` makes one.
`SL.SOUND.name(id)` tells which recording a word ends up with. All words that the simulation uses today are covered.

## Making it again
`bash audio/fetch.sh DIR` (4 GB), `python3 audio/sounds.py DIR [feet stuff tools packs heat store thunder alive broken loops beds hall]`, `python3 audio/music.py DIR [day night danger touches]`, then `python3 audio/check.py` (levels, clicks, loop joints, size) and `python3 test/sound.py [WAVDIR]` (plays all of it in Chrome and measures).
Levels: every cut is baked equally loud, how loud it is in the world stands in `sounds.json` as `g` (the dB numbers in sounds.py). Loops carry .25 s of themselves before the start and after the end.
The hall echo (hall.mp3, small.mp3) is the one calculated thing: the reflections of a room of this size. Everything that sounds is a recording.
`break:ceramic`, `break:screen`, `break:jug`, `break:soft` (the `brk` kinds) find their sound too. Broken things are layers of several recordings, earth running out is grain at half speed with digging hands.
Not real, but near: the broom is slow sandpaper, a step on cardboard is a step with crushed paper over it, the cart is chair castors with a rattling metal rack from a shop, radio static is what a coil picks up in a room, the mouse among the rats is a person's imitation (the other two come from a game pack that does not say).
