# Into the Meta Horizon Store

What Meta asks, what is done, and what is missing. Read on December 26, 2026 from Meta's own pages and from its packaging guide (github.com/facebook/immersive-web-sdk). Every step that needs an account, an agreement, a key or a public page is Damon's.

## How it gets there

The game goes in as a packaged web app that starts straight in VR. The package is a thin shell round https://nomadjackalope.io/badlands/. A new build of the page reaches players without a new package. A new package is needed only for another name, icon, version number or key.

## What Meta checks

| Asked | State |
| --- | --- |
| At least 60 pictures a second on the headset itself, over the whole game or 45 minutes. Meta's own list of common reasons for a refusal (September 2026) speaks of 72, so 72 is the aim | The Christmas build held 71 to 72 of 72 for 22 minutes. **The new land has to show it** |
| Something that turns with the head within 4 seconds, or a loading sign in VR | done: `src/85_wait.js`. In an emulated Quest the first picture came after a second |
| Starts by itself, without a page to press on | done: `?app=1`, or `getDigitalGoodsService` in the browser, which only an installed app has. Can be seen only in a real package |
| Menu open or headset off: pause, no input, no hands in the picture | done: `BL.asleep`. The game draws no hands |
| The headset's own reset of the forward direction | done |
| No dead ends, nothing lost | done: place, hour, season, size and field book are kept |
| Says when the controllers are missing | done |
| Says that it needs the internet when there is none (VRC.Quest.Functional.7) | done: `offline/`, `test/offline.py`. Without a connection the page says so instead of the browser's error page, and comes up by itself when the connection is back. If the connection goes while the land is being laid out, the page and the waiting place in the headset say so, and the loading goes on by itself. Once the land stands it needs no connection. Still to be seen in a real package: its very first start without internet, before the page was ever open |
| Credits inside the app | done: last page of the field book |
| Privacy page | written: `privacy/jackalope-in-the-badlands.md`. Public after the merge |
| Web app manifest, icons 192 and 512 | done: `badlands/app.webmanifest`. Public after the merge |
| `/.well-known/assetlinks.json` with the fingerprint of the signing key | open. Without it the app does not start. GitHub Pages leaves out folders that begin with a dot: `_config.yml` then needs `include: [".well-known"]` |
| Signed package | open, see below |
| Age rating (IARC questionnaire), age group | open, Damon, in the dashboard |
| Pictures: icon 512 x 512, logo on nothing, covers 2560 x 1440, 1440 x 1440, 1008 x 1440 and 1080 x 360, hero 3000 x 900, five screenshots 2560 x 1440 without writing, a trailer of 30 seconds to 2 minutes (MP4, H.264 and AAC, 1080 to 2K) with a cover of its own | made, by the game itself, title in DM Serif Display (OFL), and with Damon. The five screenshots and the trailer are drawn on the headset's own setting: the peak at 2554, 779; the herd at sunset; the gathering in the storm; the lights; northern lights over snow; in the trailer also first light on the table, a prairie dog and a calf. Only the icon is in this repository |
| Name (40 letters), short description (500), long one (1,500), category, comfort, keywords and the rest of the form | written, in Damon's document "the store page". His to choose: name, price, support address |

## The package

1. **After the merge**, when the live page has manifest and icons: the tool fetches them from there. The test address must not be used, its name would be baked in.
2. Meta's own copy of Bubblewrap: `npm i -g @meta-quest/bubblewrap-cli` (Node 18 or newer), then `bubblewrap doctor` once in a real terminal. It fetches Java and the Android tools and asks to accept their licence.
3. **The signing key is for good.** Every later version needs the same key and the same package name. Damon makes it and keeps it, with its password, in two places outside the repository. If it is lost, the game can never be updated, only replaced.
4. `twa-manifest.json` by hand: `isMetaQuest: true`, `horizonOSAppMode: "immersive"`, `startUrl: "/badlands/?app=1"`, the number of the app from the dashboard as `applicationId`. Then `bubblewrap update` and `bubblewrap build`.
5. The key's SHA-256 goes into `/.well-known/assetlinks.json` on the live site.
6. Install it on the Quest and start it from the library. That is the only place where the start can be seen.
7. Upload to a test channel first. The first upload is refused until an admin has accepted the Developer Distribution Agreement.
