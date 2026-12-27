# Where it stands

First build, night of December 26 to 27, 2026.

**Checked, all of it without a graphics chip or a headset**
- An evening in an emulated Quest 3 (`test/play1.js`): taking, drinking, fourteen joins, a wall built, saved and loaded, slept.
- Twelve days of a clumsy robot (`test/soak.js`): 901 acts, 85 joins, 474 things lying about, no fault, page 1 to 3 ms a picture on the build machine.
- Draws and triangles for one eye with the headset's settings at 30 places (`test/weigh.py`): at most 141 draws and 628,000 triangles, middle 308,000 triangles.
- Rules: 5,263 of 43,660 product pairs join as sold; almost 18,000 different results were seen by name up to three steps deep, two thirds of them dishes (`notes/rules.md`).
- Balance, by robots in node: shelves only, dead of thirst on day 29; careless with charcoal, day 12 or 13; skilled with rain and garden, past day 125.

**Nobody knows yet**
- The picture rate on a real Quest. The shading is the dearest part. If pictures come late the game draws less by itself, in five steps; *My sessions* says which.
- How it feels: weight of things, reach, size of the cards, the way things lie in the hand, comfort of walking.
- How it sounds, and how loud.

**Known weak spots**
- Food from the garden carries a player only late (about day 150).
- Restroom mirrors do not reflect. Clear plastic is drawn solid. Lamps throw shadows of shelves and walls, not of single goods.
- A burning shelf smokes and spreads, but its goods are not used up.
- 76 MB to load the first time.

## Round two (December 27, 2026, morning), after Damon wore the first build seated

His notes and who did what: `ROUND2.md`. What is new:
- **1,233 products** (298 of the first round, 935 flavours, sizes and rival brands), each in its own place: `src/16_stock.js` is the plan of the shelves (`PLAN`: which groups stand on which run). Vinegar stands in one spot. Food shelves are fuller; drink stays the clock (about 55 l on the shelves at the middle setting, 61 l in heater, tanks and pipes).
- **Storm table at the entrance**: 6 water, 1 gallon, lantern, D and AA cells, flashlight, small burner, propane, lighter, matches. Six drinks coolers at the tills.
- **Breaking** (`src/57_mess.js` with `SIM.smash`, `SL.STORE.smash`): glass, mugs, pots, eggs, fruit; televisions, freezer doors, mirrors, screens, windows crack and then break. A heavy thing thrown into a shelf knocks goods down. Shards, puddles and soil stay on the floor.
- **Tearing and pouring**: grip the bag with both hands and pull; turn an open thing over and it pours.
- **Joined things look like one** (poses from the real meshes, parts slide in), and can be taken apart again. A or X goes through everything a thing can do, the trigger does it.
- **Menu in the headset** (`src/63_menu.js`): opens at the start, on any button of the left controller behind the usual seven, and on a press of the left stick; the world stands still meanwhile. Seated or standing is recognised by the height of the head, the eyes are lifted to 1.68 m, adjustable. Right stick back bends down, forward stretches.
- **Picture**: shelf depth, darker hall, new materials (film, card, foil, cloth, skin), glass one looks through, worn building, sharp pictures (768 px) for what the hands hold.
- Saves of the first build are dropped (the shelves stand elsewhere).

Checked in the emulated Quest: `menu.js`, `enter.js`, `break.js`, `camp.js`, `play1.js`, `play2.js`, `soak.js` (12 days, no faults), and by eye on Damon's PC (RTX 3090, headset settings, no headset). At the heaviest places about 96 draws and 680,000 triangles for one eye. **Never measured: picture rate on the Quest.** The shader for goods on shelves costs about 40 % more than in the first build; if pictures come late the page draws less by itself (setting "If it stutters").
First visit fetches about 105 MB.
