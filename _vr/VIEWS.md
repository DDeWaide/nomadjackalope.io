# Three views

`VR.persp` is `chest`, `god` or `first`; `VR.im` is 1 in the last two. `_vr/src/13_view.js` owns them, `_vr/src/fp/*.js` and `_vr/src/kn/*.js` fill in what each game needs. `?view=chest|god|first` forces one.

The player's room is a stiff frame (`rigS`, metres). Only its place, turn and scale in the game's world change:

- **chest**: the middle of the miniature stands in the chest, cut off at its walls.
- **god**: `view()` with `s * .28`, the world's ground 1.5 m under his eyes, no cut, sky all round. `first.god(q, dt)` may change `q` (`x y z yaw s up off near`; `near`: metres from the eyes within which things dissolve).
- **first**: the frame hangs on the hero's eyes. `first.by[G.mode]` has `pose(o, dt)`, `hands(H, dt)`, `input(i, H, dt)`, `enter()`, `leave()`. `first.view(p)` is told of every change of view.

`pose` fills `o`: `x y z` the eyes in world units, `yaw` the vehicle's direction, `s` units per metre, `turn` 0 when the right stick must not turn him, `cut` 1 when the place changes at once, `move` metres a second for the blinders, `dim` darkness, `hurt` red edge.

`hands` gets left and right: `on`, `grp` (a group in the world at the grip pose, -z is the way a held rod points), `p q v spd` in the world, `trig grip trigNow gripNow trigOff gripOff`, `ray`.

`input` gets the usual `i` with the left stick turned to where he looks, `i.sx i.sz` the raw stick, `i.swing` = null or `{ h, v }` when a hand starts a fast swing.

`VR.me` = `eye look flat yaw tilt` (tilt: how far the head is above or below its first height, metres). `VR.wide` widens the culls. Tests without a headset: `VR.setPersp('first', true)`, `flatLook.yaw`, `flatLook.pitch`, `flatHand[0|1]`.

What a view needs beyond the game's own things is made before play and drawn once while the title still says "packing": push a function into `first.early`. It gets the name of the place (`wood sky` or `out in`), makes what is missing and returns the meshes that are not in that scene yet. They are taken out of the scene again afterwards.

Sound: in the two open views everything is heard from its place (`_vr/src/49_ears.js`, and `zz_ears.js` in both games). `VR.soundAt(x, y, z, opts)` gives a place in the world to connect a sound to, or null; `VR.airOf(id).wind` says how hard it blows this moment, so that things can sway with the gust he hears.

**What the giant's hands do (god mode, PC).** `first.lamp()` says how brightly the lantern burns here (0: it stays away). `first.touch(t, i, dt)` is called for each hand with the tip of its stick or the lantern's foot: `t.p t.v t.spd` in the world, `t.fresh` when it has just come, `t.lamp`. Answer with the game's own tracks, bits and sounds and `VR.buzzHand(i, strength, ms)`; never change what counts in the game.

**Snow in the hand (first person and god mode, PC).** `18_snowball.js` owns the squeeze, the ball and all that is drawn of it; `first.snow` (`kn/zz_ball.js`, `fp/zz_ball.js`) says where there is snow (`where`, `kind`, `floor`), whether a squeeze may be snow at all (`may`: in doubt it belongs to the game), how the hand holds it (`palm`, `skin`), what a ball meets (`hit`) and what the world answers (`land`). As long as a squeeze is snow, the game's `input` does not hear of it. Nothing it does may change what counts: `test/balls.js` throws thirty and compares.

**The showman's hands (PC; in first person only while a menu is open).** `_vr/src/16_gloves.js` makes one glove, `16_gloves_paint.js` its leather and light, `16_gloves_on.js` the holds (`HOLD`: stick, lamp, rod, free) and where a hand sits on the grip pose. A glove is shown wherever a stick, a pointer or the lantern is; trigger and grip bend the fingers as far as they are pressed. `VR.gloves` is the handle for tests.

**The Christmas trimmings of Fliegenpilz (first person and god mode, PC).** `fp/zz_trim1_make.js` makes the shapes, `zz_trim2_paint.js` paints them, `zz_trim3_hang.js` hangs them where the game hangs its own (it watches `Decor.rope`, `Decor.bauble`, `dressTree`; the game's dice are not touched). Three draws in place of five: everything solid in one still heap of corners, the glass balls (two triangles each, the ball is found in the shader, by each eye for itself), the flames. `vkTrim.parts` lists every thing with its middle, the Christmas it needs (`aT`) and its triangles close by and from afar; the list of triangles is written anew when he has gone half a step or turned 15 degrees. In the chest the game's own trimmings stay. Whatever hangs on a tree or a post moves with it: `trMove()` repeats the sway of `painted()`.
