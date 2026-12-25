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

**The finery of the village (PC, god mode and first person).** `kn/trim*.js`. `trim1_at.js` holds the places of every bauble, bow, candle, bulb, garland and wreath, written by `_vr/krampus/gen/finery.js` from the set's own generators. `trim2_find.js` finds the flat game's pieces in the set by those places and moves them to the end of each tile's list, so that `VkTrim.swap(true)` leaves them out at no cost; the tiles that only held cards of needles are not drawn at all then. `trim4_shapes.js`: all round things are one shader (`trim3_glass.js`) and two draws; a thing near the eyes is put together from several pieces of its skin, and balls are met by the ray itself, so they are round with few corners. What a bauble shows is a painted ring of the village's houses (`VkTrim.glass.pan`), the ground with the lamps' light as the volume knows it, the three lights nearest to it, the fire, the giant's lantern and the one who looks. `trim5_green.js`: sprigs, wreaths, bows, ribbons. `trim7_star.js`: the star over a lit house, wherever `vkStars` has one. Everything follows `uLut` and `uTop`, so it shakes, falls and is gone with its thing. `?trim=0` leaves the old pieces in.

**The long walk home (the end of a won night in Krampusnacht, PC).** A scene of its own, one unit is one metre, the ledge where he rests is the origin. `kn/zz_home1_land.js`: the mountain, one sheet of rings round the ledge, and the hour itself, `lightAt(t)`, `t` = seconds since the picture opened. `zz_home2_life.js`: the village far below (the real one, as `yard_far.js` gathered it), firs, shrine, icicles, the sack and the children in it. `zz_home2_woods.js`: woods, mist, his staff. `zz_home3_play.js`: what happens. `enter()` swaps the game's `scene` and carries the figures over; `leave()` puts everything back, and `reset()` calls it before anything else. The win is counted, and the plate written, as before. To look at it: `VR.cur.test.eval("G.kids = KIDS_TOTAL; finish('win')")`, wait half a second, step, then `VR.cur.test.eval('VkHome.t = 60')` jumps to any second. `VR.aside` (`53_aside.js`) makes an end plate wait, hang beside the picture, and go away again with "Stay a while".
