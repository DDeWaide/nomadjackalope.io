# Life: the cat, the rats, the flies (66_life.js, bake/life.py, data/life.bin + life.json)

## Bodies
- Bake: `PYTHONPATH=DIR nice -n 10 python3 _shelflife/bake/life.py [cat|rat] [PREVIEW.jpg]`, about two minutes. Needs pyfqmr (`pip install --target DIR --no-deps pyfqmr`), numba, scikit-image, and `_badlands/bake/sculpt.py`.
- 31 bones (the badlands 27, a loin, a tail of six). Cat 7,600 / 2,000 / 450 triangles, rat 4,900 / 1,200 / 290. One draw per kind and distance step, one draw for all contact shadows. The bones lie in a 97 x 8 float texture.
- The coat: thin skins over the body, 5 on the Quest within half a metre (38,000 triangles), 2 to 3 further off, 1 from about 7 m. `SL.tell('level', k)` takes them away one by one. Stripes, white patches, mouth, nostrils, iris, lids are worked out in the shader from fields kept per point, so they stay sharp at 20 cm.
- Three coats by seed (`W.life.coat`): 0 brown tabby with white, 1 black and white, 2 ginger with white.
- `Actor.want` = what is asked of a body, 0..1, reached softly: sit, lie, curl, crouch, bow, tail, rub, paw, nod, turn, tilt, lean, ears, blink, jaw, puff. Add new behaviour in `ACT`.
- For photographs: `SL.LIFE.quiet = true; SL.LIFE.show('cat', { x, z, yaw, coat, want: { sit: 1 } })`. yaw 0 looks to -z.

## State (W.life)
coat, seed, t0 (hour of the first glimpse), trust 0..1, hungry 0..1, back (hour she returns), stay (1 = moved in), out, act, x, z, met, meals, joy (mood given today), said (lines already shown). Rats are not kept, only their number, and that is SIM's `W.rats.n`.

## Together with SIM
- Reads `W.cat.here / seen / trust`, `W.rats.n`, `I.d.set / caught / bait / sealed`, `W.air.rooms[].T`. Writes `W.cat.trust, near, here`, `W.rats.n` (cat -.20, trap -.22), `I.q`, `I.d.germ`, `I.d.gnawed`, `I.d.caught`.
- `SL.LIFE.beside` is true while the cat sleeps within 1.9 m of the player: worth a little warmth and better sleep.

## Trust
A meal gives .14 (.08 if nobody is near), a can held in the hand .16, stroking .006 a second. Running at her costs .02. From .3 she rubs along legs, from .42 she follows, above .5 she has moved in and never leaves.
