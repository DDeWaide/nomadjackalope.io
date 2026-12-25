# On the headset alone, and into the Meta Horizon Store

What is done and what is missing. Nothing here is public yet; every step that needs an account, a key or a public page waits for Damon.

## Can it be played without a PC?

Yes, by opening the page in the headset's own browser. What each view asks of a Quest 3 (tier `mid`, both eyes and shadows, draws / triangles; plan: 260 / 750,000):

| | Before | Now |
| --- | --- | --- |
| Fliegenpilz, camp, god mode | 235 / 1,310,000 | 195 / 515,000 |
| Fliegenpilz, camp, first person | 263 / 1,233,000 | 219 / 485,000 |
| Fliegenpilz, height of the trip, first person | 264 / 1,300,000 | 249 / 634,000 |
| Fliegenpilz, flight, first person | 215 / 688,000 | the same |
| Krampusnacht, village, god mode | 290 / 1,167,000 | 119 / 565,000 |
| Krampusnacht, village, first person | 291 / 1,230,000 | 123 / 583,000 |
| Krampusnacht, a house, first person | 55 / 214,000 | 55 / 170,000 |

These are counts from a test machine. **No headset chip has drawn any of it.** How many pictures a second it makes, and how warm the headset gets, only a headset can say: left stick pressed shows the numbers, the trigger on that plate records a minute.

How it is done: `src/46_light.js`, `src/fp/light.js`, `src/kn/zz_light.js`. Full shapes near the eyes, light ones farther off, nothing behind the player. Tier `high` (a PC) never uses them.

## The way into the store

A web game goes in as a packaged web app that starts straight into VR. The tool is Meta's own copy of Bubblewrap (`@meta-quest/bubblewrap-cli`). The package only opens the web page, so a new build of the page reaches players without a new package.

| Needed | State |
| --- | --- |
| 72 Hz, at least 60 pictures a second, on the headset itself | counts are inside the plan, not measured on a headset |
| Head-tracked picture or a loading sign within 4 seconds | open: the page opens flat and loads there. A package starts in VR, so the parlour with its "packing" sign has to come first and *Enter VR* has to happen by itself |
| Pauses when the headset comes off or the system menu opens | done: `visibilitychange` of the session pauses the game |
| Hands and controllers hidden and ignored while the menu is open | open: check on a headset |
| Reset of the forward direction | done: the headset's own reset, and *Set me straight* in the pause menu |
| No dead ends, no lost progress | Fliegenpilz saves by itself. **Open:** Krampusnacht forgets a night that is broken off |
| Web app manifest at the final address: name, icons 192 and 512, start address, scope | open |
| `/.well-known/assetlinks.json` with the fingerprint of the signing key | open; without it an immersive package does not start |
| Signed package, own package name, version number that goes up | open; the key has to be kept safe, every later version needs the same one |
| Final address | open: the live site, or a domain of its own. The test address is not meant for players |
| Privacy page that says what is stored | open. The VR page keeps settings, the best result and speed records in the browser and sends nothing: no visitor counts, no score board |
| Age rating (IARC), a questionnaire in the dashboard, free | open. Blood and gore, and mushrooms that change what one sees, have to be answered truthfully |
| Meta's content rules | **the open question.** They exclude "excessively violent content", naming the glorification of gore and dismemberment, and anything about the abuse of children. Krampusnacht has flying limbs, and children go into a sack, although nobody hurts them. Expect to need a tame version (no severed parts, less blood) or to send in Fliegenpilz alone first |
| Store pictures: logo on a transparent ground, cover art without extra text, screenshots, trailer up to 2 minutes. Little blood in them | open |
| Developer account and organization, app page, release channel for testers | open, Damon's own |
| Credits for the instruments (VSCO 2 CE and FluidR3) and both warnings inside the app | done, on the front page; the VR rooms need them too, because a package never shows the front page |

Order that saves work: numbers from a real headset, then Fliegenpilz alone as a test package in a private channel, then the store.

## Memory

The pictures are packed on the graphics chip as they arrive (ASTC on a headset), a quarter of the memory. See `PROGRESS.md`, "Measured".
