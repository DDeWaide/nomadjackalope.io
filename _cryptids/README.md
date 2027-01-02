# Cryptids by zip code

A VR game for two in the making: each of you is a cryptid or a figure out of Greek myth, in a real neighborhood rebuilt from map data. This folder is the workshop; the page it builds is `../cryptids/`.
What stands: the museum with 24 creatures, each doing what it is known for, where you pick one, look at yourself in a mirror, set a zip code and open a room for two (`../cryptids/`); and the streets, Brookside Drive in Muskego first (`../cryptids/block.html`, workshop in `world/`). On the street you are the creature you picked: houses, cars, poles and trees break, the neighbors stare, film and run, and a second player with the same four letters is there with you. Which creatures have their own powers already stands in `world/README.md`.
The plan is a Claude doc in Damon's "360 VR" project ("Cryptids by zip code: VR game plan"). `PROGRESS.md` says what is built, what was checked and how.

Test builds: every push to the branch `cryptids` is served at https://cryptids-nj-site.ddewaide.workers.dev/cryptids/ (see `../_preview/`).

## What is where

| Path | What it is |
| --- | --- |
| `bake/clay.py`, `forms.py`, `beasts.py`, `props.py` | The creatures and what belongs to them: soft bodies as clay, faces, claws and feathers by hand. `bake_beasts.py [NAMES]` turns them into `../cryptids/data/NAME.bin` and `beasts.json` |
| `bake/near.js` | The bodies that the street builds out of those (`world/src/63_beast.js`: new faces, hands, hides, hair), written down ready to draw for the museum: `../cryptids/data/n_NAME.bin` and `near.json`. Run it with node after any change to a body in `63_beast.js` |
| `bake/medusa_face.py` | Medusa's head on the street and in the museum: a made-up woman's face out of CC0 shapes, written into the line `const GORGON` of `world/src/63_beast.js` |
| `bake/skins.py`, `murals.py` | The surfaces (fur, scales, stone ...) and the painted walls of the 24 alcoves |
| `bake/geo.py`, `room.py`, `light.c`, `light.py` | The hall and its alcoves, and the light in them, traced once and kept in two pictures. `light0` holds the lamps of the hall, `light1` the lamps of the alcoves, so that an alcove can go dark |
| `bake/corners.py` | Closes the small holes at the corners of stones and bales. Run it once after the light was traced again |
| `audio/bank.py`, `audio/museum.py` | All sounds and the music, cut from recordings that were given to the public domain. `../cryptids/audio/credits.txt` says who recorded what |
| `src/` | The page, joined in the order of the file names by `build.py`. The first lines of each file say what it is for. `31_near.js` draws the bodies with the street's own shaders (`/*TAKE file names*/` stands where build.py puts them in) in the light of the hall, `08_cast.js` throws the shadow of the creature you stand before |
| `server/` | One small Cloudflare Worker, `cryptids-rooms`: the rooms (one Durable Object each; `/room/BCDF` in the museum, `/street/BCDF` on a street) and the counter of the photo library. On the internet since December 26, 2026, at https://cryptids-rooms.ddewaide.workers.dev. It holds the Mapillary key as a secret, `MAPILLARY_TOKEN`: set it in the Worker's settings, never here |
| `street/finder.js`, `scout.js`, `scout_net.js` | The scout: which 300 m of a zip code have the most houses with a street photo of their front? `build.py` joins the three into `../cryptids/scout.js`, which runs beside the page |
| `street/eye.js` | What the scout sees in a photo: house or tree, and what color |
| `street/`, the rest | The first tests for the streets: houses from cards, breaking them. Not part of any page |
| `world/` | The streets: see `world/README.md` |
| `test/` | Checks and pictures without a headset (see below; for the game on the street `world/try_play.py`) |
| `../cryptids/` | What is served. Built, never edited by hand |

## Build

```
python3 _cryptids/build.py                              # always: writes cryptids/index.html and cryptids/game.js
cd _cryptids/bake && python3 bake_beasts.py mothman     # one creature, or all of them without a name
node _cryptids/bake/near.js mothman                     # the same creature as the street wears it, for the museum; all of them without a name
gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC light.c -o /tmp/light.so -lm && python3 light.py    # after any change in room.py: about eight minutes on two cores
python3 _cryptids/audio/bank.py VSCO_DIR ESC_DIR        # sounds; the first lines of the file say where the recordings come from
```

They need numpy, numba, scikit-image, scipy, opencv, cairocffi, pyfqmr, embreex, xatlas and gcc. Three.js r160 is the copy in `../krampusnacht/`.

## A new creature

1. A function in `beasts.py` that puts clay and hand-made parts on bones; bake it.
2. Its alcove in `room.py` and its painted wall in `murals.py`; trace the light again.
3. Its card in `src/38_cards.js`: name, story, three attacks, what beats it, and how its hands sit on yours (`worn`).
4. Its act in `src/41_cryptids.js` or `42_greeks.js`: `init`, `step`, and only where the usual way does not fit `front` (how it stands before you) and `give` (which bone it holds out).
5. If its body is unlike the others, a way to wear it in `src/57_glass.js` (`WEAR`).

## Test

```
python3 _cryptids/test/look.py OUT.jpg 640 500 mothman:7 '0,3.2,0,-12'          # pictures: an alcove after 7 seconds, a place in the hall
python3 _cryptids/test/all24.py OUT.jpg mirror                                  # every creature is greeted, taken and looked at in the mirror; says what is wrong
python3 _cryptids/test/emu.py OUT.jpg "await F(5);"                             # both eyes inside an emulated Quest 3 (OLD=1: a Quest 2)
WORKERD=.../workerd python3 _cryptids/test/two.py OUT.jpg                     # the room server on this machine (workerd comes with wrangler) and two visitors in one room
WORKERD=.../workerd python3 _cryptids/test/duel.py OUT.jpg mothman bray SCRIPT.py  # the same server and two players on one street
WORKERD=.../workerd python3 _cryptids/test/library.py                         # the counter of the photo library: does the key ever get out?
python3 _cryptids/test/town.py OUT.jpg                                        # a zip code's whole way through the page, with a made-up town in place of every service on the net
```

## Rules

- Only public map data. Nothing from Google. The photo from above and the zip codes are U.S. government data and open lists; houses come from OpenStreetMap; street photos come from Mapillary (CC BY-SA, with credit), so far only the places they were taken from. No photo, face, number plate or house number goes into the game.
- Pedestrians are made-up adults. No children. Dogs always get away.
- No wendigo and no skinwalker: they belong to living beliefs.
- Recorded sound only. Comments in the page's sources are `/* */` only. No emoji.
- Never say how it looks or feels in a headset unless a person saw it there.

## Where things come from

- Zip codes: [us-zips](https://www.npmjs.com/package/us-zips) (MIT) and [zipcodes](https://www.npmjs.com/package/zipcodes) (BSD), both from U.S. census and postal lists.
- Photo from above: USGS National Map (NAIP), public domain. Houses on the table: OpenStreetMap contributors (ODbL), asked from the Overpass service when a zip code is typed.
- Fonts: Rye and Cinzel (SIL Open Font License), Special Elite (Apache 2.0). In the made-up local paper: UnifrakturCook (`mast.woff2`), Playfair Display (`headline.woff2`) and Old Standard TT (`news.woff2`, `news_i.woff2`), all SIL Open Font License, as Fontsource packs them.
