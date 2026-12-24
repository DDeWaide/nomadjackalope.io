# How the pieces of the VR build fit together

Plain scripts, Three.js revision 160 as the global `THREE` (`/fliegenpilz/three.min.js`), no modules, no other library.
Long lines are fine; use `/* */` for comments, never `//` in the middle of a line. No emoji.

## Space

Rig space is in metres. The origin is the middle of the miniature's ground inside the chest. +x right, +y up, +z toward the player.

- The miniature's window (everything outside it is cut away by the shaders): |x| <= 0.65, -0.50 <= z <= 0.50, y >= -0.06.
- The player's eyes start near (0, 0.62, 0.92), looking down about 35 degrees at the middle. The real floor is at y = -H. H is the table setting, 0.45 to 1.05, default 0.62.
- Game units: one metre is S game units. S is about 16 to 24 on the ground and about 50 in Fliegenpilz's flight. The host scales the player, not the world.

## The chest (a travelling showman's chest on a table)

Closed it is a carved box. Open, the lid stands up behind the miniature and becomes its sky, and the two front doors swing out as wings.

- Inside faces: x = +-0.655, back z = -0.505, floor y = -0.065. Side and back walls stand to y = 0.34. Inside is near-black velvet, so the cut edges of the miniature vanish into the dark.
- Lid: hinged at the top of the back wall (y = 0.34, z = -0.52), 1.02 deep. Open it stands upright, from y = 0.34 to y = 1.36.
- Front rail: a sloping brass-edged desk that carries the counters. It runs from (y 0.035, z 0.515) down to (y -0.045, z 0.60), 1.30 wide.
- Doors: two, hinged at x = +-0.70, z = 0.62, each 0.69 wide, from y = -0.06 to y = 0.34. Closed they meet in the middle. Open they have swung 155 degrees and stand as wings left and right, their inner faces toward the player.

## Room (`_vr/src/40_room.js`, host scope)

```js
const Room = {
  shell,            /* T.Group: walls, floor, window, furniture. Origin on the floor under the chest. Hidden in passthrough */
  table,            /* T.Group: the table. The host puts its top under the chest */
  chest,            /* T.Group in rig space as above: chest, lid, doors, candles */
  async load(base, onProgress),      /* base = '/vr/room/' */
  setTable(H),                       /* stretch the legs: table top at y = -0.075 in rig space, floor at y = -H */
  open(t),                           /* 0 closed .. 1 open: lid and doors */
  sky: [meshBack, meshLid],          /* the panels behind the miniature. Attribute aOpen (vec3): where the vertex is in rig space when open. The host swaps their material */
  cards: [meshLeft, meshRight],      /* flat faces on the outside of the closed doors for the two title cards, uv 0..1 */
  wings: [meshLeft, meshRight],      /* the inner faces of the doors, seen when open, uv 0..1 */
  candles(n),                        /* null = no candles; 0..10 = how many of the ten on the chest's rim burn */
  update(dt, s),                     /* s = { time, k, snap, mood, trip, gentle, night } */
}
```

`s.k` 0..1 is the kaleidoscope (Fliegenpilz's trip and flight), `s.snap` a small texture of the miniature or null, `s.mood` 'doors' | 'fp' | 'kn', `s.trip` 0..1, `s.night` 0..1.

## A game (`vr/fp.js`, `vr/kn.js`)

`_vr/build.py` wraps a game's untouched sources and its adapter in one function, so both games can live in one page. The adapter (`_vr/src/20_fp.js`, `_vr/src/30_kn.js`) is the last thing inside that function. It sees all of the game's own names and may replace functions.

```js
VR_GAMES.kn = function (VR, window, document, location, localStorage, addEventListener, ...) { /* game sources, then the adapter, which ends with: */ return {
  id: 'kn',
  async load(progress),   /* start the game with VR.renderer, load its files */
  start(fresh),           /* a new game, or go on with a saved one */
  step(dt),               /* the game step plus all off-screen drawing. Never draws to the eyes */
  scene(),                /* the THREE.Scene to draw now */
  view(o),                /* o.x o.y o.z = the ground point under the middle of the chest, o.yaw, o.s = game units per metre, o.dim = 0..1 darkness of the whole miniature */
  input(i),               /* i.mx i.mz stick (-1..1, mz toward the player), i.act i.act2 pressed this frame, i.actHeld i.act2Held, i.ray {o, d} in game units or null, i.pick = trigger with the pointer on the miniature */
  hud(),                  /* live values for the counters, see each adapter */
  pause(on), sound(on), gentle(on), quit(),
}; };
```

## Shaders

The host patches every material when it is first compiled (`VR.patch`): it adds the cut at the window's walls, the darkening toward them, and the game's grade (what the flat game's last full-screen pass did to colour). A material opts out with `material.userData.vr = false`, or `{ cut: false }`, or `{ grade: false }`. The patch renames `main` and appends a new one, so a shader needs nothing special. World positions are game units.

An adapter sets `VR.look.kn = { glsl: 'vec3 vrGrade(vec3 c){ ... }', uniforms: { ... } }`.

## Budget for one whole frame, both eyes and shadows

Quest 3: 250 draw calls, 700,000 triangles. The room, table and chest together: at most 12 draw calls an eye and 60,000 triangles.
