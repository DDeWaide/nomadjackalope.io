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

## Round two: things that join for good
**Order for the lead when a rule is done** (`r = RULES.apply(...)`): `gone`, `made`, `changed` as before, then
- `r.put: [u]`: these stay things of their own (a pot on a burner, a lamp beside the station), but `apply` has set their `x, y, z, a`: take them out of the hand, body still, exactly there. Lifting it again is just picking it up.
- a part with `slide: [x, y, z]` comes from there (metres, in the frame of the whole thing) and ends at its place. A part with `hide: 1` may be dropped when it has arrived (batteries, a bulb); `RULES.tick` clears what is left of them.
- `x_` shapes take their colours from `as`. **A part whose `p` is a product should take `as` too** (sliced bread, a present, a taped sleeve): use the art of `as`, the mesh of `p`.
- `I.d.paint` = '#rrggbb' tints the whole thing, all parts. `I.d.flame` = where the flame stands.

**Taking apart, folding, tearing**: `RULES.solo(W, I)` -> `[{ v, label, secs }]` for the verbs of one thing (`~apart` with a label that fits, such as "Unscrew the propane", `~unfold`, `~fold`, `~tear`); `RULES.act(W, I, v)` does it and gives the same result as `apply`. `RULES.partLabel(I)` and `RULES.part(W, I)` are the first of these alone. The last thing that was added comes off first; what was used up meanwhile stays used up (a half empty cylinder comes back half empty). Glue, tape, wire twists and anything cut do not come apart. Notes for it are kept in `I.d.und`.

**SIM verbs that do the same thing without the look**: a rule names them in `over` (`gas`, `cells load`, `stoke loadbox`, `plug`, `cool`). `RULES.byId[m.id].over`: leave those verbs out of the list while the rule is on offer.

**A rule option** `un: 1` makes it undoable, `off` is the label, `ok(I)` says whether it still holds, `back(K, I, B, was, cells)` settles what the returned thing B gets, `undo(K, I)` is for docked things.

**Soil**: `I.d.top` = height of the soil, `I.d.bed` = [w, d, x, z] of it. `RULES.relevel(I)` sets both and the drawn soil to `I.d.soil.l`; call it when a sack is tipped over a planter that a rule has made (`RULES.tick` does it too, a little later).

**Exact points**: `SPOT` in `40_rules.js` (valve, gas, fire, terminals, sockets, tap ...), a point of the same name in goods.json wins. `pin(part, its point, place)` sets a part so that the point is exactly there; `cable(A, B, sag)`, `arc`, `rod`, `turnBox` (tape round something with corners).

**Variants**: every table and every `bs(I) === 'id'` goes by the base (`root`), so a variant needs nothing. A variant with `own: 1` counts as a product of its own: only its tags speak. Names use its own short name (`own`), books, magazines and games go by their kind.

Pictures: `node test/rules_look/things.mjs test/rules_look/joined.json && python3 test/rules_look/shot.py OUT.png 'cols=5&rows=4&from=0&a=.55'` (`a` = side it is seen from).

## Read by eye: random pairs with all variants loaded
Always the first thing offered. Counted as nonsense: what no one would try, or what comes out with a silly name or effect.
| sample | pairs read | nonsense | what it was |
| --- | --- | --- | --- |
| 1 (seed 101) | 200 of 200 | 29 | painting ginger, soap, tape and foil; food into paint tins; "the the quiet house"; a dressing with pancake syrup; a new tote turned to compost by a paperback; a pole wrapped in a backpack; a tin forced with a razor |
| 2 (seed 202) | 145 of 230 (not the plain tying, writing) | 14 | book titles as if they were things; soap poured into a cleanser; a rain catcher into the compost tumbler; hair color painted blue |
| 3 (seed 303) | 120 of 200 (not the plain tying, writing, painting, beds) | 7 | dry shampoo wound round a mop; a toy knight called "the bear"; a mug that sands a bike |
| 4 (seed 404) | 200 of 200 | 11 | splints padded with work gloves; a pot of nothing but sesame oil; wood stain painted brown; a scent bag made of a glove |
| 5 (seed 505, after all that) | 150 of 150 | 5 | felt toy mice as a seat; a plastic figure in a rain shell; cotton swabs painted red; a pot of dry raisins |
All but the raisins are mended in the rules, not in a list of exceptions by id. So about three in a hundred still raise an eyebrow, and now and then a clumsy article ("a duck pate").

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
- 263 rules in 16 families. 368 products, 67896 pairs.
- As sold, 9822 pairs match a rule (11499 different things to do with them); 3699 of these pairs do more than tie, tape, pour, wrap, stack, write, paint or put one thing in another.
- Depth 1: 5205 different results (1623 without the plain unions).
- Depth 2: 12549 new results seen in 239087 tried pairs, plain unions left out (10.8 % match).
- Depth 3: 7348 more seen in 60000 random tries; at least about 185412 by the seen-once, seen-twice estimate (Chao1).
- Seen by name in all: 25102.
- Of these, 15528 are dishes and sandwiches (1647 of them named as mistakes: candy with fish and the like), 9574 are things: tools, light, water, beds, garden, power.
