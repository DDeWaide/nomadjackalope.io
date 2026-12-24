# Progress

Plan: the Claude doc "VR build plan: Krampusnacht and Fliegenpilz". On Dec 24, 2026 Damon said to build straight through without stopping at the gates and to review later. Nothing here has been seen in a headset yet.

## Where it stands (Dec 24, 2026)

- Test builds: pull request #4 adds the preview setup. The Worker `nj-site` serves every branch but `main`. Test address: https://vr-nj-site.ddewaide.workers.dev/vr/
- Engine, chest, doors, counters, menus, wands and pointer work in the emulated Quest 3. Choosing a game, walking, sending him by pointer and pausing were played through there.
- Fliegenpilz: the forest plays. Take-off, flight and moon are framed but not looked at yet.
- Krampusnacht: plays in plain relief. A better world from the real models is being made.
- Room: a plain stand-in chest. The real room is being modelled and baked.

## Decisions made without Damon, for his review

| Decision | Why | How to undo |
| --- | --- | --- |
| The player is scaled, not the world, by moving each eye's position | A scale on the camera's parent breaks lights and sizes in Three.js 160 (measured) | no reason to |
| Fliegenpilz's forest is shown at 18 units to the metre, the flight at 46 | The woodsman stands about 10 cm tall | `view()` in `20_fp.js` |
| The lid is a window into the game's sky, drawn as far away as a real sky | Depth behind the miniature | `vkMakeSky` in `20_fp.js` |
| Both title pictures lean on the closed chest instead of being on its doors | The doors face away from a seated player's eyes | `VR.furnish` in `45_flow.js` |
| Trigger: does the thing at hand, or, with the pointer on the miniature and no stick, sends him there | One button for both ways of playing | `VR.input` in `14_input.js` |
| The table is set from the height of the eyes when the session starts | Works seated and standing | hold both grips: sticks move the table |

## Measured

| When | What | Numbers |
| --- | --- | --- |
| Dec 24, emulator | Fliegenpilz camp, both eyes and shadows, middle tier, plain chest | 487 draw calls, 451,000 triangles. Too many calls: to be merged |
| Dec 24, emulator | Krampusnacht at midnight, one eye | 259 draw calls, 210,000 triangles |
