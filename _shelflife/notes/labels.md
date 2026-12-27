# Labels: what is in labels.json and how it is baked
`shelflife/data/labels.json`: `pages` labels0 + labels1 (4096, products; page 1 also holds the price strips and magazine covers) + labels2 (2048, signs). UASTC KTX2, sRGB, mipmaps, bottom row first: v runs up, nothing to flip. A rect is `[page, x, y, w, h]`, x and y = lower left corner, 0..1.
- `rects[PRODUCTID]` the label sheet, laid out by family (wrap, box, flat) as in DESIGN.md. Books and flatbox: front 0 .. .48, spine or edge .48 .. .5. Things without a pack (tools, cloth, devices) have a small sticker or brand plate, `flat` layout
- `price[PRODUCTID]` shelf strip, 70 x 30.6 mm, for everything the store sells
- `signs[ID]`, true size in metres in `signSize[ID]`: `aisle1..16` (`aisles: [{ n, x }]` says at which x each aisle runs), `dept_*`, `lane1..6`, `wordmark*`, `decal_*`, `exit*`, safety signs, `note_*` (handwritten), `stock_*`, `ship_label*`, `box_*` (shipping carton fronts), `tv_*`, `tablet_*`, `poster_*`, `mag1..8`
Rect places move between bakes: always read the json.

## Bake
`bake/labels/run.sh` (LAB=/tmp/lab, masters stay there): `dump.mjs` measures the true label size of each product on goods.bin, `layout.py` gives sizes and places (HERO = who gets more pixels), `bake.py` draws in Chrome (only what changed), `basisu` packs. One product: `python3 bake.py --only soup --no-pages`; `--audit` lists text that leaves its panel or runs into other text.
Art: `art_00_brands.js` (one logo per brand), `art_1*.js` (packs), `art_17_tags.js` (stickers), `price.js`, `signs.js`. A product without art of its own gets `generic.js`. Food, things and landscapes: `pics*.py` (Blender) -> `$LAB/pics/*.webp`.
A new product needs: a line in 12_catalog.js, its shape in `shapes.mjs`, an `ART.id`, a price in `price.js`.
