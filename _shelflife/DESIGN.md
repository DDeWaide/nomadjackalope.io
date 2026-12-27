# Shelf Life: the contract everybody builds against

A survival sandbox for the Quest 3 (WebXR, in the headset's own browser, no PC). You are locked in a big box store, **Holloway**, after the power went out. Hyper-real, dark at night, lit by roof windows by day. Everything on the
shelves works for what it is meant for, wears out, rots, burns, gets wet, and combines with other things. Goal: stay alive as many days as possible. Produce rots in about a week. The drinkable liquid is what stands on the shelves, until
the player learns to catch rain, filter, distil, compost and grow food indoors.

The chain is invented. **Never use or imitate a real retailer or brand** (no bullseye, no red-and-white Target look, no real product names or packs). Holloway: deep teal `#0f5f5c`, warm orange `#f28c28`, off-white `#f6f3ea`, dark ink `#16201f`.
Its own mark is the word "holloway" in lower case, bold round letters, with a small orange rising half-sun over the double l. House brands and all pack names are in `src/12_catalog.js`.

## Read first
- `src/05_base.js` shared names (SL, RND, hash, clamp, lerp, smooth, SL.on / SL.tell, SL.fault)
- `src/12_catalog.js` every product: id, shape, size, tags, props, three art colours. **The single source of truth.** Ids and sizes are fixed. A logic owner may add tags and props to a line, and only the lead adds products
- `src/15_layout.js` the floor plan (`LAY`), the stock (`SL.stock`, `SL.slotAt`)
- `test/load.mjs` loads the logic files in node

## House rules
- Everything lives in `/home/claude/sl/_shelflife` (sources, bakers, tests) and `/home/claude/sl/shelflife` (what the browser gets: `data/`, `audio/`). Write only the files you own (below). Nobody but the lead uses git.
- Page sources are plain scripts joined in the order of their names inside ONE function scope: `const` at top level is shared by all files. Prefix nothing-special helpers so they do not clash. Comments are `/* */` only, never `//`. No emoji. No npm imports: `THREE` (r170, with GLTFLoader, KTX2Loader) and `RAPIER` are globals.
- The machine has 2 cores and no graphics chip, shared by seven people. `nice -n 10` for anything over a few seconds, one heavy process at a time, C (gcc -O3 -march=native) for hot loops. Pictures come from Chrome with SwiftShader (`/usr/bin/google-chrome`, args `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --no-sandbox`, python playwright is installed) or Blender (`import bpy`, 5.3, Cycles on the processor, few samples).
- Tools: node modules in `/home/claude/lib/node_modules` (three 0.170, esbuild, ktx2-encoder, meshoptimizer, iwer, rapier3d-compat). npm and GitHub are reachable, other sites are not. Fonts: `npm pack @fontsource/NAME` in a folder of your own under `/tmp`.
- Quest budget for the whole picture: about 130 draws and 600,000 triangles **per eye**, chip memory under 340 MB in all, no post-processing, no transparency where an opaque trick does it.
- Look at your own work in pictures, at full size, and be hard on it: the owner asked for "hyper realistic" and "make this thing look amazing". Fix what looks like a toy.
- Finish with a short report: what is there, how it is used, what is weak. Put lasting notes in `_shelflife/notes/YOURNAME.md` (short).

## Space
Metres. x east, z south (front doors), y up, floor at 0. A facing `a`: 0 looks to +z, PI/2 to +x (three.js rotation.y). Product meshes stand on their base, centred, front towards +z.

## Owners

| Who | Files | What |
| --- | --- | --- |
| lead | `05, 12, 15`, `30_goods.js`, `50_*` to `90_*`, shell, build | engine, goods renderer, hands, physics, cart, notebook, page |
| meshes | `bake/meshes*`, `data/goods.*`, `data/skins.*` | product shapes, crops, hands |
| labels | `bake/labels*`, `data/labels*` | every pack's printed artwork, shelf price strips, store signs |
| store | `bake/store*`, `data/store.*`, `data/surf.*`, `src/20_store.js` | building shell, shop furniture, surfaces |
| light | `bake/light*`, `data/light.*`, `src/10_shade.js`, `src/18_light.js`, `src/19_sky.js` | the baked daylight, the one shading model everybody uses, lamps, sky |
| sim | `src/42_sim.js`, `test/sim*.mjs` | body, air, warmth, weather, rot, fire, power, garden, what each thing does |
| rules | `src/40_rules.js`, `src/41_build.js`, `test/rules*.mjs` | combining things, building |
| sound | `audio/*`, `shelflife/audio/*`, `src/60_sound.js` | recorded sound |

## Product meshes (meshes -> lead)
`data/goods.bin` + `data/goods.json`: `{ shapes: { NAME: { lods: [{ v, nv, i, ni }, ...], skin: layer or -1, fam: 'wrap'|'box'|'flat'|'none', flame: [x, y, z]?, lens: [x, y, z]? } }, stride: 20, ... }`.
Each shape is normalised to x, z in -.5 .. .5 and y in 0 .. 1; it is scaled by the product's w, h, d (so model it at the true proportions of its products and divide). LODs: 0 up to about 1,500 triangles (3,000 for the few hero shapes, 300 to 600 for plain packs, with rounded edges and real detail: crimps, caps, threads, seams, handles), 1 about 150, 2 about 12 to 40 (keeps the silhouette and the label).
One vertex, 20 bytes: position int16 x3 normalised (value / 32767 * 1.0, y too: 0 .. 1) + int16 spare, normal int8 x3 + `mat` uint8, uv uint16 x2 normalised, `ao` uint8 (dents, undersides, inside of handles), `part` uint8 (0 body, 1 lid or cap which disappears when open, 2 content seen when open, 3 moving part), 2 spare. Indices uint16, vertices stay under 65,535 per shape. Counter-clockwise.

`mat`: 0 printed label (uv = place on the product's label sheet) | 1, 2, 3 plain plastic or paint in art colour 1, 2, 3 | 4 clear plastic or glass | 5 bare metal | 6 black rubber or plastic | 7 wood | 8 cloth in colour 1 | 9 organic skin (uv on the skin layer) | 10 lens or bulb, glows when on | 11 the liquid inside | 12 white plastic | 13 cardboard | 14 cloth in colour 3 | 15 soil or grain | 16 leaf (uv on the skin layer, cut out by its alpha) | 17 chrome or mirror

Label sheet, one picture per product (y up in uv):
- `wrap` (cans, bottles, jars, jugs, tubs, rolls): u runs round the thing, front panel 0 .. .5 with its middle at .25 facing +z, back panel .5 .. 1. v from the label's lower to its upper edge.
- `box` (all cartons, ream, bar): front u 0 .. .4, right side .4 .. .5, back .5 .. .9, left side .9 .. 1, all at v 0 .. .8. Top (and bottom) u 0 .. .4, v .8 .. 1.
- `flat` (blister cards, pouches, bags, sacks, packets, books): front u 0 .. .5, back .5 .. 1, full height. Books: spine at u .48 .. .5.
- `none`: the shape has no print beyond what its colours do.

`data/skins.*`: a texture array, 512 x 512 per layer, colour in rgb, cut-out in alpha, KTX2 or WebP sheets (say which), at most 28 layers: skins of all produce, wood grain, cloth weave, cardboard, soil, leaves.

## Labels (labels -> lead)
`data/labels.json`: `{ pages: [file...], rects: { PRODUCTID: [page, x, y, w, h] in 0..1, y up }, price: {...}, signs: {...} }` and the pages (4096 x 4096, KTX2 with mipmaps, colour is sRGB). A few pixels of bleed round every rect.

## Store (store -> lead)
`src/20_store.js` defines `SL.STORE = { load(): Promise, group: THREE.Group, update(W, dt), ... }` made only of what is in `LAY`. Every surface uses the shading of `10_shade.js`.

## Light (light -> all)
`src/10_shade.js` gives `SL.GLSL.light`, a chunk with `vec3 slShade(vec3 pos, vec3 n, vec3 v, vec3 albedo, float rough, float metal, float ao)` (world space, returns the finished colour before `slOut`), `vec4 slOut(vec3 c, float a)` (exposure, tone curve, sRGB) and `SL.U`, the shared uniforms. `SL.shader({ vertex, fragment, defines, uniforms })` returns a THREE.ShaderMaterial (GLSL3) that includes all of it.
`src/18_light.js` gives `SL.LIGHT = { load(): Promise, update(dt, { hour, day, cloud, rain, head }), lux(x, y, z) -> daylight in lux, lampLux(x, y, z), lamp({ pos, dir?, col, lum, cone?, range }) -> handle with .on .pos .dir .lum .free(), roof(id, open) }`.

## Things (sim, rules <-> lead)
A thing in the player's world is a plain object that can be written to JSON:
```
I = { u, p (product id), n (pieces left), q (0..1 of a portion good left), open, liq: null | { k, ml, dirt, germ, salt }, rot 0..1, cook 0..1, temp C, wet 0..1, burnt 0..1, lit, on, wh, cells: [{ cell, wh }],
      grow: null | {...}, add: [tags gained], cut: [tags lost], name?, parts: null | [{ p, x, y, z, rx, ry, rz, s? }], size?: [w, h, d], big?: 1, where: 'world'|'hand'|'cart'|'pack'|'worn', x, y, z, a, d: {} (whatever a rule wants to remember) }
```
`parts` are how a made thing looks: the products it was made from, laid out in metres round its base, drawn by the lead with their own meshes. So a bottle taped to a filter looks like exactly that bottle and that filter.
`SL.tag(I, 'cut')` asks for a tag: product tags + add - cut, plus those that follow from its state (`empty`, `full`, `wet`, `dryfuel`, `lit`, `charged`, `opened`, `rotten`, `haswater`, `cleanwater`, `dirtywater`, `hot`, `frozen`, `flat` ...). Defined in `42_sim.js`.

`SIM` in `42_sim.js`:
- `SIM.fresh({ seed, plenty, season })` -> `W`, the whole world as JSON-able data: `W.t` hours since the start (starts at 9.0 = nine in the morning of day 1), `W.items` { u: I }, `W.body`, `W.air`, `W.wx` (weather), `W.fix` (fixtures), `W.log`, `W.known` (recipes found), `W.ev` (events the engine takes out and plays)
- `SIM.make(W, pid, over)` -> I (put into W.items). `SIM.gone(W, I)`
- `SIM.tick(W, dh, env)`: env = `{ x, y, z, work 0..1, lying, lux(x, y, z), lampLux(x, y, z), shelter: { warm 0..1, dry }, held: [I, I] }`, dh in hours, called ten times a second with small steps and with big ones while asleep
- `SIM.verbs(W, I, ctx)` -> `[{ v, label, secs }]`, the first is on the trigger, the second on the A / X button, more in the notebook. `SIM.act(W, I, v, ctx)` does it. ctx = `{ near: [I...], other: I | null (in the other hand), spot: id | null, x, y, z }`
- `SIM.verbsAt(W, spotId, ctx)`, `SIM.actAt(...)` for fixtures: toilets (the tanks hold clean water), sinks, water heater, roof ladder and roof windows, sofa, panel ...
- `SIM.stockRot(W, pid, room)` 0..1 for goods nobody has touched yet
- `W.body`: `{ water, food, rest, warm, clean, mood, health: 0..100, vit, sick: [...], worn: { slot: u }, dead: null | { why, day } }`
- events in `W.ev`: `{ k: 'say', text }`, `{ k: 'sound', id, u? , x, y, z }`, `{ k: 'spawn', u }`, `{ k: 'gone', u }`, `{ k: 'fx', id: 'smoke'|'steam'|'spark'|'splash'|'dust'|'flies', x, y, z, s }`, `{ k: 'found', id, text }`, `{ k: 'dead' }`

`RULES` in `40_rules.js`: `RULES.match(W, A, B)` -> `null | { id, label, secs }` (two things held together, or one held against one that stands; the order does not matter), `RULES.apply(W, A, B, m)` -> `{ made: [I], gone: [u], changed: [u], text }`, `RULES.ideas(W, I)` -> up to 4 short lines on what this thing could be good for. Rules ask for tags, never for product ids, so that thousands of pairs work.
`BUILD` in `41_build.js`: `BUILD.pieces` -> `[{ id, label, size: [w, h, d], note }]`, `BUILD.can(W, id, near)` -> `{ ok, use: [{ u, n }], missing: [text] }`, `BUILD.make(W, id, near)` -> `{ made: I, gone: [u], changed: [u] }`. Pieces snap to a grid of .25 m and quarter turns.

Time: one day in the game is 16 real minutes by default, sleep runs fast.
