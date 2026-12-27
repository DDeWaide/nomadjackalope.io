# Shelf Life

A survival sandbox for a Quest 3, in the headset's own browser. The power is out in a big box store, the grille is down, and you are inside. Every product works for what it is meant for, wears out, rots, burns, gets wet, and joins with others. The score is the number of days.

    python3 _shelflife/build.py                         joins src/*.js into shelflife/game.js, makes shelflife/index.html

`shelflife/` is what the browser gets, this folder is the workshop. `DESIGN.md` is the contract between the parts, `notes/` has a page for each part, `PROGRESS.md` says what was checked and what nobody knows yet.

| Source | What |
| --- | --- |
| `05_base`, `12_catalog`, `15_layout` | shared names, 291 products, the floor plan and what stands on the shelves at the start |
| `10_shade`, `18_light`, `19_sky` | one shading model, baked daylight, lamps, eye, sky |
| `20_store` | building and furniture, doors, roof windows |
| `30_goods` | instanced drawing of all goods, what is left on the shelves, price strips |
| `40_rules`, `41_build`, `42_sim` | joining, building, and everything that happens to things and to the player. No picture in them: they run in node (`test/load.mjs`) |
| `50_things`, `52_me`, `54_hands`, `56_cart`, `58_garden` | bodies (Rapier), walking, hands, cart and pack, plants |
| `60_sound` | recorded sound |
| `62_board`, `64_fx`, `66_life`, `68_flow` | cards, watch, clipboard, building mode; fire and hands; cat, rats, flies; time, sleep, saving |
| `70_stats`, `80_page`, `90_main` | numbers and *My sessions*, start page, loading and the loop |

In the address: `?q=quest|pc` picks the settings, `?scale=` the sharpness, `?fix` keeps it from drawing less by itself, `?here` loads it on a phone all the same. On a screen `N` shows the numbers.

## Tests

    python3 _shelflife/test/look.py OUT.jpg 'x,z,yaw,pitch' ['@js']     photographs (HOUR=19, Q=quest)
    python3 _shelflife/test/weigh.py                                     draws and triangles at 30 places
    python3 _shelflife/test/emu.py OUT.jpg @_shelflife/test/play1.js     an evening in an emulated Quest: take, drink, join, build, save, sleep
    python3 _shelflife/test/emu.py OUT.jpg @_shelflife/test/soak.js      somebody without a plan for twelve days
    node _shelflife/test/sim_facts.mjs, sim_robots.mjs, rules.mjs, rules_count.mjs

## Rules it keeps
Holloway and every brand in it are invented. Recorded sound only, all of it CC0 (`shelflife/audio/sounds.json` says who recorded what). No emoji. Comments in page sources are `/* */`.

Made with three.js (MIT), Rapier (Apache 2.0), the hand model of the WebXR input profiles (MIT), some CC0 surfaces and furniture from Poly Haven, the fonts Barlow and Kalam (OFL).
