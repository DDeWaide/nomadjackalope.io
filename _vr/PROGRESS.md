# Progress

Plan: the Claude doc "VR build plan: Krampusnacht and Fliegenpilz". On Dec 24, 2026 Damon said to build straight through without stopping at the gates and to review later, and to make the graphics as good as they can be. Everything below was checked in software rendering, in an emulated Quest 3 and on a desktop graphics card (RTX 3090). Damon has played it once in a headset, that evening, through Chrome on his PC and Meta Horizon Link. The headset's own browser has not been tried.

## Where it stands (Dec 24, 2026)

- Test address, always the newest push of the branch `vr`: https://vr-nj-site.ddewaide.workers.dev/vr/
- The whole evening works in the emulated headset: the closed chest with its two framed titles, choosing by pointer and trigger, the opening, both games, pausing, the numbers, closing the chest, the other game.
- **Three views of each game**, asked for at its start and in the pause menu, remembered for each game: in the chest, god mode, first person. See `VIEWS.md`.
- **Fliegenpilz** is complete: woods, trip, winter, take-off, flight, and an ending over a sea of cloud in front of a great moon.
- **Krampusnacht** is complete: the village and eight houses as real shapes with their Cycles pictures on them.
- **The parlour, table and chest** are modelled and baked, all the way round: stove, window, tree with lit candles, dresser, coat, skis, Advent wreath, a Krampus mask.

## After the first evening in a headset (Dec 24, 2026)

| What he said | Cause | What was done |
| --- | --- | --- |
| "This page isn't responding" in the headset | Chrome and Edge on a PC offer the WebXR projection layer and never deliver it (Chromium 470685252, 579302690). Three.js takes it wherever it is offered | A PC gets the classic layer, a headset's own browser the newer one. `VR.enter` in `12_host.js`, test `_vr/test/way.py` |
| He starts far too close to the chest | 0.92 m from its middle | 1.5 m |
| The reindeer shatter as they fly from side to side at the end | They are drawn in parts, and the rule that folds trees away at the chest's walls took each part on its own | see `_vr/src/fp/fly.js` |
| The flight's visuals and controls could be much better | One stick, and a sleigh 8 cm long | the ride from the bench, and a closer flight in the chest |
| He wants to be in it, and to choose: first person or god mode | | Three views: `_vr/VIEWS.md` |

- His PC had stepped down to the lowest quality although its card was nearly idle. The quality now steps down only when the graphics chip itself is late or cannot be asked. Each session leaves a short record in the browser (`localStorage` `vr:last`): frames a second, frames missed, chip and processor time.
- Packing no longer makes the page stand still: on his PC 1.2 seconds in all instead of 17, never more than 0.3 seconds at once instead of 1.6. Shaders are compiled beside the page (`VR.brew`), the setup steps of both games take breaths (`paused` in `build.py`), and Enter VR opens when both are packed.
- An error in one frame no longer stops the loop; it is written on the front page.

## The second round of that evening

He played the first round in the headset, first person above all, and called it great. What he said, and what was done:

| What he said | Cause | What was done |
| --- | --- | --- |
| The flying was choppy and stuttered | The course was kept as 1500 points and took its direction from the nearest one, so the sleigh turned by about a degree every fourth frame, and whoever sat in it got every jump in his eyes. (It said here that his card had time to spare. In the headset it had not: see the third round) | `fp/00_course.js` works out the same curve without corners. The jumps of speed fell from 5.4 to 0.18 metres a second. Hills of air are gentler on the bench, the edges of the way are soft, every step is a whole number of the headset's beats (`VR.even`), and a PC draws shadows for every picture (they had dropped to every third) |
| The flight's graphics could be much better | | Village, forest, mill, river and mountains below (`fp/land2.js`), sleigh, harness, reindeer with fur, gloves and presents (`fp/sled2.js`, `sled2_deer.js`), aurora with depth, clouds, moon, hoops, sparks (`fp/sky2.js`) |
| Krampus's chain needs a longer reach | The flat game's reach is an arm's length for someone seen from above | It flies 7.5 metres, in first person only (`kn/chain.js`). The game's rule of taking a child is the same |
| The attacks looked weird | The game moved one arm while he held another, and hits had no place | Every blow starts and ends in his own hands, hits land at the weapon, villagers fall away from the blow (`kn/blows.js`) |
| More detail and darker in the village | The painted pictures carried even light | Night outside a lamp's reach, the lamps' own light laid over it again by place, cobbles, stalls, prints, icicles (`kn/night.js`, strength `VkN.dark`) |
| Make it all better, both games | | Villagers and children up close (`kn/folk.js`), the insides of the houses (`kn/rooms2.js`), the forest's floor, trees, fire and camp (`fp/woods2.js`, `woods2_trees.js`) |
| How does it get into the Meta store? | | A light version of god mode and first person for the headset's own chip (`46_light.js`), and `STORE.md` |

- All of the new richness is for tier `high`, a PC. Tier `mid`, the headset alone, draws the light version.
- Each session now leaves one line for every game, place and view in the browser (`localStorage` `vr:diary`): pictures a second, missed, the card's and the processor's time. The next session's sharpness follows from it on a PC (0.75 to 1.2).
- `build.py` refuses helpers in the part files that would replace a function of the game: a `function step()` inside a block did, and the forest stood still until it was found. Shaders that do not compile land in `VR.faults`.

## The third round: 72 pictures a second in the headset

Damon recorded a minute of Fliegenpilz in the headset, over Link: 39 pictures a second instead of 72, for as long as he played. The measurements before that were
made without a headset and one picture after another, and that is not how a headset takes them.

- Chrome begins a picture only when the last one has been handed over, and the runtime then keeps or misses the beat as a whole. One miss, and Link gives every second
  beat only, for a while. What decides is the page's own time and the card's time **together**: up to about 8.6 of the 13.9 ms every picture arrived, from about 11 ms on none did.
- The recorder (`vr:diary`) now keeps, for every game, place and view: how many beats each picture took, when it was really finished, and how sharp it was.

| In the headset, god mode | Pictures a second before | After the first repair | Page, card |
| --- | --- | --- | --- |
| Fliegenpilz, forest | 37 | 39 | 3.7, 7.8 ms |
| Fliegenpilz, flight | not played | 72, none missed | 3.4, 5.2 ms |
| Fliegenpilz, moon and end | not played | 72, none missed | 3.0, 4.0 ms |
| Krampusnacht, village | not measured | 50 | 2.8, 4.1 ms |
| Krampusnacht, houses | not measured | 57 | 1.8, 3.0 ms |

What was done, all of it only on a PC, none of it to be seen:

| What | Where | What it gives |
| --- | --- | --- |
| The card starts on the first things while the page still sends the rest (`gl.flush` every 36 draws) | `12_host.js` | a picture is finished 2 ms sooner |
| No shader is looked up twice in one picture (33 times before) | `48_warm.js`, `VR.sortKinds` | 0.5 ms of the page's time |
| Both eyes in one walk through the scene: everything is sent once, as two copies | `12_pair.js` | a third of the page's time |
| The sky is painted last, the forest floor after what stands on it; the floor's snow is only worked out while there is snow; no shadow is looked up on sides turned from the light | `13_view.js`, `fp/zz_fast.js`, `12_host.js` | a fifth of the card's time in the forest |
| The eyes are drawn into a picture of their own, which gets smaller when the card is busy, and larger again | `47_size.js` | no missed pictures |

One picture from the start until the card is done, both eyes at the headset's 4128 by 2272, one every 13.9 ms, on the RTX 3090 without a headset (`test/cost.js`). In the headset the card needs about 1.4 times as long, because it serves Link as well:

| | At the start of the evening | Now |
| --- | --- | --- |
| Forest, first person | 9.1 ms | 6.0 ms |
| Forest, god mode | 9.7 ms | 6.1 ms |
| Village, first person | 8.5 ms | 6.1 ms |
| Village, god mode | 6.6 ms | 5.8 ms |
| A house | 7.6 ms | 4.8 ms |

What costs and what does not: painted points cost most (the forest floor 1.0 of 5.7 ms, the sky 0.3), then the page's own work (about 18 thousandths of a millisecond for every draw, on both sides of the browser). Corners cost little: half a million triangles fewer brought 0.1 to 0.4 ms.

Checked: thirteen scenes drawn both ways and compared point by point (`test/pair.js`): the same picture but for highlights on glossy things. The test players finish in all views. An emulated PC with a headset.

## The night after (Dec 24 to 25, 2026)

"Keep refining and making this amazing, I have to sleep a while." Everything here is on the test address only. **He played both games to a won end in god mode with it on the morning of Dec 25** (numbers further down); first person and the mountain with his own eyes he has not seen yet.

| New | Where |
| --- | --- |
| **God mode, a lantern.** By night the hand that does not point carries a storm lantern. It swings by its own weight, and what its flame comes near gets warm and bright. On or off in the pause menu. Costs nothing that can be measured | `14_lamp.js`, last lines of `10_patch.js` |
| **God mode, a hazel stick, and a world that answers.** Its tip and the lantern's foot draw grooves in snow and leaves; trees and roofs let go of their snow, things knock and tinkle, villagers shrink back, hidden children laugh, reindeer and Krampus complain, and the hand feels it. Nothing breaks, nothing counts | `15_touch.js`, `kn/zz_touch.js`, `fp/zz_touch.js` |
| **Shadows** are compared by the graphics chip itself: four looks instead of sixteen, none on sides turned from the light, soft at the edge of the sun's picture | `10_shade.js` |
| **Houses**: the shadows that the furniture throws in the fire's light come from a small floor plan drawn once in every picture. 7.4 ms became 5.8, the picture is the same | `kn/rooms2.js`, `R2S` |
| What stands too close to the giant's eyes fades with a grain that changes in every picture, so it looks like a veil and not like dots | `10_patch.js`, `vrGrain` |
| The recorder notes what was new when a picture hung for a tenth of a second (shaders, pictures, things, memory). Two such hangs of 0.3 s in his second session are not explained yet | `50_stats.js`, `stops` |
| The test players run on a real card in the page itself: all of them in half a minute instead of an hour | `test/bots_page.js`, `TRY()` in `test/cost.js` |
| **Krampusnacht, a won night ends on the mountain: the long walk home.** The hour before sunrise, high above the village. In first person he stands on a ledge, the open sack beside him, and the children look out of it, five at a time, at the best view of their lives; touched, they giggle and duck. In god mode and in the chest a small Krampus drags the sack up the bends, a lantern on his staff, rests twice, and sits down beside it when the sun is there. The alpenglow comes down from the peaks, the stars go out one by one, a robin wakes, jackdaws leave the church tower. Dawn and being driven off end as before. One walk for both eyes: 41 draws and 0.91 million triangles in first person, 43 and 0.77 in god mode, 51 and 0.77 in the chest; the village in play has 160 to 200 and 1.3 to 1.6 | `kn/zz_home*.js`, `53_aside.js`, `VIEWS.md` |
| **The storm out of the chest.** Every change of view goes through weather: snow in Krampusnacht, golden leaves or lavender snow in Fliegenpilz. It rises out of the chest, closes round him as banks of mist, parts again, and the world is another one. Leaving, it is drawn back into the chest. Everything moves round him, never he himself. About 0.6 s to close, 1 s to part; the game nearly stands still meanwhile. The change itself can cost one or two late pictures, at the moment when he sees nothing but mist. *Again* and *Start over* go through it as well. `?storm=0`: the old short darkness | `52_storm.js`, `setPersp` in `13_view.js` |
| **Both eyes get their own picture, and nothing of the other's.** On Windows half the chest, the table and the candles hung over into the other eye, and skies and reflections had no depth. Drawn in one walk or in two, the pictures are the same now | `12_pair.js` (`VR.firstCorner`), `vrCam_` in `10_patch.js`, `PDIFF()` in `test/calm.js` |
| **Nothing glitters when the head moves.** The mittens did, five times as much as anything else: their stitches were made from the differences between neighbouring points | `fp/first.js`, `fp/sled2.js`, `SPARK()` in `test/calm.js` |
| **The showman's hands**: leather gloves with brass at the cuff, wherever a stick, a pointer or the lantern is. The fingers bend as far as the buttons are pressed | `16_gloves*.js` |
| **Look down, and there is a body**: coat, belly, belt, beard and boots, or hide, hair, bells and hooves. It leans, walks and sits with him | `fp/you*.js`, `kn/you*.js` |
| **Snow in the hand**: reach down, squeeze the grip, throw. Two handfuls make a larger ball. In autumn it is leaves, in god mode the ball grows on the tip of the stick. Nothing breaks, nothing counts | `18_snowball.js`, `kn/zz_ball.js`, `fp/zz_ball.js` |
| **Fire with depth**: a flame is a body of hot air that each eye walks through; charred logs, coals, ash, sparks, smoke. Every candle has a small true flame | `17_fire.js`, `kn/fire.js`, `kn/zz_wick.js`, `fp/zz_fire.js` |
| **Snow that lies**: a face of its own from close up (lumps, grain, crystals, needles), drifts, cushions on roofs, posts and boughs, round loads on the firs close by. Krampusnacht's land goes on beyond the gate, with a road between tall poles | `11_snowface.js`, `17_firs.js`, `fp/zz_ground.js`, `fp/woods3_*.js`, `kn/snow_firs.js`, `kn/zz_land.js` |
| **The finery of the village from an arm's length**: blown glass that shows the houses, bead chains, bulbs with a coloured halo, wax candles, garlands, wreaths, tied bows, paper stars over the lit houses | `kn/trim*.js`, `VIEWS.md` |
| **Children who peep and giggle**, a head out of the sack, a face at the window, villagers who turn round. A wild wood: fox, hares, squirrel, owl, hedgehog, deer, and birds at the camp | `kn/wee_*.js`, `kn/folk*.js`, `fp/wild*.js` |
| **Every sound from its own place** in god mode and first person, with wind, steps, fire and the lantern's ring. Heaps of blows no longer bury the carols (`?press=0` turns that off). All levels were set by numbers, nobody has listened yet | `49_ears.js`, `zz_ears.js` in both games |
| **The flight and the moon**: a sea of cloud lit from behind, a bank of mist between sleigh and moon instead of a hard cut, a wake of light | `fp/fly.js`, `fp/sky2.js`, `fp/sky3_sea.js`, `fp/sled2*.js` |
| **The headset without a PC**: it does not have the walk home, a won night ends with the plain plate there. One box after the other, the page answers while it packs, a third less memory, a night that was broken off can go on. The flight used to break there in every picture; it runs. A true camp fire, nothing hangs before the giant's face | `51_alone.js`, `*/zz_alone.js`, `kn/zz_keep.js`, `STORE.md` |
| **The second night had no sound.** "Run" and "stop" came in the same moment when the chest was closed from the pause. The two are kept apart, and a clock that stands still is wound up again | `54_clock.js` |
| Close to the eyes: the chain keeps clear of his face when it goes round, lumps of snow are round and no longer dice, the shine round a present does not fill the view, a present never lands inside a boulder | `kn/chain.js`, `fp/zz_near.js`, `fp/zz_finds.js` |
| In the chest: the great tree and the little ones have the real boughs under snow that they had in the other two views, and Krampus's red shape shows through when they hide him; the arch over the gate goes down with its two pillars instead of hanging small in the air between them; the far wood has young firs at its feet instead of a straight band; a garland that is not hung yet leaves no snow lying in the air; a second evening in the wood has its far firs back (after a ride to the moon the horizon had stayed below the edge) | `kn/snow_firs.js`, `VK_FOLD` in `krampus/src/30_kn_b.js`, `vkFirs` in `20_fp.js`, `fp/woods3_snow.js` |
| New title pictures. Both warnings also stand on the plate that asks for the view, inside the headset | `vr/cards/`, `VR.askView` in `45_flow.js` |

Tried, measured and taken out again: keeping the shadows of what stands still from one picture to the next (the whole shadow pass is only 0.3 ms); twins of heavy shapes with fewer triangles, made in a worker (3 % at best; commit `HEAD~` of "slim twins taken out again").

**What a picture costs on his card** (both eyes, 4128 x 2272, from the start of the page's work until the card is done; half of the pictures, and 90 of 100). It should stay below about 8.6 ms of the 13.9 that 72 pictures a second leave.

| Place | ms | Draws | Triangles |
| --- | --- | --- | --- |
| Winter camp, god mode | 7.0 / 7.6 | 174 | 2.44 million |
| Winter camp, first person | 6.5 / 7.3 | 166 | 2.65 million |
| Three metres from the great fir | 6.6 / 7.2 | 157 | 2.65 million |
| Flight, god mode | 5.7 / 6.7 | 201 | 2.51 million |
| Flight, on the bench | 6.6 / 7.3 | 191 | 2.95 million |
| Village, god mode | 6.8 / 7.3 | 165 | 1.35 million |
| Village, first person | 7.2 / 7.7 | 162 | 1.87 million |
| The long walk home, god mode | 4.2 / 4.5 | 43 | 0.81 million |
| The long walk home, first person | 4.3 / 4.9 | 40 | 0.93 million |

**Known and left as it is.** Flames show a fine grain from very close, and their hearts are pale at the height of the trip. The great tree's candles are faint from the giant's place. Some glass balls sink into the snow. Krampus hides his hooves behind his knees. The heap a giant's snowball leaves is flat. The fur cuffs in the sleigh still glitter a little. Whether the gloves sit right on his real controllers, how loud everything is, and how all of this feels, only he can say.

**Fliegenpilz, the Christmas trimmings from an arm's length** (first person and god mode, PC; `fp/zz_trim1_make.js`, `zz_trim2_paint.js`, `zz_trim3_hang.js`). The saw-blade cards of the garlands are swags of fir wound round a rope, with a red ribbon, cones, berries, a little snow, and a bow on every post. Candles have wax, a wick and a tin clip, and the small flame of the village's candles; they still light up one after the other and change colour in the trip. The balls are glass that mirrors the woods, the fire and the two candles next to it, for each eye. New on the trees: dried slices of orange with the light in them, straw stars, gilded stars of fourteen points. Everything hangs where the game hangs it and moves with the tree or the wind; what was a candle or a ball still is one, except that three balls in eight are now an orange slice or a straw star. In god mode the stick and the lantern, in first person his hands, set a ball swinging and ringing and a garland swaying (`zz_trim4_touch.js`). It takes three draws instead of five and at most 45,000 triangles. Over 36 places in each view the whole picture has fewer draws and fewer triangles than before (first person 155 to 154 and 2.57 to 2.52 million, god mode 164 to 162 and 2.39 to 2.33 million, autumn in god mode 149 to 144). Seen in software and in the emulated headset, not yet on his card.

## Decisions made without Damon, for his review

| Decision | Why | How to undo |
| --- | --- | --- |
| Each game asks for the view when it starts, with the last answer first. The first time first person stands on top | He asked for the choice | `VR.askView` in `45_flow.js`, `?view=` |
| God mode: the world at a bit more than a quarter of the chest's scale (the woodsman about 36 cm tall), its ground 1.5 m under the eyes. The flight has its own, closer frame | Big enough to look into faces, small enough to see the whole place | `VR.place` in `13_view.js`, `first.god` |
| First person: the eyes are where the hero's are, 1.62 m for the woodsman, 2.35 m for Krampus, however tall the player is | Krampus is a giant and should feel like one | `EYE` in `fp/first.js`, `kn/first.js` |
| The stick walks to where the player looks. The right stick turns by 30 degrees at a time. While he moves, the edge of the view darkens; the pause menu turns that off | Smooth turning and a rushing edge of the view are what makes people sick | `VR.viewInput`, the shell in `13_view.js` |
| A real swing of the arm strikes as well as the trigger does. In the woods a swing whose edge bites counts as the well-timed second press, so chopping by hand is quicker | It is the point of standing there. The rules and times are the flat game's | `fp/first.js`, `kn/first_play.js` |
| On the bench: pulling a rein or the left stick steers, a held trigger holds a present, letting go inside a gold hoop throws it. No barrel roll and a gentler way down in first person | A roll with the eyes in it is the surest way to feel ill | `fp/fly.js` |
| At the end the player leaves the bench and watches from a cloud. The team flies an oval, whole, inside the chest too | From the bench he would not see himself before the moon, and the old path ran through the chest's walls | `fp/fly.js` |
| In god mode whatever stands within 0.9 m of the eyes dissolves (0.4 m in the flight and in the houses), on a PC only. In first person chips, drops and sparks shrink away before they reach the face | The village's gate and the crowns of the trees stood right before the eyes; things that fly at the eyes are hard to bear | `near` in `VR.place`, `softBits` in `13_view.js` |
| The eight houses have a ceiling, a front wall and a door in first person only | The chest is looked into from above | `kn/shells.js` |
| Snow fields, firs and mountains all round the village, more firs round the forest, both only outside the chest | The flat games' worlds end just out of the picture | `kn/land.js`, `fp/first.js` |
| On a PC the picture gets less sharp, down to 60 % in each direction, before a picture is missed | A missed picture makes Link drop to half the pictures at once, and that hurts the eyes. A little less sharp is hardly seen | `?size=0`, `47_size.js` |
| The player is scaled, not the world, by moving each eye's position | A scale on the camera's parent breaks lights and sizes in Three.js 160 (measured) | no reason to |
| Fliegenpilz's forest is shown at 18 units to the metre, the flight at 46 | The woodsman stands about 10 cm tall | `view()` in `20_fp.js` |
| The lid is a window into the game's sky, as far away as a real sky, with a skyline the flat games do not have (firs, mountains) | Depth behind the miniature; the flat games hid this with haze | `vkLand` in `20_fp.js`, `sky()` in `30_kn.js` |
| Trees, houses and fences fold into the ground at the edges and grow up as they come in | Otherwise things stand cut in half at the front edge | `VR_GROW` in `10_patch.js` |
| Moon shadows, paths, bushes, stones, haycocks and logs in Fliegenpilz's village | From above, the flat game's snow looked empty. All of it is low, so no chimney is hidden | `vkVillage`, `vkGarden` in `20_fp.js` |
| Colors in the flight are a little less loud than on the flat page | Large areas of pure color are tiring close to the eyes | `vrGrade` in `20_fp.js` |
| The white flash between take-off and flight is a fade to night blue | A white flash is unpleasant in a dark room on the head | `vrGrade` in `20_fp.js` |
| The kaleidoscope covers the parlour's walls, not the view | A picture that turns with the whole view makes people sick | `KAL` in `40_room.js` |
| Both title pictures lean on the closed chest instead of being on its doors. They are photographs of the miniatures with each game's own lettering | The doors face away from a seated player's eyes, and the flat pages' share pictures were cut off in the frames | `VR.furnish` and `drawCard` in `45_flow.js`, `vr/cards/` |
| Ten candles on the chest's rim. In Krampusnacht they are his strength | The counter becomes part of the room | `VR.dress` in `45_flow.js` |
| Trigger: does the thing at hand, or, with the pointer on the miniature and no stick, sends him there | One button for both ways of playing | `VR.input` in `14_input.js` |
| The table is set from the height of the eyes when the session starts | Works seated and standing | hold both grips: the sticks move table and size |
| Sound comes from the chest, music from all around | The world is in the box | `VR.hear` in `48_warm.js` |
| If frames are missed for a few seconds, quality steps down by itself: a smaller picture where the browser can do that live, sharper in the middle only, slower shadows, fewer flakes. The step is remembered for the next visit | Smooth is worth more than sharp | `50_stats.js` |
| Large painted pictures are packed on the graphics chip as they arrive (ASTC on the headset, BC7 on a PC), a quarter of the memory. A test picture decides whether the chip does it right | Less memory, so the browser is less likely to close the page, and less to fetch for every pixel | `?pack=0`, `11_squeeze.js` |
| Bare hands work too: right pinch is the trigger, left pinch the grip, no stick | It costs nothing | `14_input.js` |
| After a won night in Krampusnacht the plate with the numbers waits 27 seconds and hangs to the left of the view. Any button brings it at once, "Stay a while" sends it away for 45 seconds. The win is counted at the same moment as before | The view is the reward | `PLATE` in `kn/zz_home3_play.js`, `53_aside.js` |

## Measured (software rendering; whole frame means both eyes, shadows and room)

| What | Draw calls | Triangles |
| --- | --- | --- |
| Budget for Quest 3 | 250 | 700,000 |
| Fliegenpilz, camp | 196 | 594,000 |
| Fliegenpilz, winter at the height of the trip | about 215 | about 580,000 |
| Fliegenpilz, flight | about 223 | about 498,000 |
| Krampusnacht, the most in four whole nights | 182 | 655,000 |

- Processor time on a desktop PC: 0.9 ms a frame in the flight, 0.3 ms a step in Krampusnacht.
- Fliegenpilz's test player finishes the woods through the VR page (56 logs, 8 reindeer, 12 mushrooms, take-off after 226 seconds of play), the reckless one catches no reindeer, the pilot lights 40 of 40 chimneys and reaches the end.
- Krampusnacht's test player takes 17 of 17 children. The wreck test leaves nothing standing and every child where it was.
- Pictures: 484 MB as they arrive, 121 MB packed (33 pictures, 1.2 seconds on the desktop card). ASTC blocks from the page's shader were unpacked by another program: they differ from the picture that went in by 42 dB, which the eye does not see. The ASTC path itself has not run on a headset chip.
- Time on the desktop graphics card for the pixels of one eye at 2016 by 2112: 0.29 ms Fliegenpilz's camp, 0.31 ms the height of the trip, 0.29 ms the flight, 0.24 ms Krampusnacht. A Quest 3 is very roughly 14 to 20 times slower than that card, so both eyes would take 7 to 12 ms of the 13.9 ms a frame has, before the headset's own savings at the edges. That is an estimate, not a measurement.
- Both games are packed 8 seconds after opening the page on that PC.
- Shaders: compiled before play. One or two small ones are still compiled later.
- Five switches between the games: no growth in shaders or pictures.
- The flat games' folders are byte for byte as on `main`.

### The three views, on the desktop card, after the second round

Sustained, both eyes at 2704 by 2736 with one shadow pass. At 72 pictures a second there are 13.9 ms.

| First person | Card, both eyes | Triangles, one eye with shadows |
| --- | --- | --- |
| Fliegenpilz, camp | 6.7 ms | 2,684,000 |
| Fliegenpilz, among the birches | 7.2 ms | 2,681,000 |
| Fliegenpilz, flight | 6.9 to 7.3 ms | 2,558,000 |
| Fliegenpilz, before the moon | 6.0 ms | 2,150,000 |

- Krampusnacht: the village 7.6 ms for both eyes, 2,011,000 triangles; with fourteen villagers close by 10.5 ms, 3,089,000 triangles; a house 6.6 to 7.1 ms. The page's own work is 1 to 4 ms a picture.
- Both games are packed 9 to 10 seconds after opening the page. After that one small shader is still compiled, once, over all rooms, both flights and all three views.
- The test players finish in first person too: 17 of 17 children, 40 of 40 chimneys, 56 logs, 8 reindeer, 12 mushrooms. In the wreck test nothing is left standing and every child is where it was, in both views.
- In the emulated headset with `room=0` (the parlour takes seconds a picture in software): the question at the start, walking to where he looks, turning, chopping, steering, the pause menu, back to the chest, no errors.

## The morning (Dec 25, 2026)

His third session, build `49c636d7`, 14 minutes, god mode, both games won:

| In the headset, god mode | The evening before | Now | Missed |
| --- | --- | --- | --- |
| Santa's forest | 39 pictures a second | 71.8 | 0.2 % |
| Launch and flight | 72 | 72 | none |
| Moon and end | 72 | 71.9, 71.3 | |
| Village | 50 | 70.3 | 2.3 %, some of it from my own tests, which ran beside his first minute |
| Houses | 57 | 71.2 | 1.1 % |
| The long walk home | not played | 72 | none |

What that session showed, and what was done:

| Seen in his numbers | What it was | Now |
| --- | --- | --- |
| The picture stayed at 60 to 65 % of its size | Misses while the card seemed free lowered the upper limit of the size, and nothing ever raised it again | The limit starts at 60 %, single long hangs do not count, and it rises again after ten calm seconds (`47_size.js`) |
| 464 ms standing still at his first step in the wood | The shader of the footprints was made at the first footprint | Made while packing, like one for the plates (`48_warm.js`, `20_fp.js`). A walk through both games finds no late shader |
| The trip cost twice what it should | The parlour's kaleidoscope drew the whole scene a second time from above, though in god mode and first person nobody sees the walls | Not in those views: 278 draws became about 170, 5.1 million triangles 2.9 (`VR.offscreen` in `50_stats.js`) |
| | Lumps of broken snow were pink like marshmallows | Lit like the snow they fall on (`kn/zz_crumbs.js`) |

**"Can you make the kids look more eastern european? or from wherever Krampus is from."** Krampus comes from the Alps and is known as far as Hungary, so both: nine costumes between Tyrol and the high Tatra. The nightshirts and nightcaps are gone.

- `kn/wee_wear.js`: clothes, shoes, toys, the colours each child may have, and three new things a figure can be made of (`ROSE` flowers printed or stitched with silk, `LOOM` woven stripes, `CURL` lamb's wool). The cross-stitch has three patterns now, the grown-ups' too. `kn/wee_hats.js`: hair, hats, kerchiefs, the crown of flowers.
- Fair to dark hair, never grey; eyes blue, grey, green or brown; skin warmer than the grown-ups'.
- `kn/wee_plain.js`: the same nine for a headset alone, about 5,000 triangles each with the flat game's faces. On a PC the shadows and the golden shape behind furniture come from there.
- Up to 54,000 triangles for a child right before him (49,000 before). Three of them at arm's length in first person: the card needs 3.9 ms, 0.5 more than for an empty house.
- The blanket hangs down from the hand now, wherever the arm points, and toys no longer look out through the boards of a box.
- Checked: in every hiding place, in the sack, on the mountain; whole evenings in the emulated headset, 139 checks on the PC's tier and 106 on the headset's own, all right. Not seen in a headset.

### The first time on a headset alone (Dec 25, about 7:20)

He opened the page in the Quest 3's own browser and played both games there, without a PC. Until then no headset chip had drawn any of it. What he wrote: "the snow has big black dots on it now, the reindeer leads are missing. the krampus game doesn't have the climb into the mountains ending", and later: "The black dots I saw were all on the blobs of snow…"

| What he saw | What it was | Now |
| --- | --- | --- |
| Black dots on the lumps of snow that fly up | On this tier the lump has fewer corners (`fp/zz_near.js`), and the one at the very top and the one at the bottom had a surface with no direction. The direction of nothing is not a number, and the six facets round it turned black. A PC's lump has no corner there | Repaired in the lump, and `46_sums.js` gives every shader on a headset an answer for sums that have none: a power of something below nought, the direction of nothing, a root below nought |
| Not reported, found on the way | The same kind of fault: the ring of light over each chimney (`exp(-pow(x, 2.))` with x below nought; a PC's compiler makes x times x of it) was a black disc four metres wide, and half the sky over the village was black | The same, and the squares are written as squares |
| No lead, no harness | All ropes are one shape that stands in the middle of the clearing. What stands far off or behind him is not drawn, so it was gone a few steps from the fire (`light.js`) | Never left out (`fp/zz_rope.js`), and painted as hemp and as stitched leather, on a PC too |
| Not reported, found on the way | The sleigh stayed hidden for the whole flight if it was out of sight when the wood was left | Everything hidden comes back when the scene changes |
| No mountain at the end | It was made for a PC only | The same mountain, hour, way, village and script with fewer corners and a simpler painter (`kn/zz_home1_lite.js`): 26 draws and 247,000 triangles for one eye. Five of the children look out of the sack, with the flat game's faces |

- `test/nan.js` is new: it paints every point magenta whose sum has no answer, and names the shader. Both games in every view, the doors, the storm and the ending on tier `mid`: none left (about 250 pictures). **Run it after every new shader.** A software chip and a PC's card both hide such faults.
- Checked: whole visits as a Quest (133 checks in the village with the ending, 101 in the wood) and as a PC (139 in the village), all right. The village packs in 15 seconds with a processor slowed down five times, and the longest time without an answer is a quarter of a second.
- Not known then: how many pictures a second the headset makes. The next day he read it off (below).

### The first numbers from a headset alone (Dec 26, about 7:30)

"High 40's in first person and god mode in the forest… mid 60's in the sleigh", processor 5.7 ms a frame, graphics chip "not told" (the Quest's browser has no clock for it). And: "I see the woodsman's hands and he's holding the ax but then I can also see the batons or whatever else he's holding you should remove those in first person in God mode I see them but they're humongous so shortened the batons in God mode too." He also saw Meta's hands and ours at once while the headset's own menu was open.

**Why the forest was slow.** A picture has 13.9 ms at 72 a second. The page needed 5.7, so it was the chip, and what it did too much of was painting: far firs were painted 14 times over, and every stone, sleeve and leaf went through the whole of the mushroom trip, the snow, the lamps of the winter night and the chest's walls while none of it showed. `test/bill.py` counts it (points painted times steps):

| Steps for each point of the picture | Before | Now |
| --- | --- | --- |
| Forest, first person | 5,030 | 1,550 |
| Forest, god mode | 3,720 | 1,350 |
| Winter forest at the height of the trip, first person | 5,210 | 2,490 |
| Sleigh, first person | 2,210 | 1,680 |
| Sleigh, god mode | 1,810 | 1,470 |

He measured the left column; what the right one gives in pictures a second is not known yet.

- `46_thin.js`, `fp/zz_spare.js`: the lean painting, for tiers mid and low only. Parts that have nothing to say are skipped, the ground needs 10 lookups instead of 31, far trees go without bumps, and the three rows of painted firs on the sky are baked into a strip. `?spare=0` gives the old painting. `test/spare.py` puts both side by side.
- `12_front.js`: needles and leaves go through once without colour and then once with colour and without writing depth. A chip of this kind cannot reject hidden points early for a shader that throws points away and writes depth, so before this every needle behind another was painted in full.
- The picture starts 8 in 100 larger than the browser's own size (20 before) and grows after a calm evening. What the headset had remembered about its pace is forgotten once (`vr:pace`, v 6).
- A PC paints what it painted: six moments of the Santa game are the same to the last pixel, three of Krampusnacht the same but for the flicker of the fire and the dots where near things fade out.

**Hands.** In first person nothing but his own hands and the axe: no wand, no stick, no thread of light from a baton, and the firewood no longer lies across his left arm (the plate counts it, and the logs fly past him on the side they come from). On a headset alone the giant holds a thin twig of 21 cm (the hazel stick was 76 cm long), also at the doors, over the chest and in menus, where a thick wand hung in the air. On a PC, with gloves round it, the stick is 31 cm. While the headset's own menu is open our hands are gone and do nothing.

**One photograph is enough now.** On a headset alone the panel lists the last four scenes of the visit with their pictures a second, and after the visit the front page shows up to eight, if the panel was open once.

- Checked: four whole visits (481 checks, headset and PC), the five test players, `stands.py`, and `nan.js` in every season and view of both games: no fault, no point without an answer. Not seen in a headset.
- **Krampus's village, the same day:** 4,200 steps in first person became 3,260, and 3,770 in god mode 2,820. The needles of the great tree and the garlands go through twice (`kn/zz_light.js`, `VR.frontFirst`), and what stands behind them is not painted any more. On top of that, and not in these figures, because the count takes both sides of such a branch: no look for tracks where nobody trod and for blood where nobody bled, no torch beyond its reach, no glint finer than its point, no stars, moon and clouds behind a mountain (`VK_LEAN` in `30_kn.js`, rule `torches` in `46_thin.js`). How the village runs on the headset he has not said yet.
- Corrected before anybody complained: from above the lean ground read its height out of the colours of leaves and moss with averages far too low, and half-fallen snow covered nearly everything. The numbers are fitted to the true heights now (`fp/zz_spare.js`), and the bare patches lie where they lay.

## Fliegenpilz alone (Dec 30, 2026)

A second build, `/fliegenpilz/vr/`, for the store (`solo/README.md`). `/vr/` came out byte for byte as before. Checked on a test machine: a whole visit on an emulated Quest 3 (96 checks) and with a PC (103), the things that stand (`stands.py`), three test players, and `test/solo.py`. Not checked: a real headset, so there is no number for its speed yet. The look of the game was not cut.

## Christmas colours, a lighter trip, My sessions (Dec 31, 2026)

Damon played `/fliegenpilz/vr/` on the headset alone in the morning: it "dipped into the 50s multiple times", in the forest, when the colours came up and while he chopped. No picture of the numbers. And the colours of the trip were "all like pastel based with like light pinks and blues. They should be Christmas based", with "starburst Christmas light glow", here and on the website. He said that changes go to both places.

**Colours**, in the flat game's own sources, so that all three pages have them (the first change to `_fliegenpilz/` since the port, on his word):

- `pal()` runs red, gold, green, gold instead of round the rainbow; `hue()` dips a thing into gold light and then into red or green. Half red on white is pink, so what takes colour takes much of it and the rest stays white. The same in `glowPal`, `pal3`, the kaleidoscope on the parlour's walls, the fire, the northern lights and what they throw on the snow.
- The trip gets darker and its light turns from moonlight to candlelight (`CANDLE` in `mood()`): on blue snow red was magenta. The sky goes dark as well.
- `burst()`: the stars among the flakes and one candle in eleven on the trees throw a starburst with eight rays. All candles at once burned the trees white.
- The haze of the flight is blue, gold and green, never red: over blue that was pink, and so were the reindeer.

**Paint.** `bill.py` agrees with what he felt: the trip cost half as much again as a calm morning. Now (steps for each point, headset alone):

| | Before | Now |
| --- | --- | --- |
| Calm forest, first person | 1,497 | 1,475 |
| Colours at three quarters | 2,265 | 1,809 |
| The same, at a trunk with the axe in it | 2,243 | 1,684 |
| Full winter, full colours | 2,404 | 2,001 |

The wave of the colours is reckoned at the corners of a shape (`46_thin.js`), gold, red and green are laid on once instead of twice, the frost's pattern has four folds instead of six (loops are not in the figures) and ends at 21 m, and the fur at his wrists, nine skins over a third of the picture, goes through `12_front.js`.

**What makes the picture smaller when it is late** did not see 59 of 72: it counted whole missed beats only, as the Badlands' did until Dec 30. It counts all of them now, and answers in two to four seconds. A headset alone starts at Meta's own size (it began 8 in 100 larger and could grow to 20).

**My sessions** (`81_visits.js`): after a visit on a test address the numbers open by themselves, for one photograph: every scene with its lowest two seconds, the forest in three parts by how far the colours are up, and the slowest moments with what he was doing.

Checked: whole visits on an emulated Quest 3 (96, and 133 in Krampusnacht) and with a PC (108), `solo.py`, `stands.py`, `spare.py` (every rule finds its place), `nan.js`, the test player. **Not checked: a real headset.**

## Both eyes at once on a headset alone (Jan 2, 2027)

Damon's numbers of the build of December 31 (2e90a577), all in god mode: forest 63, 63 and, with the colours fully up, 59.6 a second with two seconds at 49; sleigh 64. The picture was already at the smallest step for the whole visit, 75 % of Meta's size. So points were no longer the brake. The rate went with the page's own time: 5 ms gave 72, 6.1 gave 69.5, 7.6 gave 64, 9.2 gave 60. In every picture two hundred draws, each thing once for each eye, and 145 changes of shader.

- **`12_views.js`: multiview.** One draw goes into both layers of a picture with two layers, which the headset takes as it is. The shaders of the PC's way (`12_pair.js`) are used, `VR_COPY` is the eye. Draws, as counted in an emulated Quest 3: forest in god mode 186 to 93, full colours 215 to 117, sleigh 192 to 98, Krampus's village 133 to 67. The soft edges are made in the chip's tiles and the depth is never written to memory.
- **If it cannot:** a small picture decides at the start. If the chip complains in the headset, the page remembers it (`vr:single`), begins again and goes the old way. `?mv=0` turns it off.
- **The chip's clock** (`chipOn`) is off with it, two layers do not allow it.
- **Left over from the pastels:** the sleigh's two bands of glitter are gold and green, its hoops green and red until they turn gold, the sparks of its wake in the trip's colours.
- **My sessions** tells the size of the picture after the headset came off as well, and which way the eyes were drawn. What was kept of how small the picture had to be is forgotten once.

Checked: `views.py` (new: every scene both ways, one above the other; the eyes differ by less than one step of 255 where nothing moves, no complaint from the chip, off and on again), both games. A whole visit with the slow real chip: no error of the chip; 6 of 82 steps ran out of time there, 16 of 72 with the old way. `visit_fp.js` and `solo.py` as before. **Not checked: a real headset, and above all the soft edges, which the test chip cannot make this way.**

## Open

- **How smoothly the games run on a headset alone.** Measured by him on Dec 26 before the lean painting: high 40s in the forest, mid 60s in the sleigh, of 72. The store wants at least 60 all the time. What the new build reaches, and how the village runs, only he can read off.
- What only he can say: how the chain, the blows and the storm between the views feel, how dark the village is, comfort, how loud everything is. First person with everything that came in the night has not been played in a headset.
- Whether the headset's browser changes the picture's size live (`requestViewportScale`). The emulator does not. If it does not either, the next visit starts smaller.
- Quest 2 is over its own budget of 400,000 triangles; the lowest tier helps with sharpness and shadows only.
- Passthrough (On my own table) was only checked as a picture: the chest is solid, the parlour is left out.

## How to look at it

- Left stick pressed: the numbers, with the graphics chip's own time where the browser tells it. Trigger on that plate: record one minute; the result also stands on the front page. That line is what a next round of tuning needs.
- `python3 _vr/test/look.py`, `emu.py`, `bots.py fp|rash|fly|kn|wreck`: see the top of each file. `cost.js` is for a real PC: paste it into the page. `_vr/test/xr/` holds whole visits for the emulated headset: menu, first person, walking, turning, both hands, pause, back to the chest, and `throw.js`, which lets presents go over chimneys with the real trigger.
