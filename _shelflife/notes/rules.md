# Rules (combining, building)
`src/40_rules.js` (rules), `src/41_build.js` (building). Tests: `node test/rules.mjs` (about a minute, `SEED=9` for another walk, `FULL=1` for every pair), `node test/rules_count.mjs 60000 write` (the numbers below), pictures: `test/rules_look` (`node things.mjs sample.json && python3 shot.py OUT.png "cols=5&rows=5"`).

## How it works
- A rule: `R(id, family, 'words for A', 'words for B', { when, label, secs, pr, hint, do(K, a, b) -> text })`. Words: space = and, `|` = or, `!` = not. A word is a product tag, a tag a rule gave, or a state in `PRED` (water, dirtyw, hotw, free, mouth, small, long ...). `pr`: the highest that fits is offered first, `RULES.all` gives the rest.
- More tags and sheet areas for products: tables `more` and `area` at the top of `40_rules.js`. Colours of cut food: `FLESH`, `LOOKS`.
- `K.be(thing, name, parts, 'tags gained', 'tags lost', numbers)` turns a thing into the new one in place, `K.take` uses up pieces, `K.make` makes another. Parts are laid with the drawing board `SL.RX` (`seat` = the mouth of the vessel, `move`, `settle`, `surf`, `slab` = wood, card or cloth of a given size).
- `apply` returns `{ made, gone, changed, main, text, first, id }`. Most rules change the main thing in place: it is in `changed`, `main` is its u.
- `RULES.tick(W)`: names and looks of what has dried, risen, baked, soured. All other clocks are SIM's.
- `BUILD.pieces`, `can`, `make`, `undo` (takes apart), `around(W, x, z)` (shelter from walls and roofs). A piece asks for roles (`ROLE`), the cheapest fitting material is used first (`stuff`: strength, warmth, light, cost).
- Danger rules (bleach with acid, bleach with alcohol, charcoal indoors) only have consequences, no amounts and no recipe. No weapons: the pointed pole and the long cutter only have the tag `ratpole`.

## For SIM: what made things carry
A made thing keeps a product id as `p` (its main part) and overrides that product's numbers in `I.d`. **Read every number through `SL.prop(I, k)`** = `I.d[k] ?? CAT[I.p][k]` (defined at the top of `40_rules.js`, which loads before `42_sim.js`). So `hold, eat, serve, life, warm, soft, burn, lum, watt, wh, heat, pv, seed, cell` all just work on made things.
A sealed product may have `liq: null` and `open: false`: it is still full of `CAT.liq`.

Fields in `I.d` that want a clock (SIM acts on them):
| field | meaning |
| --- | --- |
| `catch` | m2 of rain area; 1 mm of rain = 1 litre per m2, runs into `I.liq` up to `hold` (only under open sky or an open roof window) |
| `still` | litres of clean water per sunny day; takes dirty or salt water out of `I.liq`, puts clean into `d.got` ml |
| `filter` | `{ dirt, germ, lph, left }` share taken out, litres an hour, litres until clogged. The rule "filter" itself cleans the water it is given |
| `sodis` | hours of sun still needed until germs are gone (count down in light over 5000 lux) |
| `eat, mix` | a dish: `eat` as in the catalogue for all of it, `mix: [{ p, share }]`. `eat.raw` / `eat.dry` until SIM has cooked it (dry also needs `eat.need` ml of water in the pot) |
| `stove` | `{ kw, eff, smoke }`; `fuel` MJ loaded in it |
| `shelter` | `{ warm 0..1, dry 0..1 }` for who is inside |
| `soil` | `{ l, fert 0..1, hold 0..1, moist 0..1 }`; `selfwater` ml in a bottle or wick store; `green` degrees warmer; `growlux`; `trellis` 0..1; `mulch` 0..1 |
| `comp` | `{ green, brown, age }` kg, becomes compost |
| `shroom` | `{ kg, age }` mushroom block |
| `gen` | watts at full effort; `pv` watts in full sun; `ac` watts of mains out; `wh` stored |
| `reflect` | factor on `lum` in front of it |
| `trap` | 0..1 chance a night; `bait` 0..1 |
| `toilet` | uses left; `carry` kg; `alarm` 1; `cool` hours of cold left; `dry` hours until dried; `sprout` hours until sprouted |

## For the lead: how made things look
`parts: [{ p, x, y, z, rx, ry, rz, s?, open?, fill?, as? }]` metres round the base, Euler order YXZ, turned round the part's own base middle, `s` a number or [x, y, z] along the part's own axes. `p` is a product id or one of the raw shapes below, `as` = draw it in that product's colours. If a raw shape is missing, skip the part: the thing still reads.

## Raw shapes no product has (wanted from the meshes owner; normalised like the others, base at y 0, centred, 60 to 400 triangles)
| name | size m | what |
| --- | --- | --- |
| x_cloth | 1 .012 1 | rumpled cloth lying flat, mat 8 |
| x_sheet | 1 .01 1 | tarp with folds and hem, mat 1 |
| x_film | 1 .006 1 | clear film, mat 4 |
| x_foil | 1 .006 1 | crumpled foil, mat 17 |
| x_drape | 1 1 1 | cloth thrown over a box, top and four hanging sides with folds, open below, mat 8 |
| x_cap | .3 .05 .3 | clear film stretched over a round rim, short skirt, mat 4 |
| x_capcloth | .3 .05 .3 | the same in cloth, mat 8 |
| x_tube | 1 1 1 | half-round hood along z, ends closed, clear, mat 4 |
| x_rope | .012 1 .012 | straight twisted rope, upright, mat 8 |
| x_ring | .3 .03 .3 | rope wound twice round something, mat 8 |
| x_band | .1 .05 .1 | one turn of tape, thin open ring, mat 1 |
| x_stick | .02 1 .02 | round stick, upright, mat 7 |
| x_soilr | .3 .03 .3 | round lumpy soil surface, mat 15 |
| x_soilq | 1 .04 1 | square lumpy soil surface, mat 15 |
| x_grain | .3 .03 .3 | round heap surface, matt, mat 1 (sand, gravel, rice) |
| x_water | .3 .004 .3 | round liquid surface, mat 11 |
| x_cuplow | .065 .11 .065 | lower half of a clear bottle, cut open, mat 4 |
| x_cuptop | .065 .1 .065 | upper half standing on its neck, wide end up, mat 4 |
| x_tin | .075 .11 .075 | opened tin, no lid, no label, seen inside, mat 5 |
| x_flame | .02 .05 .02 | candle flame, mat 10 |
| x_log | .08 .08 .3 | roll of paper tied with string, lying, mat 13 |
| x_scraps | .3 .05 .3 | heap of peel and paper scraps, mat 1 |
| x_slices | .1 .012 .1 | a few slices of fruit, mat 1 |
| x_strip | .06 .004 .5 | cloth strip, mat 8 |

## Count (node test/rules_count.mjs 60000 write)
- 237 rules in 16 families. 295 products, 43660 pairs.
- As sold, 5263 pairs match a rule (5938 different things to do with them); 2955 of these pairs do more than tie, tape, pour, wrap, stack or write.
- Depth 1: 2238 different results (1428 without the plain unions).
- Depth 2: 8632 new results seen in 149809 tried pairs, plain unions left out (12.1 % match).
- Depth 3: 7124 more seen in 60000 random tries; at least about 113826 by the seen-once, seen-twice estimate (Chao1).
- Seen by name in all: 17994.
- Of these, 12428 are dishes and sandwiches (1282 of them named as mistakes: candy with fish and the like), 5566 are things: tools, light, water, beds, garden, power.
