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

The fullest moments the test players met on this tier after the night's work, in god mode or first person: the forest 239 draws / 615,000 triangles, the village 115 / 610,000, a house 141 / 585,000, the flight 229 / 818,000. Only the flight lies above the plan.

These are counts from a test machine. On Dec 25, 2026 a Quest 3 ran both games in its own browser for the first time, and Damon could play them; three faults that only show there are repaired (`PROGRESS.md`, "The first time on a headset alone"). On Dec 26 he read off the first numbers: high 40s in the forest in both views, mid 60s in the sleigh, 5.7 ms of the page's own time a picture. **The store wants at least 60 pictures a second for as long as one plays.** The graphics chip was the brake; the forest now asks it for about a third of the painting (`PROGRESS.md`, "The first numbers from a headset alone"). What that gives has to be read off again: left stick pressed shows the numbers and the last four scenes of the visit.

How it is done: `src/46_light.js`, `src/fp/light.js`, `src/kn/zz_light.js`. Full shapes near the eyes, light ones farther off, nothing behind the player. Tier `high` (a PC) never uses them.

## The way into the store

A web game goes in as a packaged web app that starts straight into VR. The tool is Meta's own copy of Bubblewrap (`@meta-quest/bubblewrap-cli`). The package only opens the web page, so a new build of the page reaches players without a new package.

| Needed | State |
| --- | --- |
| 72 Hz, at least 60 pictures a second, on the headset itself | counts are inside the plan, not measured on a headset |
| Head-tracked picture or a loading sign within 4 seconds | prepared, never seen on a headset. A package starts in VR: the browser says `sessiongranted`, and the page goes in by itself as soon as the parlour stands; what is still being packed says so on its lid (`src/80_page.js`). In an emulated Quest he stood in the parlour after 1.7 s, on a fast machine |
| Pauses when the headset comes off or the system menu opens | done: `visibilitychange` of the session pauses the game |
| Hands and controllers hidden and ignored while the menu is open | open: check on a headset |
| Reset of the forward direction | done: the headset's own reset, and *Set me straight* in the pause menu |
| No dead ends, no lost progress | done. Fliegenpilz saves by itself. Krampusnacht keeps a night that is broken off (the hour, his strength, which children are in the sack) and asks: *Go on with the night* or *A new night* |
| The page keeps answering while it loads | done as far as a test machine can tell, see "Opening the page" |
| Web app manifest at the final address: name, icons 192 and 512, start address, scope | made for Fliegenpilz alone: `/fliegenpilz/vr/app.webmanifest`. The name in it is a suggestion (`solo/app.json`) |
| A page of its own without the other game | made: `/fliegenpilz/vr/`, see `solo/README.md` |
| A message when there is no internet | made for Fliegenpilz alone, on the page and on the chest in the headset |
| `/.well-known/assetlinks.json` with the fingerprint of the signing key | open; without it an immersive package does not start |
| Signed package, own package name, version number that goes up | open; the key has to be kept safe, every later version needs the same one |
| Final address | open: the live site, or a domain of its own. The test address is not meant for players |
| Privacy page that says what is stored | written for Fliegenpilz: `privacy/fliegenpilz.md`, for Damon to read. The VR page keeps settings, the best result and speed records in the browser and sends nothing: no visitor counts, no score board |
| Age rating (IARC), a questionnaire in the dashboard, free | open. Blood and gore, and mushrooms that change what one sees, have to be answered truthfully |
| Meta's content rules | **the open question.** They exclude "excessively violent content", naming the glorification of gore and dismemberment, and anything about the abuse of children. Krampusnacht has flying limbs, and children go into a sack, although nobody hurts them. Expect to need a tame version (no severed parts, less blood) or to send in Fliegenpilz alone first |
| Store pictures: logo on a transparent ground, cover art without extra text, screenshots, trailer up to 2 minutes. Little blood in them | open |
| Developer account and organization, app page, release channel for testers | open, Damon's own |
| Credits for the instruments (VSCO 2 CE and FluidR3) and both warnings inside the app | done: on the front page, and inside the headset too, because a package never shows the front page. The warnings stand on the plate that asks for the view, the credits in the pause menu |

### What only Damon can do

1. **Try it without a PC.** Open the test page in the Quest's own browser, wait until it says that the first box is packed, press *Enter VR*, play both boxes in god mode and in first person. Left stick pressed shows the numbers, the trigger on that plate records a minute; the record stands on the page afterwards. Three things to look out for: does the headset ever say that the page does not answer, how many pictures a second, does the headset get hot.
2. **Decide what goes in.** Fliegenpilz alone first, or Krampusnacht too in a tame version. Meta's content rules decide that, not the technique.
3. **Accounts and names:** a Meta developer account with an organization, the app's name, the address the players' page shall have. Then the signing key, which must be kept for good, the questionnaire for the age rating, a privacy page, the pictures for the store.

Everything else on the list can be prepared without him. The order that saves work: 1, then Fliegenpilz as a test package in a private channel, then the store.

## Opening the page

An early build made the headset say "this page isn't responding". On tier `mid` the work now comes in short helpings, with a breath for the browser between them (`src/51_alone.js`, `src/kn/zz_alone.js`, `src/fp/zz_alone.js`, `slowly()` in `build.py`).

| Tier `mid`, no chip, at full speed / slowed down five times | Before | Now |
| --- | --- | --- |
| Longest stretch without an answer while the boxes are packed | 0.56 s / 4.2 s | 0.13 s / 0.70 s |
| Longest one when a box is opened | 0.20 s / 0.85 s | 0.06 s / 0.40 s |
| Stretches over 0.15 s, all together | 10 / 53 | 0 / 26 |
| He may go in after | 12 s / 52 s, both boxes | 3.7 s / 18 s, the first box |
| Both boxes are packed after | 12 s / 52 s | 10 s / 37 s |
| Numbers the page keeps (arrays) | 92 MB | 57 MB |
| With a chip made of software, first visit, full speed: he may go in after | 35 s | 11 s |
| The same: stretches over 0.15 s, the longest | 48, 3.0 s | 6, 2.5 s |
| The same: pictures and shapes on the chip | 462 MB | 442 MB |

The longest one left is the first tenth of a second, in which the page's own script starts and nothing is to be seen yet. Before and now were measured in turns, under the same load.

All of it comes from a test machine, not from a headset. The first six lines count only the page's own work, with a chip put in its place that does nothing; slowed down five times is a guess at a Quest 3. The last three were counted with a chip made of software, which draws a hundred times slower than a headset's and is what the page still has to wait for there. How long a headset's own chip takes over the 190 shaders at the first visit, nobody knows yet: they are sent all together and waited for beside the page, or one by one where the browser cannot tell when they are done; after that the browser keeps them. `FAKE=1 python3 _vr/test/alone.py OUT.json 'q=mid' 5` measures it again.

- **The box he wants comes first.** With that one packed he may go in; the page asks *Which box shall be opened first?* and remembers it. The other one is packed while he looks at the page or stands before the doors. While he plays its packing waits, because its helpings are longer than the 3 ms a picture that would go unseen.
- What the evening's work added for a PC (animals, firs under snow, the houses' yards, clouds, children who peep, fire with depth, gloves, snowballs) is not even made on a headset of its own.

## Memory

The pictures are packed on the graphics chip as they arrive (ASTC on a headset), a quarter of the memory. On tier `mid` the page also gives back its own copy of every shape and painted picture that lies on the chip and never changes (`VR.lean` in `src/51_alone.js`; `?lean=0` keeps them, `?lean=trap` lists who still asks for them). How much a headset's browser allows before it closes a page is written down nowhere; less is safer. See also `PROGRESS.md`, "Measured".
