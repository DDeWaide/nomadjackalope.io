# Round two: what Damon said after wearing it (December 27, 2026), and who does what

He wore the first build on the Quest, sitting down. "It's a really good start. Let's keep going." In his words:
- "way too much duplication on the shelves and not enough variety"
- "Things should be breakable, especially if you throw a weight at a television ... if you drop a bottle or a cup it should break and there should be glass on the floor"
- "You should be able to tear open bags of soil to add to the pots in the greenhouse area"
- "You should definitely start with some water that's accessible even in the medium mode, I couldn't find any. It was just all vinegar", in many aisles
- batteries for the lanterns and whatever else needs them; "a little propane stove"
- "the graphics are probably a three out of 10 and we should try to get them up to about a seven"
- "if there is a propane stove and a propane bottle they're obviously going to connect together and look like a single unit ... think through combinations and changes like that"
- he sat and "was tiny", could not reach the top shelf; wants a start screen inside VR and a menu on an easy button

DESIGN.md still holds: same owners, same house rules, no real brands, no emoji, `/* */` comments only, nobody but the lead uses git. New this time:

## Speed of work
Two cores for everybody. A photograph of the whole game costs 30 to 80 seconds per picture at 1200 x 900: use `W=560 H=400` for most looks and full size only at the end. One heavy process at a time, `nice -n 10`. Put a working state in place early and keep it working: `build.py` falls back to the last good copy of a file that does not parse, but not for data files, so write data under a temporary name and rename it.

## What makes it a three, seen in our own pictures at the headset's settings
1. Goods float: no contact shadow on the shelf, none on the back wall, no darkness between and behind packs, no shadow from the shelf above. Everything under a shelf is as bright as what stands on top.
2. Large flat clean grey-white faces: shelves, backs, kick plates, walls. No wear, no dust line, no scuffs, no torn labels, no dents.
3. The same few packs over and over, half the shelf bare and spotless.
4. Coarse shapes from 1.5 m on (bowls with eight corners), soft labels.
5. Every plastic, card and metal shines the same way. No clear plastic one can look into, no crinkle in bags, no foil, no thickness of glass.
6. Low contrast: aisles are evenly grey. Real dark stores have bright pools below the roof windows and deep shade between.

Budget per eye on the Quest now: 160 draws, 750,000 triangles, 420 MB on the chip in all. A PC may take three times that.

## Variants (labels owns the list and the art)
`src/13_variants.js`: `V(base, key, name, art, props)` makes a full product `base_key` (say `soup_tomato`) that inherits everything of its base and carries `base: 'soup'`. Brand, size and shape may be changed through props (`brand`, `shape`, `w`, `h`, `d` in metres), so rival brands count too. `SL.base(pid)` gives the base id. **Every table that goes by product id must look under the id first and then under `SL.base(id)`.** The lead has put the machinery in place; the list starts with a few samples.

## Breaking (sim: logic, meshes: pieces, store: fixtures, lead: physics and drawing)
- Catalog prop `brk`: 'glass' | 'ceramic' | 'screen' | 'jug' (plastic that splits and leaks) | 'soft' (fruit that bursts, eggs), `brkAt`: speed in m/s at which it breaks on a hard floor.
- `SIM.smash(W, I, { v, x, y, z, a })` -> `{ kind, spill: { k, ml } | null, bits: number, text }`: takes the thing out of the world, spills what was in it, adds `W.mess` entries, and leaves one or two pieces that can be picked up (product `shard`: sharp, cuts like a knife; `neck` for a bottle).
- `W.mess = [{ id, k: 'glass'|'ceramic'|'liquid'|'soil'|'grain'|'mush', x, y, z, r (metres), c (liquid's name or colour), n, t }]` is drawn by the lead: bits of glass and puddles. SIM decides: walking through glass without shoes or kneeling in it cuts, puddles dry, a broom sweeps it up, a towel soaks it up.
- Shop fixtures: `SL.STORE.smash(name, { x, y, z, force })` -> true if something broke: TVs `tv0..n`, freezer doors, mirrors, till screens, fridge doors, office window, roof windows (thrown at hard). They crack first, break at the second blow or a strong first, keep a jagged edge, and stay broken in the save (`W.broken`: { name: 1 | 2 }). `SL.STORE.hitAt(x, y, z, r)` -> name of what stands there.

## Opening and pouring (sim, meshes, lead)
- Every bag, sack, box, jar, can and bottle has a visibly opened state: sacks and bags torn at the top with a ragged edge and what is in it to be seen (`part` 1 gone, `part` 2 shown), boxes with raised flaps, tins with a bent lid.
- `SIM.tip(W, I, J, dt)`: called while an open thing in the hand is held upside down enough. J is the vessel below, or null for the floor. Pours liquid, soil, sand, rice ... at a sensible speed and returns `{ k: 'water'|'soil'|..., rate 0..1 }` or null when empty. The lead draws the stream and the sound. `SIM.tear(W, I)` opens a bag, sack or box by pulling with two hands (or cuts with a blade).

## Things that belong together (rules: poses and logic, meshes: missing parts, lead: movement)
What obviously connects has to end up as ONE thing that looks made that way: the bottle screwed into the stove's regulator, not a bottle beside a stove. Parts may carry `slide: [x, y, z]` (metres, where they come from: the lead moves them in over a third of a second with a click) and `hide: 1`. See the list in the message to RULES.

## Stock (lead)
The lead rewrites `SL.stock` as a planogram: each product has its one place, blocks of the same thing stand together, categories follow the aisle signs, bare stretches are where people panicked. SIM's `LEFT` amounts are kept by family (`SL.base`).
