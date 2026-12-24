# Progress

Plan: the Claude doc "VR build plan: Krampusnacht and Fliegenpilz". On Dec 24, 2026 Damon said to build straight through without stopping at the gates and to review later, and to make the graphics as good as they can be. **Nobody has seen this in a headset yet.** Everything below was checked in software rendering and in an emulated Quest 3.

## Where it stands (Dec 24, 2026)

- Test address, always the newest push of the branch `vr`: https://vr-nj-site.ddewaide.workers.dev/vr/
- The whole evening works in the emulated headset: the closed chest with its two framed titles, choosing by pointer and trigger, the opening, both games, pausing, the numbers, closing the chest, the other game.
- **Fliegenpilz** is complete: woods, trip, winter, take-off, flight, and an ending over a sea of cloud in front of a great moon.
- **Krampusnacht** is complete: the village and eight houses as real shapes with their Cycles pictures on them.
- **The parlour, table and chest** are modelled and baked.

## Decisions made without Damon, for his review

| Decision | Why | How to undo |
| --- | --- | --- |
| The player is scaled, not the world, by moving each eye's position | A scale on the camera's parent breaks lights and sizes in Three.js 160 (measured) | no reason to |
| Fliegenpilz's forest is shown at 18 units to the metre, the flight at 46 | The woodsman stands about 10 cm tall | `view()` in `20_fp.js` |
| The lid is a window into the game's sky, as far away as a real sky, with a skyline the flat games do not have (firs, mountains) | Depth behind the miniature; the flat games hid this with haze | `vkLand` in `20_fp.js`, `sky()` in `30_kn.js` |
| Trees, houses and fences fold into the ground at the edges and grow up as they come in | Otherwise things stand cut in half at the front edge | `VR_GROW` in `10_patch.js` |
| Moon shadows, paths, bushes, stones, haycocks and logs in Fliegenpilz's village | From above, the flat game's snow looked empty. All of it is low, so no chimney is hidden | `vkVillage`, `vkGarden` in `20_fp.js` |
| Colors in the flight are a little less loud than on the flat page | Large areas of pure color are tiring close to the eyes | `vrGrade` in `20_fp.js` |
| The white flash between take-off and flight is a fade to night blue | A white flash is unpleasant in a dark room on the head | `vrGrade` in `20_fp.js` |
| The kaleidoscope covers the parlour's walls, not the view | A picture that turns with the whole view makes people sick | `KAL` in `40_room.js` |
| Both title pictures lean on the closed chest instead of being on its doors | The doors face away from a seated player's eyes | `VR.furnish` in `45_flow.js` |
| Ten candles on the chest's rim. In Krampusnacht they are his strength | The counter becomes part of the room | `VR.dress` in `45_flow.js` |
| Trigger: does the thing at hand, or, with the pointer on the miniature and no stick, sends him there | One button for both ways of playing | `VR.input` in `14_input.js` |
| The table is set from the height of the eyes when the session starts | Works seated and standing | hold both grips: the sticks move table and size |
| Sound comes from the chest, music from all around | The world is in the box | `VR.hear` in `48_warm.js` |
| If frames are missed for four seconds, quality steps down by itself (sharper middle only, slower shadows, fewer flakes) | Smooth is worth more than sharp | `50_stats.js` |

## Measured (software rendering; whole frame means both eyes, shadows and room)

| What | Draw calls | Triangles |
| --- | --- | --- |
| Budget for Quest 3 | 250 | 700,000 |
| Fliegenpilz, camp | 196 | 594,000 |
| Fliegenpilz, winter at the height of the trip | about 215 | about 580,000 |
| Fliegenpilz, flight | about 215 | about 480,000 |
| Krampusnacht, start of the night | 130 | 463,000 |
| Krampusnacht, eleven villagers beside the great tree | 149 | 614,000 |

- Fliegenpilz's test player finishes the woods through the VR page (56 logs, 8 reindeer, 12 mushrooms, take-off after 235 seconds of play), the reckless one catches no reindeer, the pilot lights 40 of 40 chimneys and reaches the end.
- Krampusnacht's test player takes 17 of 17 children. The wreck test leaves nothing standing and every child where it was.
- Shaders: compiled before play. One or two small ones are still compiled later.
- Five switches between the games: no growth in shaders or pictures.
- The flat games' folders are byte for byte as on `main`.

## Open

- Everything only a headset can tell: frame rate, comfort, reach of the sticks, size of the lettering, brightness, sound balance.
- Memory of the graphics chip: about 420 MB of pictures for Krampusnacht by calculation. If the browser closes the page on the headset, keep only the nearest rooms.
- Quest 2 is over its own budget of 400,000 triangles; the lowest tier helps with sharpness and shadows only.

## How to look at it

- Left stick pressed: the numbers. Trigger on that plate: record one minute; the result also stands on the front page.
- `python3 _vr/test/look.py`, `emu.py`, `bots.py fp|rash|fly|kn|wreck`: see the top of each file.
