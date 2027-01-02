# Progress

## January 2, 2027: blows that find their target when he has grown, and the numbers as one goes

Damon played it in the Quest: "It mostly worked. You should add in running stats in like a small display as you go, I noticed that as I grew, I could not break as much stuff because my attack was misaligned."

**Why it got worse with size.** The hands grow with the creature, the town does not. At 4.5 times a person's size a swing at chest height goes by at six meters, over every car and most roofs. Measured with ordinary swings (chest height, from above, low) on a fresh street, 15 each:

| size 4.5 | cars | houses | people |
|---|---|---|---|
| before | 3 | 7 | 0 |
| now | 14 | 13 | 10 |

(At his first size, 1.17: 13 or 14, 10, 7 or 8. People run while one swings.)

- `WD.powers.sink` (`76_powers.js`): a blow of the body (`claw`, `ram`) that meets nothing up there goes on down to the highest thing below it, a roof, a car, a wreck, a person; `WD.hit` asks for it, so all 24 have it. A hand that grabs does the same. In the air it reaches less far down.
- A click, or a swing in the giant's view, now looks for the nearest car or post before its feet when it is too tall to look at it.
- **In the giant's view (B) swinging a hand did nothing at all, at any size**, and a grip reached for the wrong place: the hand was marked as far away in one pass of the head and unmarked in the second (`75_move.js`), and its speed began anew in every picture (`74_input.js`). Both mended.
- Talos's hot hands looked over cars when he had grown.
- A falling piece of a house that had rolled out of its room could stop all others from falling (`under` in `64_wreck_house.js`, a leftover mark). Met once in a test at large size, not again since.

**The numbers** (`79_stats.js`): a small card low on the left, level with the eyes: height in feet, how much he has grown, houses, cars, trees, poles, neighbors he met, how many got away, the damage in made-up dollars, and a bar for the last power. Painted only when a number changes, at most twice a second; one more draw. Hold the right stick down (or N on a PC) and it is gone; the browser remembers. `?stats=0` begins without.

Checked: each power of all 24 at four times their size, no fault; pretend Quest 3 (165 to 174 draws) and Quest 2 (157 to 163), swings in both views; `try_first.py` as Mothman and Talos: nothing met for the first time while playing. Not seen in a headset yet.

## January 1, 2027, later that morning: neighbors, Talos, Medusa

Damon said yes to mending the three things that pulled the grade down most, with three helpers at the same time.

- **Neighbors**: a frightened face has two whole brows, lids that lie on the eyeball, upper teeth, a tongue, a soft dark inside (`world/people/mend.py`). The form that is drawn from about 7 m on keeps its points on the face, straps, collars and hems; before, it had some 200 triangles for a face, and its straps were ragged. Every shoe has a foot or a sock in it. Pale skin is calmer, no red eyes. `people.bin` 2.14 to 2.24 MB.
- **Talos**: a new body of cast plates (helmet with a crest, breastplate, shoulder pieces, bracers, greaves, skirt) in dark bronze that mirrors sky and ground, with worn edges, green in the recesses and rivets. The glow sits in the seams, in the grate of his chest, in eyes and mouth; a seam is open here and nearly shut there, so it does not look like a lamp. Same bones, same moves.
- **Medusa**: a new head (`bake/medusa_face.py`, CC0 shapes). In the museum her light stood 13 cm before her face; now it comes from one side and the green falls on walls and statues. Her snakes have two thick jaws, a dark throat, fangs and a tongue; two or three mouths are open at a time, all of them when she strikes.
- **Burnt ground under fires turned white at dusk** (`65_wreck_things.js`: a fixed bit of light was multiplied by the dusk's exposure). Black now.

### Checked, without a headset

Museum: all 24 greeted, taken, seen in the mirror, no fault. Street in a pretend Quest 3 as Talos and Medusa: 135 to 139 draws, 980,000 to 1,005,000 triangles for both eyes; pretend Quest 2: 124 to 128 draws, 410,000 to 432,000. `try_first.py` for both: nothing met for the first time while playing. Siren, Circe and Mothman in the museum are the same to the dot.

### Not known, not done

- Nobody from outside has graded it again; no headset has run it.
- Medusa: bodies of the snakes kink where they bend hard, one grazes her brow from the side. Talos: smooth fingers from inside, paler in the mirror than in his alcove. Neighbors: in the middle form some lids are uneven; hands as before; a dark fold in the yellow skirt.
- For close pictures with a camera of its own (`cam` in `try_play.py`) the people must be stepped with the camera's place, or the form for 7 m and more is seen from near. The graded picture 03 showed that one.

## January 1, 2027: the museum shows the street's bodies

- **All 24 creatures in the museum are the ones of the street now**: muscles, hides, faces, scales, hair in locks, the moth's wings, the bat wings, Medusa's fourteen snakes and her coil, Talos with fire in his chest. So are the hands you wear and what you see in the tall mirror. The acts are the old ones, bone for bone.
- **How**: `bake/near.js` lets the street's code build each body once and writes it down (5.8 MB for all); the page draws it with the street's own shaders, which `build.py` takes out of `63_beast.js`, and gives their words for sun, sky and lamps the meaning they have in an alcove (`src/31_near.js`). Hair gets thinner with the distance.
- **Shadows**: the lamp of the alcove you stand before throws the creature's shadow on itself, the floor, the walls (`src/08_cast.js`), one map for the nearest alcove.
- **Nothing late**: every shader and every net goes into the chip before the doors open (`CZ.warm`); walking past all 24, taking each hand and looking into the mirror made no new program.
- **Small things**: 2721 holes at the corners of stones, beams and bales are closed (`bake/corners.py`), the dark joint down the middle of the painted skies is gone, the worm's seam lies behind, the goats are the street's.

### Checked, without a headset

Pretend Quest 3 before an alcove: 45 to 54 draws, 150,000 to 220,000 triangles for both eyes, shadow map included; from the middle of the hall at worst 190 draws and 750,000 (it was 166 and 705,000 with the old bodies). Pretend Quest 2: the same draws, 145,000 to 196,000, at worst 732,000. Two visitors in one room on one machine, all 24 greeted, taken and seen in the mirror: no fault.


### Live on nomadjackalope.io since January 1, 2027, 7:40 in the morning

Damon asked for it while he sat in his Quest ("just put the game onto my site alongside the other VR games"). Pull request #17, merge commit da5f344. The front page has it under "In a headset" and in the list below the walk. Tried on the live address in Chrome on his PC: museum, hands, zip code 53105, the street in Burlington as the Minotaur, a room opened. Both pages still say `noindex`. Later changes go on the branch and into a new pull request.

### A fresh outside grade the same morning: the street 7.4 (6.2 on December 27), the museum 6.1, both together 6.9

Street in the evening 8.3, trees and lawn 8.2, sky 8.2, Mothman 8.0, wolf 7.8, dusk 7.8, torn walls 7.7, cars 7.1, houses 7.1, Medusa 6.4, the alcoves and the hall 6.3, fire and glow 5.8, rooms 5.7, other creatures 5.4 (Frogman 6.6, Hydra 5.8, Minotaur 5.4, Chimera 5.2, Talos 4.2), neighbors 4.7. What pulls it down most, worst first:

1. The face of a frightened neighbor: one brow a blob, a mouth without teeth, ragged straps, a hole at the shoe.
2. Talos looks like orange camouflage, not like hot bronze: dark bronze, and the glow only in seams, chest and eyes.
3. Medusa in the museum: her own yellow-green light burns her face flat; the snakes' mouths are flat disks.
4. Rooms: bare walls, lamps that light nothing convincingly, hard bedding.
5. The Minotaur's round shoulders, smooth chest and bent hands; the Chimera's goat can hardly be seen; the lava cracks are flat zigzags.

Not to be touched: the evening light on road, grass and trees; Mothman.

## December 27, 2026, evening, joined and tested on December 31: all 24 creatures have their powers

- **New with powers of their own** since the afternoon: Talos, Circe, the Flatwoods Monster, the Cyclops, Arachne, the Van Meter Visitor, the Chimera, the Hodag, the Chupacabra, the Lizard Man, the Fresno Nightcrawler, the Hydra, the Harpy, the Mongolian Death Worm.
- **What Damon's freeze was followed by**: nothing may be met by the chip for the first time in the middle of a picture. `try_first.py` lists whatever still is; `?salt=N` (a number never used before) makes every program new, as on a first visit. On his PC the longest picture of a first visit is 11 to 22 ms for the creatures tried (Minotaur, Worm, Harpy, Hydra). 82 attacks on cars in front of garages in a row: 35 wrecks, longest picture 26 ms, no fault.
- **Two players**: the guest used to see his friend twice (a second body stood still in the street), because two messages told the same name while the body was still loading. Repaired in `78_rival.js`. What the other one brings along (his skin, a swamp, reeds) is got ready while he walks up, a few things with each picture (`WD.again` in `90_page.js`). One press of a button can no longer end a duel: at most .3 of a life at one go and .12 a second after that. `test/foe.js` (for `world/try_hang.py`) counts which power reaches the other player from 2, 5 and 10 m; `test/duel_first.py` lists what each chip meets for the first time after the other one came (slow without a graphics card).
- **Light**: the evening sun stands higher than in its picture (21 degrees), crowns let flecks through, dusk has some green; every room has one light that counts and a lamp of its own; fire lights what is near (`WD.blaze`); cars, wrecks and the bus darken the ground they stand on (`uHeavy`); lamps on wooden poles at dusk.
- **Bodies**: new skins for Chupacabra and Hodag, new heads and necks for the Hydra, Talos glows in three steps, better wolf, Medusa, Mothman. Neighbors with calmer cloth, better hands, skirts that hang. Lawn with standing blades within 15 m.
- **A fresh outside grade at 17:48 on December 27, before most of this: 6.2** of 10 for the whole (rooms 4.7, fire 4.8, neighbors 5.2, wolf 5.5 pulled it down; sky 7.5, torn walls 7.2). Nobody from outside has graded it since.

### Checked, without a headset

Pretend Quest 3: 150 to 160 draws and 940,000 to 990,000 triangles for both eyes (Worm, Hydra, Harpy, Flatwoods Monster); pretend Quest 2: 150 draws, 450,000 to 490,000. Played blind on the joined version for 45 s each: Worm, Hydra, Harpy, Flatwoods Monster, wolf, and cars into garages; no stop, no fault.

### Not known, not done

- How fast it is in a real Quest 3 or Quest 2, and two real headsets together. Nobody has listened to the sounds.
- The museum (`/cryptids/`) still showed the older bodies then (changed on January 1, 2027).
- The Harpy's arms look thin from inside. The Worm's acid was not seen to hurt the other player in `test/foe.js`.

## December 27, 2026, afternoon: more creatures, a look from outside, and cities

- **More powers of their own** (`world/src/76_kit_*.js`): Poseidon (splits the road, bursts the hydrants, a flood that carries the cars away), the Siren (a song that draws people out of their houses, a note that breaks all glass, a sea of fog with reefs in it), Bigfoot (tears up cars, trees and boulders and throws them twice as far, stands unseen beside a tree, boulders out of the woods), Cerberus (three heads bite, a bark that lays fences flat, the dead climb out of the lawns), the Jersey Devil (burning hooves, a shriek, down one chimney and out of another; his fire is `76_fire.js`), the Loveland Frogman (a wand of lightning that jumps from metal to metal, a tongue, two friends out of the drains).
- **A tape of sounds for every one of the 24** (`audio/kits*.py`), all recorded, all CC0; the credits page names them.
- **A fresh outside grade at noon: 5.5** for the whole, from an art director's point of view and with a harder scale than before (street 6.5, trees 7, sky 7; rooms 4.5, torn walls 5, a wrecked car 4.5, neighbors up close 4). What was done about it the same afternoon:
  - *Light*: the shade is twice as light and bluer, the sun less orange, dusk blue instead of brown (`sky.py`, `evening.json`, `dusk.json`). The middle of the picture went from 63 to about 90 of 255 in the evening, from 43 to 65 at dusk.
  - *Neighbors* (`people/`, `60_people.js`, `67_fear.js`): cloth that is laid out by its own size, skirts that the legs do not go through, eyes with iris and highlight, fear in the face, a run with bent arms.
  - *Torn walls* (`64_wreck_house.js`): every board breaks for itself, chipboard has strands, wool is a pad 9 cm thick, gypsum a white core, and crumbs lie everywhere. Rooms have a light of their own.
  - *Trees and lawn* (`40_plants.js`, `41_grass.js`, `25_ground.js`): roots, leaves 1.6 times smaller without one card more, tufts out to 19 m, a ragged edge between lawn and road.
- **What houses hide is not drawn** (`87_sees.js`). In a city most of what stands around somebody stands behind the first row of houses. The page asks from five places around the eye, a little with every picture, how high one has to look to see past the walls, and leaves out the houses, things and plants that stand lower. In a made-up city of 218 houses the pictures with and without it are the same point for point, with 400,000 instead of 690,000 triangles for one eye; in Manhattan (10011) 320,000 to 795,000 instead of 600,000 to 1,070,000. `world/places/` holds two made-up places for looking at any-place streets without the net.
- **When pictures come late in the headset** the size of the picture gives way first (down to 60 percent), then fine things, and both come back after a calm while (`WD.ease` in `90_page.js`). The front page says after a visit how far it had to go.
- **The near ground is drawn last** of what is near: a fifteenth of the whole picture on a PC's card.

### Checked, without a headset

- Every new creature: blind play for 90 seconds or more, once with low=1, without a stop or a fault; all powers in an emulated Quest 3 (117 to 209 draws, 0.9 to 1.13 million triangles for both eyes) and Quest 2; two players in two browsers for most of them; nothing that the chip meets for the first time while one plays.
- On the live page in Chrome on a PC: Poseidon's flood in Muskego and in Manhattan, no step longer than 18 ms, no faults; Cerberus in Point Pleasant.

### Not known

- As this morning: speed and comfort in a real headset, two real headsets together, how the sounds sound.

## December 27, 2026, morning: the creatures are in the street, and it breaks

What stands now. How it all fits together is in `world/PLAY.md`.

- **He is the creature** (`world/src/74_input.js`, `75_move.js`, `76_*.js`, `63_beast.js`): seen from inside with his own arms and wings, or from behind (B in the headset, V on a PC). All 24 bodies of the museum walk the street. Powers of their own have four so far (`76_kit_*.js`; how to make one: `world/KITS.md`). Mothman takes off, glides, dives through walls, holds people with his red stare and puts out every lamp. The Beast of Bray Road runs on four paws, climbs walls, pounces along an arc of dots, howls, and hunts at twice the pace. Medusa turns whoever looks at her to stone, sends her snakes out, and lets a gray front run over the street that turns lawns, trees and houses to stone. The Minotaur charges through walls, tosses cars, and raises a labyrinth out of the road. Whoever is seen by a neighbor who gets away grows, up to a giant.
- **Houses** (`64_wreck_house.js`): a blow cuts a hole where it lands, through siding, sheathing, wool and studs, into rooms that are made at that moment, with furniture and, in some, somebody who hides. Roofs give way. Shops, halls and schools break too, with their own rooms.
- **Cars, poles, wires, lamps, signs, fences, yards** (`65_wreck_things.js`), **trees** (`66_wreck_trees.js`), dust, splinters, glass, sparks, fire and a little blood (`62_bits.js`).
- **Neighbors** (`67_fear.js`): they stare, film, run, freeze, hide indoors, are caught, carried and thrown, and can turn to stone. Made-up adults only; dogs always get away.
- **Two on one street** (`78_rival.js`, the same small server as the museum): four letters, the same holes, wrecks and neighbors for both. Claws, dives, stares, the blackout and whatever is thrown meet the other one; three wins end a match.
- **The local paper** (`79_paper.js`): whoever comes back finds the front page of "The Muskego Porch Light" (or of any other town, by the same rule), with what broke, who got away, and a picture that a neighbor's phone took while one played. It can be kept as a picture.
- **Any zip code on the street's own front page**: five digits, the scout looks for the best photographed blocks, and the page builds them. Both players go along.

### It stopped dead in the headset, and why

The first report from a real headset came at 7:48 (Quest 3): cars smashed into a garage, then nothing moved any more. Two causes, both found by letting the page play without pictures and stopping it when a step did not come back:

1. The table in which a dent looks up its corners had 16,384 places. Claw marks kept adding corners to a car, the table filled up, and the search for a free place never ended.
2. A wreck that struck a garage wall also struck its own doors, and those struck it again: up to 112 blows in one step, and in Chrome on a PC it went on for ever.

Now every search has an end, a car is made finer only up to a limit, and blows that nobody struck count at most a few times a step. An error in one step no longer ends the pictures. Once a second the page writes down what goes on, in the browser only; if a visit stops on its own, the front page says so the next time.

### It stuttered, and why

Measured on the live page in Chrome on a PC, one step or one picture at a time:

1. The grass was sorted into its slices anew after every blow: up to 157 ms. Now 1 step of 96 crashes takes longer than 30 ms (before, 94), and the page needs half the memory.
2. A chip needs up to a second and a half to get ready for a kind of surface it has never drawn, also when its program was read long before. So everything that can only appear later is drawn once while the street is being built (`WD.stands` in `90_page.js`): a stand-in that shares its numbers and its material and shows one triangle. A stand-in must have numbers of the very same kinds as the real thing, or the chip gets ready for the wrong one. In the headset the same happens again, a sixteenth of it with each of the first pictures.
3. All programs are read side by side, and from the moment a part of the street stands: a first visit after an update takes 38 seconds on that PC and no longer 55. Later visits find them in the browser.

After that, on a first visit, 1,254 pictures while the Minotaur smashed the street: none took longer than 12 ms, no step longer than 20.

### Checked, without a headset

- Cars into garages, over and over, with claws and grabs: 80,000 steps of the clock without a stop here (it used to stop after 3,051), 18,000 more on the live page in Chrome. Smashing the whole street without a plan: 47,000 steps.
- Two players in two browsers through the live server; the same neighbors in the same states on both sides, walkers less than a meter apart.
- Emulated Quest 3: 112 to 140 draws, 880,000 to 990,000 triangles for both eyes. Emulated Quest 2: 118 to 125 draws, 460,000 to 490,000. No faults.
- Memory of the page while everything breaks: about 500 MB on a PC and flat; it used to climb from 640 to 930.

### Not known

- Speed and comfort in a real headset; two real headsets together; nobody has listened to the sounds.

## December 26 and 27, 2026, evening and night: the street, eight looks from outside

After the afternoon the street went through seven more rounds. In each one, pictures of the live page were laid beside the real photos and graded by an AI helper that had never seen the street before (0 to 10; 8 stands for the best-looking games made for the Quest itself). What cost most was built anew.

| Look | Likeness | Looks | What was worst |
| --- | --- | --- | --- |
| 1 | 6 | 5 | leaves too large, closed crowns, colors, clouds, faces in the shade |
| 2 | 6.5 | 6 | trees, lawn, shade too dark |
| 3 | 6 | 5.5 | house fronts, trees, shade |
| 4 | 7 | 6.5 | crowns like broccoli, light after sunset, people up close, the ground downtown |
| 5 | 7.5 | 6.5 | crowns still lumps, people like shop dummies, lawn like a carpet |
| 6 | 7 | 6 | trees from 30 m on and from the air, people up close, road |
| 7 | 7.5 | 7 | closed crowns (partly a mistake: after a dense place the coarse trees stayed), people at arm's length, a smooth lawn |
| 8 | 7.5 | 6.5 | the road's even surface, trees farther off, people close up, no boards to be seen on walls in the shade |

Two such looks at much the same street can lie half a point apart, so it stands at 7.5 for likeness and between 6.5 and 7 for looks, not at the 8 that was asked for. Most of what the last look named as broken has been mended since (see below); that version has not been graded.

- **Trees** (`crown.py`, `leaves.py`, `grow.py`, `src/40_plants.js`): crowns built the way real ones are, from limbs that end in masses of leaves down to the single leaf, light on top and dark below. The middle distance no longer has a coarse form of its own: the fine near form thins out and what stays grows a little, so nothing jumps and nothing smears. The fine forms come back within a few pictures after a dense place and reach a third farther where few trees stand. Whoever flies sees whole trees. Measured against the photos, crowns are now as rough at every size as real ones (1.05 to 1.19 times; before, .70 to .85 in the middle sizes). The trees that stand in the photos have the shape, the size and the turn that comes closest.
- **Lawn** (`41_grass.js`): dense small tufts at one's feet, single blades out to 15 m, rough strips at the road's edge, at posts and ditches.
- **Road**: the cracks, patches and tar lines that the photos show, wheel tracks, crumbling edges, a grain as strong as in the photos.
- **People** (`people/`): they stand with the weight on one leg, a hand on the hip, arms crossed, a cup, a phone (hands in pockets looked like stumps and are gone). Faces with an expression, softer hair, cloth with folds, seams and hems. As dark as the ground they stand on when the sun is low or gone.
- **Houses and gardens**: windows set into the wall that mirror the sky, rooms with lamps and curtains behind the lit ones, shade under the eaves, boards one can see in the shade too, shrubs after the photos, the for-sale sign with a made-up name.
- **Evening and dusk**: warm light that comes back from the ground, dark crowns after sunset, light from windows and lamps that fades with distance.
- **Main streets**: bricked-up windows, painted old signs, eight people out, pools of warm light on the pavement in the evening, dark shops behind mirroring glass by day.
- **Mended after the last look**: shadows of people far off that fell apart into dots, a torn strap and a hole in a dress in one pose, a black band under cropped hair, grass on asphalt, hard black dashes in concrete roads.
- **Still open from it**: conifers without needles from afar, twigs of the far bare tree that break into dots, a white blob in the old woman's parting, a pale line of foundation under one garage door, wires that end behind a tree where the photo shows them going on to the pole.

### Checked, without a headset

- `world/try_vr.py`: both eyes in an emulated Quest 3 and Quest 2, no faults; 103 draws and 905,000 triangles for both eyes, on the Quest 2 93 draws and 437,000. The leaves alone may cost 300,000 triangles an eye (95,000 on a Quest 2). When pictures come late, that goes down in two steps, to 190,000 and 120,000 (65,000 and 45,000); what a headset could not keep up with is remembered for that version of the page only.
- 76 MB of pictures in the headset's memory, 23 MB on a Quest 2.
- Live in Chrome on a PC: Brookside Drive and Main Street in Point Pleasant at three hours of the day, a corner in Atlanta, the simple form for the Quest 2: no faults.

### Not known

- Anything about a real headset: speed, how the sizes feel, whether something flickers while one moves. Nobody has listened to the sounds. Staying in VR on the way from the museum to the street has not been tried.

## December 26, 2026, afternoon: any zip code becomes a street

- **`block?place=38.84338,-82.13880`** builds the street around any point in the United States in 7 to 15 seconds, in the browser, from public data alone (`world/src/12_place_*.js`): outlines from OpenStreetMap and the national list of buildings, ground, roofs and trees from the laser survey of the U.S. Geological Survey, what is paved and the color of the lawns from the government's photo from above. Nothing is prepared, nothing is stored.
- **The museum leads there**: type a zip code, wait for the scout, press the red key, which now says STREET. The colors of the houses that show in street photos go along. 53150 leads to the block that was measured and built by hand.
- What nobody can see from above is a guess: doors, windows, the other colors, who is out. The page says so.
- Tried live on a PC: Point Pleasant, West Virginia (Mothman's home: 134 houses, 490 trees), Willow Creek, California (Bigfoot's), Fouke, Arkansas, a corner of Chicago. 60 pictures a second there.
- **Main streets**: shops with goods in the window, blocks of flats, halls and churches (`32_house_shop.js`, `33_house_hall.js`), traffic lights, benches, parking meters and 25 more things (`51_things_town.js`), sidewalks with their joints, crosswalks, stop lines. What a building is comes from the map and the national list of buildings; what a shop sells is made up.
- **The land beyond** (`26_beyond.js`): the real town out to 1,100 m, every building of the national list, the woods from the photo, rivers that mirror the sky. It comes in about 10 to 17 seconds after the street.
- **Light and colors measured** against six street photos: before, the lawn was twice as light as in the photos, the road too light and too gray, the sky too dark. New clouds, computed one by one (`sky.py --heaps`).
- **An outside look** at the pictures of the morning, beside the photos: 6 of 10 for likeness, 5 of 10 for looks. What was named worst has been redone since: leaves two to three times too large, closed crowns, the colors, the clouds, faces in the shade, hands, hair, no shadow under the feet.

## December 26, 2026, later: the first street stands

The first test pictures were far from good enough, so the street was built anew from the ground up (`world/`, see its `README.md`). One real block: Brookside Drive at Janesville Road, Muskego, zip code 53150, as of June 2020.

- **Ground, roofs and trees** come from the laser survey of the U.S. Geological Survey, outlines from OpenStreetMap, what each house looks like from street photos on Mapillary: 20 of 41 houses were seen, 21 are guesses that fit the neighbors. 110 things (poles, wires, signs, mailboxes, nine guard posts, the pole with the orange transformer) and 59 trees stand where the photos show them, also the brick school that has been torn down since.
- **Held next to the photos** from twelve calibrated camera spots, a picture of the street lies on the photo almost pixel by pixel.
- **Three hours**: afternoon as in the photos, evening, dusk with lit windows. Ten made-up neighbors, sounds from free recordings.
- **The table leads there**: for 53150 the red key says STREET. A headset that is in VR should stay in VR on the way (not tried).
- **The scout** now reads the photos themselves: over 90 of 100 houses it claims to see are there, 53150 takes about 3 seconds. Color names are right two times out of three.
- **For the headset**: pictures packed for the chip (54 MB in its memory instead of 370, 18 on a Quest 2), a simpler form for the Quest 2, and the street gives up fine detail by itself when pictures come late. After a visit the page says how it ran.

### Checked, without a headset

- `world/try_vr.py`: both eyes in an emulated Quest 3 and Quest 2, no faults, 104 to 129 draws and 430,000 to 580,000 triangles for both eyes.
- In Chrome on the PC with an RTX 3090: 60 pictures a second, no faults; one eye at the headset's size takes 0.3 to 0.6 ms there. That says little about a headset.

### Not known

- Anything about a real headset: speed, how the sizes feel, whether the sound fits. Nobody has listened to the sounds yet; wind, footsteps and the men's scream are the least certain.

## December 26, 2026: the rooms are open, and a scout for the streets

- **The room server is on the internet** (`cryptids-rooms`, on Damon's free Cloudflare plan, approved by him that day). Free means: about 17 hours of play for two a day, then it pauses until the next day; it cannot cost anything.
- **It is also the counter of the photo library.** The key to Mapillary is a secret of the Worker (`MAPILLARY_TOKEN`). The page asks the Worker, the Worker asks Mapillary. Damon registered the application "Cryptids by Zip Code" (reading only) himself.
- **The scout** (`street/scout.js`): a zip code goes in, the 300 m with the most houses whose front can be seen in a street photo come out. Large zip codes are searched around their town. What it finds is kept in the browser for a month. The table shows the photographed streets in orange, the corners of the block, and in a warm color the houses that can be seen.
- When there are no street photos, or the library does not answer, the table says so and goes to the middle of the town, as before.

### Checked, without a headset

- `library.py`: 17 questions to the counter, good and bad ones. The key never comes out, not even when the library itself answers with it.
- `try_scout.mjs`: on a made-up town in the library's own tile format the scout picks the block that a slow full count picks, with 8 tiles instead of 56. The tile reader agrees with Mapbox's own reader on all 11,422 shapes.
- `town.py`: a zip code's whole way through the page, with the made-up town in place of every service.
- Against the real server, from Chrome on a PC: two visitors, 96 positions each way, none lost, 23 ms from one to the other in the middle, a third visitor kept out.
- The U.S. Census answers with the outline of 53150 in 0.3 s, OpenStreetMap with the 4,935 buildings around it in 1 s.

### Not known

- What the real photo library holds for a zip code: the key was not in the server yet when this was written. It is since the same morning.

## December 25, 2026: the museum

Built today on the branch `cryptids`:

- **24 creatures**, each modeled from scratch (3,000 to 17,000 triangles, up to 80 bones), each with an act that shows its power. Cryptids: Mothman, Jersey Devil, Van Meter Visitor, Beast of Bray Road, Hodag, Chupacabra, Bigfoot, Flatwoods Monster, Lizard Man, Loveland Frogman, Mongolian Death Worm, Fresno Nightcrawlers. Greek: Medusa, Minotaur, Polyphemus, Hydra, Cerberus, Chimera, Harpy, Siren, Talos, Circe, Arachne, Poseidon.
- **The museum**: a round hall, 24 alcoves with traced light, sound, a waltz.
- **Picking**: hold out a hand, the creature comes to the front and holds out its own; grip it and you are it. Your hands change, and a tall mirror shows all of you, following head and hands.
- **The table**: brass keys for the zip code (42,253 of them), a photo from above, the houses of the place rising out of it, and the four letters of a room.
- **A card** by every alcove: who it is, three attacks, what beats it.
- **Rooms for two**: the server and the page's half are written and tested on one machine. The server went on the internet the next day.
- A jackalope lives under the table.

### Checked, without a headset

- `all24.py`: all 24 are greeted, taken and shown in the mirror without an error. This test found that bodies ran out of rows in the bone table after three changes, and that three creatures failed when greeting; both are fixed.
- `emu.py`: in an emulated Quest 3 the zip code was typed with a fingertip, Mothman's hand was taken, the mirror and both eyes drew.
- `two.py`: two visitors in one room see each other move and change, share the zip code, and a third is kept out. The server ran on this machine only.
- In Chrome on a PC with a graphics card, on the served test build: no errors; the widest view is 91 draws and 393,000 triangles for one eye, with 1.2 ms of work a picture. The zip code 25550 (Point Pleasant, West Virginia) had its photo and 85 houses in under a second.
- A zip code whose middle is a wood or a field goes to the town of that name instead.

### Not known

- How it runs and looks in a real headset. Nobody has worn it yet. The Quest 2 is the one to watch: press the left stick for the numbers, or look at "My sessions" on the page.
- What the sounds are like to a person. They were chosen by their recordings and measured, not heard.

### Next

Done on December 26: the key, the scout on real zip codes, and the first street. What comes next stands in the plan.
