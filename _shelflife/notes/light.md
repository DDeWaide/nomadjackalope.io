# Light: how it works and how to change it

- **Bake again after a change of `15_layout.js`** (about 10 minutes, one core): `cd _shelflife/bake/light && node boxes.mjs /tmp/light && gcc -O3 -march=native -ffast-math -fopenmp bake.c -o /tmp/light/bake -lm && nice -n 10 /tmp/light/bake /tmp/light 400 64 && python3 pack.py /tmp/light`. `bake DIR 400 64 -31 -21` bakes only the strip z -31 .. -21 and keeps the rest.
- `data/light.bin`: three sky sources (roof windows, front glass, garden) on a 148 x 12 x 112 grid (.5 x .48 x .5 m), the bounce of the sun for 22 places in the sky on a 1 m grid, the floor at 6 cm, a height map of low furniture. `18_light.js` adds the sources up for the hour and the weather, half a slice a frame, into two small 3D textures. So any number of sources costs the shader nothing: always 2 taps.
- Units: candela / m2 and lux everywhere on the processor. In the shader everything is already multiplied by the exposure.
- `uS` is one array for all numbers: rows in `SL.ROW`. Rows 26..55 lamps (3 each), 56..59 the soft fill (first bounce of the lamps).
- Lamp shadows come from a ring of 512 directions per lamp over a 10 cm height map (`stamp`): first thing in the way and a higher one behind it. Built things: `SL.LIGHT.block(id, { x, z, w, d, h })`.
- The shader knows rows of shelves by formula (`slShelves`: first x, step, count, z range, height), roof windows and front glass too. **If gondolas, roof windows or shop windows move in LAY, change the numbers in `10_shade.js` as well** (slRow calls, slRoofWin, slFrontWin).
- Taps for one point: goods and walls 2 (matt) or 3 to 5 (shiny), floor 4 to 6, plus one for every lamp in reach. In a sunbeam 4 more.
- Pictures with the baker's own boxes instead of the store: `bake/light/look.sh OUT.jpg HOUR ['@js'] 'x,z,yaw,pitch' ...` (needs `boxes.json` from boxes.mjs copied next to it, 450 KB, not kept).
- Many hours in one go: `BOX=1 python3 bake/light/hours.py OUT.jpg 'hour,cloud,rain,snow' ... -- 'x,z,yaw,pitch' ... ['@js']` (without BOX: the real store).
- `SL.LIGHT.cheap(0..3)` only writes a uniform and the number of lamps, no new programs. `SL.LIGHT.blink(3)`: tubes on for a moment. A tube shows it if its shader adds `colour * slTubes`.
- `SL.LIGHT.season`: day of the year of day 0 (300). A `day` of 80 or more in update() is taken as the day of the year itself.
- Floor: roughness under .63 is remapped to wax (`rough * rough * 1.15 + .03`), so a texture of .3 shines like .13. Above .63 it stays matt.

## Round two (December 27, 2026)
- **Between the boards** (`slFind`, `slShelfIn`, `slBoards` in 10_shade.js, all inside slShade): the compartment a point is in by formula, light from the opening in front, boards throw shadows for sun and lamps. `uShelf` (384 x 1440, two bytes) says what stands there: 4 cm along, 8 steps deep, how crowded and how high. 18_light.js redraws a run when `STOCK.slots[..].cn` changes. **Board heights and rows are numbers in the shader: SL_B, slFind. Change them with LAY.** Things the player puts on a shelf are not on that map. Coolers, freezers, benches and endless racks have no such depth, only the baked light.
- **Contrast**: `slPunch` pulls light under the hall's mean down and light above it up (mean: `SL.LIGHT.meanK`). `slOut`: longer shoulder, real black, colours 17 % richer.
- **Materials**: slShadeM, slDetail, slGlass, see the top of 10_shade.js. The six patterns are made at load.
- **Flashlight**: on a PC a 1024 shadow map with the goods in it. On the headset only with `SL.tier.torch = 1` before the materials are made (512, near goods only), off by default.
- **Cheaper**: `SL.tier.low = 1` before the materials are made (own programs), `SL.LIGHT.cheap(0..3)` while playing (uniforms).
- Taps now: goods on a shelf 1 more than before (2 more in sun or lamp light), 1 more within 5 m for slShadeM. Floor, walls, far goods as before. `python3 bake/light/cost.py A.js B.js B.js:low` compares two versions on this machine (not on a Quest): packs on a shelf about 40 % dearer than in round one, floor and walls the same.
- **Before and after**, noon, headset settings, `ROOT=.. python3 bake/light/shots.py OUT.jpg 12` (the six places are in it):
  1. baby aisle: evenly white shelves, packs float | boards bright at the edge, dark at the back, packs stand in their own shade
  2. grocery aisle: grey on grey | deep compartments, sun strip cut by the boards
  3. tills: flat, floor glossy already | darker hall behind, floor windows stand out
  4. main aisle end: end cap as bright as the ceiling | end cap graded from top to bottom
  5. clothing: warm patch without form | the patch shows the window's cross bars, richer wood
  6. produce: everything equally lit | tables sink into shade, fruit keeps its colour
