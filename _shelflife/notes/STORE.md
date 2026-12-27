# Store: the building and its furniture
`src/20_store.js` (its head says how to use it) draws `data/store.bin` (geometry), `data/store.json` (pieces, what opens, signs, extra solids), `data/surf_a.ktx2` and `surf_n.ktx2` (16 layers of 1024, 43 MB on the chip).

**Everything is baked from LAY.** After any change of `15_layout.js`: `cd _shelflife/bake/store && node build.mjs WORK && python3 floor.py WORK && node ktx.mjs WORK a ../../../shelflife/data/surf_a.ktx2` (the floor's dirt and shadow map is layer 15). From nothing: `sh all.sh WORK`. `node build.mjs WORK noao` skips the shadows, for a quick look.

| File in bake/store | Makes |
| --- | --- |
| kit.mjs | small solids: box, rounded box, drawn profile, turned shape, bar, tube, scan. Size classes: NEAR 1, middle 2, FAR 4, added up |
| shell.mjs | floors, walls, roof, steel, ducts, pipes, dead lights, entrance, garden centre |
| shop.mjs | all furniture, stock room, small rooms, things that open, signs |
| surf.py, trim.py, scans.mjs/.py, floor.py | layers 0-12, 13 (small printed parts), 14 (CC0 Poly Haven furniture), 15 (floor map) |
| dummies.py/.mjs | shop dummies with clothes, from distance fields |
| ao.c, ktx.mjs, build.mjs | shadow at every corner, texture packing, the bake itself |

Vertex flag (aM.w): 0 plain, 1 floor (dirt map), 2 floor of .3 m tiles, 3 leaf (cut by darkness, own draw), 4 clear wavy sheet, 5 wall with dirt at the foot, 8 light well, 9 mirror.
Sign ids and sizes come from the labels owner (`bake/labels/signs_list.py`); an id without artwork gets a plain teal board.
Roughness .62 is a step in `slShade` (mirror image or not): materials with r < 1.3 are held under .6, the others over .64.
Pictures of the store alone: `python3 _shelflife/test/store.py OUTDIR 'name:x,z,yaw,pitch' ...`
