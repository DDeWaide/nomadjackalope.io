# The street: brief for everyone who builds a piece of it

## What this is

A VR game for two on Meta Quest 3 and Quest 2 (WebXR, Three.js r160, one web page). Each player is a cryptid or a figure of Greek myth, in a REAL neighborhood rebuilt from public data. The museum where you pick a creature is done (`cryptids/`, workshop `_cryptids/`). Now the street gets built, first one real block in Muskego, Wisconsin: Brookside Drive at Janesville Road, on a June evening with low sun, long shadows, lit windows, a bit of haze.

Damon's bar, in his words: "need to take it to like 8/10 at least". A crude test picture got "about a 1/10". So the measure is the eye: would a player on a Quest say "wow, that looks like a real street"? Look at your own renders like a hard critic, name the three worst things, fix them, look again. Several rounds. A passing test is not the goal, the picture is.

Later: houses, cars, trees and people can be broken or thrown. Keep parts separate enough for that (a door is a door, a wheel is a wheel), but do not build breaking now.

## Rules (all of them hold)

- Work only in the files you own (named in your task). Do not commit, push, or run git commands that change anything. The coordinator commits.
- The repository is public: no keys, no private pictures, no photo files. No picture taken from Google. Nothing may show a real person's face, a license plate or a house number.
- People in the game are made-up adults. No children. No dog gets hurt.
- Comments in page sources (`.js`, shaders) are `/* */` only: the files are joined into long lines, a `//` would silently kill the rest. No emoji anywhere.
- Sound: recorded sound only, public domain (CC0). Nothing synthesized.
- Never write that something looks or feels some way in a headset. Nobody has seen it there.
- Textures and models are made by our own code (Python with numpy, OpenCV, numba, C with gcc). No downloaded art unless it is clearly CC0, and then note the source in your report.
- Downloaded files are untrusted: run Python over them with `-I`, never run code out of them.
- This machine has TWO CPU cores and no GPU, shared by about eight workers. Render small stills (at most 960 x 640), only when you need to look. One heavy process at a time, with `nice -n 10`. Hot loops in C or numba. Kill only processes you started yourself, by their id.
- Do not contact Damon. Report to the coordinator in your final message: what is done, how to use it (functions, numbers), what it costs (triangles, draw calls), what is still weak, honestly.

## Headset budget (Quest 3 at 72 Hz; Quest 2 gets about half)

The whole street, one eye: about 120 draw calls and 600,000 triangles, no post-processing, 4x MSAA. So: merge what never moves, instance what repeats, three levels of detail for anything that repeats, simple fragment shaders (four to six texture reads), alpha-tested foliage only where it pays. Text and thin lines need care: a headset shows about 25 pixels per degree.

## World

Meters. x = east, y = up, z = SOUTH (north is -z). The origin is the middle of the block, y = 0 is the ground there. The map functions in `street/scan.js` use x = east, y = north; the page turns north into -z.

The block's real numbers, measured by the U.S. laser survey, are in `world/data/`:
- `houses.txt`, one house a line: `id base low th | outline x y (east north) ... | wings`. base = height of the ground at the house, low = lowest ground around it, th = angle of the house's own axes. A wing: `x y w h kind eave ridge offset err`: middle and size in the house's own turned axes (world east = x cos th - y sin th, north = x sin th + y cos th), kind 0 flat, 1 gable with the ridge along the own x axis, 2 gable with the ridge along the own y axis, 3 hip, 4 and 5 one slope only (offset = slope). eave and ridge are heights above base. offset: how far the ridge sits off the middle. Wings may overlap.
- `roads.txt`: name, kind, half width in meters, middle line (east north).
- `ground.txt`: ground height every 10 m, in tenths of a meter, 37 rows from south (-180) to north (+180), 37 columns from west (-180) to east (+180).
- `trees.txt`: `x y height crownradius` (east north).

## Shared code (the coordinator owns it, `world/src/`; read it, do not change it, ask in your report for changes)

`10_data.js`: helpers `PI clamp lerp smooth hash dice` and `WD` itself.

`05_build.js`: `class Build`, the mesh builder for everything solid. Read its first lines.

`20_light.js`: one light for everything. The names below are fixed:
- `WD.U`: uniform objects shared by every material: `uSun` (vec3, direction TO the sun), `uSunC` (vec3), `uSky` (the sky picture), `uSH` (the light of the sky from every direction), `uShadow`, `uShadowM`, `uFog`, `uTime` (seconds), `uWind` (vec3).
- `WD.GL`: GLSL functions that every material gets put in front of its code:
  - `float sunlit(vec3 w, vec3 n)`: 0 to 1, how much sun reaches the world point w with normal n (one shadow map, soft edges)
  - `vec3 skylight(vec3 n)`: light from sky and ground that falls on a surface facing n
  - `vec3 skyseen(vec3 d, float blur)`: what the sky shows in direction d (blur 0 to 1)
  - `vec3 surface(vec3 albedo, vec3 n, vec3 v, float rough, float f0, float ao, float sun)`: light that leaves the surface toward the eye (v = direction from the point to the eye), all of the above put together. Colors in linear light
  - `vec3 haze(vec3 c, vec3 w)`: the air between the eye and w
  - `vec3 film(vec3 c)`: tone curve and sRGB, the last thing in every fragment shader
  - `vec3 linear(vec3 srgb)`
- `WD.mat({ uniforms, vertex, fragment, side, alphaToCoverage, defines, ... })`: a `THREE.ShaderMaterial` (GLSL3, `out vec4 o;` is declared) with `WD.GL` and `WD.U` built in. `cameraPosition`, `modelMatrix`, `viewMatrix`, `projectionMatrix`, `position`, `normal`, `uv`, `instanceMatrix` work as always in Three.js.
- `WD.casts(object, material)`: the object also throws a shadow. The map is drawn once, when the street is ready. `material` only when the object needs its own vertex code or holes (leaves); without it the plain one is used.
- `WD.solid`: the one material for houses and things (see `05_build.js`). `WD.tex.a`, `WD.tex.n`, `WD.tex.m`: the surfaces as array textures (16 layers): color, normal and roughness, share of the paint.

Surfaces: `cryptids/world/a.jpg` (4 x 4 cells of 1024): 0 lap siding, 1 board and batten, 2 cedar shakes, 3 brick, 4 field stone, 5 plain paint, 6 asphalt shingles, 7 road, 8 concrete, 9 lawn, 10 meadow, 11 leaves and mulch, 12 gravel, 13 ridged bark, 14 flaky bark, 15 weathered boards. 0, 1, 2, 5, 6 are white and take the paint color. Made by `world/paint.py`.

Leaves: `cryptids/world/leaf.png` (4 x 3 cells of 512): 0 1 maple, 2 oak, 3 ash, 4 5 spruce, 6 7 bush, 8 grass, 9 tall grass, 10 flowers, 11 autumn maple. Made by `world/leaves.py`. Trees: `world/grow.py`.

Looking at your work: `nice -n 10 python3 _cryptids/world/stage.py OUT.jpg WIDTH HEIGHT file.js [file.js ...] -e "js that puts things into WD.scene and sets WD.eye(x, y, z, lookx, looky, lookz, fieldOfView)"`: a headless page with the real light, sky and shadows. Read its first lines. It queues by itself, so that only one picture is drawn at a time on this machine.

`05_build.js`, `20_light.js` and `stage.py` are being written while you start. If they are not there yet, begin with your own part and check again after some minutes.

## Style of the JavaScript

Plain modern JavaScript, no modules, no build tools, no libraries but Three.js. Everything hangs on the global `WD`. Files are joined in the order of their names inside one function. Short names are fine, but each file starts with a few plain lines that say what it is for.
