# Meshes: what is in goods.bin / goods.json / skins.*

`goods.json`: `{ stride: 20, bin: 'goods.bin', shapes: { NAME: { lods: [{ v, nv, i, ni }], skin, fam, size: [w, h, d] metres it was modelled at, flame?, lens?, liq?: [y0, y1], tris: [..] } }, alt: { PRODUCTID: SHAPE }, panel: { PRODUCTID: [w, h] cm }, skins: { layers: [names], file } }`
`v` byte offset of the first vertex, `nv` vertices, `i` byte offset of the first uint16 index, `ni` indices. Indices count from the shape's own first vertex.

- **alt**: some shape names cover very different proportions (a bleach jug and a motor oil jug). Those products have a mesh of their own: `const s = G.shapes[G.alt[pid] || CAT[pid].shape]`. Without it you still get a valid mesh, only stretched.
- **Vertex** bytes: 0 pos int16 x3 (x, z -.5 .. .5, y 0 .. 1, value / 32767), **6 int16 finish**, 8 normal int8 x3, 11 mat, 12 uv uint16 x2, 16 ao uint8, 17 part, **18 skin layer (255: none), 19 rep**.
- **Skin rule**, the same for every material: when byte 18 is not 255, sample `skins` at `vec3(uv * rep, layer)` with repeat wrapping. Fruit skins, leaves, but also wood grain (mat 7), cloth weave (8, 14), cardboard (13), soil (15) come this way, at their true scale. For mats 1, 2, 3, 8, 14 the layer is a neutral grey detail map: multiply `artcolour * skin.rgb * 2.` (grey .5 = no change). For 7, 9, 13, 15, 16 it is the colour itself. (13 and 15 and 7: tint with art colour 1 only if you want to.)
- **Normals** are the true ones of the real object: only rotate them with the instance, do NOT apply the inverse of the w, h, d scale.
- **part**: 0 body | 1 lid, cap, tab: hide when open | 2 shown ONLY when open (flaps, inside walls, contents, foil seal) | 3 moving (wheel, crank, trigger)
- mat 11 (liquid) fills the vessel from `liq[0]` to `liq[1]` (y, 0 .. 1). For a part filled one clamp the vertex: `y = min(y, mix(liq0, liq1, fill))`; the body has rings all the way up so that this works.
- mat 4 (clear) shells are closed on the outside only. Draw them after the liquid.
- `flat` products that lie on their back (deeper than high: hotdogs, tortilla, sponge, curtain, showercurtain) have their front print facing **up**, readable from the front (+z) side; `panel` gives the true width and height in cm of the front panel of each product: `wrap` = whole way round x label height, `box` = front, `flat` = front.

## Added later
- each lod has **`nc`**: the first `nc` indices are the closed thing, the rest (`ni - nc`) is part 2 (contents, flaps, bottle threads). Draw `nc` for everything that is not open: a can falls from about 1,640 to 1,200 triangles.
- `lods[2]` of look-alike variants points at the same bytes (`v`, `i` equal): one draw can serve them all.
- `skins.ktx2`: 30 layers, 512 x 512, UASTC array with mipmaps + zstd, 6 MB, 10 MB on the chip. Flagged sRGB; the grey detail layers (cloth, fleece, grain, rope, paper) average .5 **linear**. Row 0 of the data is v = 0.
- mat 16 is also used for wire mesh (strainer, rain barrel lid), so rot should not touch it on things that are no food.
- Cart: `cartwheel` (13 cm, axle along x, base on the floor) at x +-.215 z -.34 and x +-.17 z +.35. The cart's handle is at the back (-z), 1.02 m up.
- Trays of berries and salad have no clear lid, a card sleeve holds them shut (part 1).

## Round 2
- **finish** (byte 6): 0 as the material says, 1 crinkled film, 2 uncoated paper, 3 coated carton, 4 paper sticker on a hard thing, 5 foil, 6 rough moulded plastic, 7 polished.
- **Skins** `fur` (grey detail, plush) and `metal` (the colour itself: brass, copper, zinc, steel, rust, iron, blued, foil). Mat 5 with a skin layer: albedo = skin colour.
- **`vars`** (1 or 2): sisters `NAME~1`, `NAME~2` for bags, sacks, folded cloth, so that a row does not look cloned. Closed only: use NAME as soon as the thing is open.
- **Clear vessels**: what is in them is a body of its own a little inside the wall (LOD 0 and 1; LOD 2 has none, its clear parts are to be drawn solid). Liquids are mat 11 with rings up to `liq[1]`; jam, peanut butter, jelly, hot sauce, wide jars and candle wax are art colour 1 (jelly: 3). Food boxes and the tray of jars are empty.
- **Points** in the same units as `flame`: stove `gas`, propane `valve`, x_regulator `valve` and `out`, x_gashose `gas` and `out`, burner and x_gasbase `gas`, clamps `wire` and `bite`, lantern and flashlight `door` and `doorway`. Two parts join when their points fall together. Hide the propane's cap (part 1) when something is screwed on.
- **part 3** is also the battery door of lantern and flashlight and the gate of the carabiner.
- Opened flaps lie nearly level: y cannot go above 1.
- LOD 1 keeps 20 to 24 sides on round things: `lathe` drops rings there, not sides.
- Size is held down by `LIM0`, `LIM1`, `slim` in meshes_build.py and by `weld` in meshes_kit.py. Limit about 18 MB.
- `meshes_sheet.py ... pane=1` draws clear parts as a fine screen, to see what is inside.

## Baking
`python3 bake/meshes_build.py [shape ...]` (all: about 4 minutes; keeps finished shapes in /tmp/mw/cache, so after a restart run it without names) -> goods.bin, goods.json. `meshes_skins.py [layer ...]` then `node bake/meshes_ktx.mjs OUT.ktx2` -> skins. `meshes_check.py` checks the files. `meshes_sheet.py OUT.png id,id lod=0 open=1 real=1` and `meshes_look.py` draw them from the real files.
Shapes: `meshes_packs` (packs), `_home`, `_tools`, `_big`, `_produce`, `_crops`, `_raw` (helpers, x_*), `_round2` (broken pieces, joining parts, more pack shapes), tools in `_kit` and `_parts`. A new product with a known shape name only needs a rebuild.
Needs outside the repo, in /home/claude/mpy: `pip install --target` mapbox_earcut and shapely; `libkit.so` (gcc line on top of meshes_kit.c); `libmeshopt.so` (github zeux/meshoptimizer, src: simplifier, vcacheoptimizer, overdrawoptimizer, vfetchoptimizer, indexgenerator, allocator .cpp, g++ -O3 -shared -fPIC).
