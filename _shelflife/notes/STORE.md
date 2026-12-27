# Store: the building and its furniture
`src/20_store.js` (its head says how to use it) draws `data/store.bin` (geometry), `data/store.json` (pieces, what opens, signs, extra solids), `data/surf_a.ktx2` and `surf_n.ktx2` (21 layers of 1024, 56 MB on the chip).

**Everything is baked from LAY.** After any change of `15_layout.js`: `cd _shelflife/bake/store && node build.mjs WORK && python3 floor.py WORK && node ktx.mjs WORK a ../../../shelflife/data/surf_a.ktx2` (the floor's dirt and shadow map is layer 15). From nothing: `sh all.sh WORK`. `node build.mjs WORK noao` skips the shadows, for a quick look.

| File in bake/store | Makes |
| --- | --- |
| kit.mjs | small solids: box, rounded box, drawn profile, turned shape, bar, tube, scan. Size classes: NEAR 1, middle 2, FAR 4, added up |
| shell.mjs | floors, walls, roof, steel, ducts, pipes, dead lights, entrance, garden centre |
| shop.mjs | all furniture, stock room, small rooms, things that open, signs |
| surf.py, trim.py, scans.mjs/.py, floor.py | layers 0-12, 13 (small printed parts), 14 (CC0 Poly Haven furniture), 15 (floor map) |
| dummies.py/.mjs | shop dummies with clothes, from distance fields |
| litter.mjs | what was left behind: baskets, cartons, paper, displays, banners; drinks coolers, storm table, standing mirrors |
| wear.py | layers 16-18: grime, lost paint and dust laid over shelves (by piece, `wear: [id, u0, v0, u1, v1]`) and over everything with flag 5 (by its place in the world); crack map (normals, layer 20) |
| papers.py | layers 19, 20: printed paper, card, wire mesh, insulation; black is cut out in the `x..` chunks |
| ao.c, ktx.mjs, build.mjs | shadow at every corner, texture packing, the bake itself |

Vertex flag (aM.w): 0 plain, 1 floor (dirt map), 2 floor of .3 m tiles, 3 leaf, 12 paper or wire (cut by darkness, chunks x..), 4 clear wavy sheet, 5 wall with dirt at the foot, 8 light well, 9 mirror.
Sign ids and sizes come from the labels owner (`bake/labels/signs_list.py`); an id without artwork gets a plain teal board.
Roughness .62 is a step in `slShade` (mirror image or not): materials with r < 1.3 are held under .6, the others over .64.
Breaking: one quad per sheet of glass (`K.panes`), its state 0 whole, 1 cracked, 2 broken in the attribute aB, written only when something breaks; `update` takes it over from `W.broken`. Screens draw nothing while whole. Shelf departments (colours, wood, glass, wire, slat wall, pegs) stand in the table `tone` of shop.mjs.
Pictures of the store alone: `python3 _shelflife/test/store.py OUTDIR 'name:x,z,yaw,pitch' ...`
