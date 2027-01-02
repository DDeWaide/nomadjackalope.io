# The streets

The second half of "Cryptids by zip code": a real block, rebuilt so that somebody who lives there knows it. The first one is Brookside Drive at Janesville Road in Muskego, Wisconsin (zip code 53150), as it looked in June 2020.
The page is `../../cryptids/block.html`; test builds are served at https://cryptids-nj-site.ddewaide.workers.dev/cryptids/block. The bar: 8 out of 10, held next to the real photos.

`BRIEF.md` holds the rules and the shared code that every part was built on (coordinates, `Build`, `WD.solid`, budget). Read it before writing a new part.

## What is real and what is not

- Measured: ground, ditches, roofs, heights and trees from the U.S. Geological Survey's laser survey; outlines of houses and roads from OpenStreetMap; the color of the lawns and what is paved from the public photo from above (USGS).
- Read from free street photos (Mapillary, CC BY-SA 4.0, June 19, 2020, taken from a car): 20 of the 41 houses with colors, windows, doors, garages and porches; 110 things that stand in the street, from the poles to the nine guard posts; 59 trees; the school across the road, which has been torn down since. Only descriptions and numbers are kept (`data/brookside_cards.json`), no photo and no part of one.
- Guessed: the 21 houses that no photo shows (`seen: 0`), all back yards, the cars, who lives there, every room behind the walls. The people are made up. No house numbers, no plates, no faces from photos.

## Files

| Path | What it is |
| --- | --- |
| `src/05_build.js`, `20_light.js` | Corners and surfaces; the one light: sun with its shadow map, sky, haze, the material of everything solid |
| `src/12_place_*.js` | From any latitude and longitude to a description of the place, worked out beside the page from public data |
| `src/15_pack.js`, `pack.py` | Pictures as the headset's chip reads them (ASTC): 76 MB there instead of 570, 23 on a Quest 2 |
| `src/25_ground.js` | Ground, ditches, roads with their lines, cracks (as wide as they happen to be, with a net of faint side cracks) and curbs, crossings with their crosswalks, the far trees |
| `src/26_beyond.js`, `try_beyond.mjs` | The real land out to 1,100 m around the measured square, for those who fly, worked out in a worker; its test with the services replaced |
| `src/30_house.js`, `31_house_school.js` | Houses from a line of measurements and a card |
| `src/32_house_shop.js`, `33_house_hall.js` | Town buildings: shops, blocks of flats, halls, churches; `WD.houses.kindOf` chooses the kind |
| `src/40_plants.js`, `grow.py`, `crown.py`, `leaves.py`, `plant_bark.py` | Trees, bushes, tall grass. `crown.py` says how a crown is built: limbs that end in masses of leaves, smaller masses on those, shoots with gaps between them, single leaves. Every small mass is a rounded bough, light on top and dark below (`over` and `tier` in `grow.py`): that is what makes a crown look like one. Near by every card is one shoot (`leafc`, drawn by `leaves.py`). From about 32 m on the same tree keeps 45 of 100 shoots, each larger, so nothing changes shape on the way. From about 48 m on it is a picture, drawn leaf by leaf from six sides, which leans back toward whoever flies above it. Parts of a crown (`leafmc`) serve those who fly and throw the shadows. How far each form reaches follows `api.most`, the triangles that all plants together may cost: nearer in dense places, a third farther in open ones, and it settles within a few pictures after a jump. Pines keep all their needles, a dense locust goes straight from all its leaves to its picture. A tree of the photographed block can name its shape and how it stands: `form` and `turn` in `data/brookside_cards.json`, the number of a shape in `TREES` of `grow.py` and an angle |
| `src/41_grass.js` | The lawn close to the eye: dense small tufts at one's feet, gone by about 10 m, single blades that thin out toward 15 m, rough strips at edges, posts and ditches |
| `src/50_things.js`, `51_*.js`, `things*.py` | Cars, poles, wires, lamps, signs, yard things (shapes in `things.bin`, small pictures in `things.png`) |
| `src/60_people.js`, `people/` | Ten made-up adults who walk, talk, stare, run and fall |
| `src/70_sound.js`, `../audio/street*.py` | Sounds of the street, cut from free recordings (`../../cryptids/audio/street_credits.txt`) |
| `src/80_street.js`, `85_place.js` | Joins the parts; puts poles, signs, mailboxes and people in their places |
| `PLAY.md` | The game on the street: how its parts talk to each other. Read it before writing one |
| `src/61_touch.js` | What is solid: floors, walls, rays. `WD.hit`: one blow, handed to everything that can break |
| `src/62_bits.js` | Splinters, glass, dust, sparks, fire, water, stains, and heavy things that fall and roll |
| `src/63_beast.js` | The creatures' bodies in the light of the street: walking, flying, from inside and from outside, two at a time |
| `src/64_wreck_house.js` | Houses that break: layers of a wall, holes, rooms with furniture behind them, roofs that come down |
| `src/65_wreck_things.js`, `66_wreck_trees.js` | Cars, poles, wires, hydrants, small things; trees that break where they are hit, bushes, hedges |
| `src/67_fear.js` | What the neighbors do: stare, film, back away, run into their houses, get grabbed and thrown; a little blood |
| `src/74_input.js`, `75_move.js`, `76_*.js`, `77_show.js` | Buttons and hands; how one moves; claws, grabbing and each creature's own powers (`76_kit_NAME.js`); the card with the buttons, the edges of the view |
| `src/78_rival.js` | The second player |
| `try_play.py` | The whole game without a screen, by a script, also in an emulated Quest |
| `src/90_page.js`, `00_shell.html` | The page: walking, flying, the hour, VR |
| `brook.py`, `data/` | Packs the measured block, the hand-traced drives, the cracks of the road and the descriptions into `../../cryptids/world/brookside.json` and `brookside_cards.json` |
| `sky.c`, `sky.py` | The skies: afternoon (as in the photos), evening, dusk. `--again` only develops the last raw picture anew; the values set against the photos stand in `LIGHT`. The sun of the afternoon stands where the shadows in the photos put it (30.6 degrees high, a little north of west), in the evening at 11.5 degrees |
| `paint.py` | The surfaces: siding, brick, shingles, asphalt, lawn |

## Build and look

```
python3 _cryptids/world/build.py                                   # joins src/ into cryptids/block.js and block.html
python3 _cryptids/world/brook.py AERIAL.png cryptids/world         # after a change in data/ (--tint: also the color of the lawns)
python3 _cryptids/world/pack.py                                    # after a change of any picture; --check says what is out of date
python3 _cryptids/world/stage.py OUT.jpg 1600 900 FILES -e "js"    # a still without a screen, in the real light
[OLD=1] python3 _cryptids/world/try_vr.py OUT.jpg "at=-46,-20,180" # both eyes in an emulated Quest (OLD=1: a Quest 2); says whether it runs, not how fast
```

In the address of the page: `?place=lat,lon` (any point in the United States; `&zip=` brings the house colors along that the museum's scout found), `?sky=afternoon|evening|dusk`, `?at=east,north,compass,height,tilt`, `?low=1` (the simple form for a Quest 2), `?scale=.9` (sharpness in the headset), `?pack=0`. On a PC the key N shows pictures a second, draws and triangles.

The twelve calibrated camera spots of the real photos are in `data/brookside_views.json`, with the recipe for three.js: a render from there lies on the photo almost pixel by pixel. That is how a change is judged: hold it next to the photo, never against memory. The photos stay out of the repository. What helps: measure lawn, road, walls and leaves in both pictures instead of trusting the eye, and let somebody who has not seen the street before grade it.

## Two players

Both work the street out for themselves and tell each other only what they do. On Brookside Drive both read the same file. Anywhere else a place worked out twice can differ by up to half a meter, depending on which service answered first; one of the two would have to hand its description (`WD.J`, plain numbers and texts, plus the ground net `fine`) to the other. That is not built.

## Rules

As in `../README.md`. And: say nothing about how it looks or runs in a headset unless a person saw it there. After a visit in VR the page says how many pictures a second it was and how many came late.
