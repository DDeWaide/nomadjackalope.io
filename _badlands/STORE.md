# Into the Meta Horizon Store

What Meta asks, what is done, and what is missing. Read on December 26, 2026 from Meta's own pages and from its packaging guide (github.com/facebook/immersive-web-sdk). Every step that needs an account, an agreement, a key or a public page is Damon's.

## How it gets there

The game goes in as a packaged web app that starts straight in VR. The package is a thin shell round https://nomadjackalope.io/badlands/. A new build of the page reaches players without a new package. A new package is needed only for another name, icon, version number or key.

## What it can cost

A packaged web app cannot have a price in Meta's store. Another developer who has shipped one says so: it is listed as free, and it can sell something inside (durable or consumable items through the browser's Digital Goods API, which works only in an app installed from the store; no subscriptions; Meta's Data Use Checkup comes first). So the way to money is a free download and one unlock that is bought once. Whoever sells an unlock should not have the whole game on a public page beside it. A paid app would have to be a native one, built anew in another engine. Read on December 27, 2026: developers.meta.com/vr/documentation/web/ps-iap, github.com/mirzaaghazadeh/iwsdk-webxr-skills. What the unlock would hold is Damon's to decide; nothing of it is built.

## What Meta checks

| Asked | State |
| --- | --- |
| At least 60 pictures a second on the headset itself, over the whole game or 45 minutes. Meta's own list of common reasons for a refusal (September 2026) speaks of 72, so 72 is the aim | The Christmas build held 71 to 72 of 72 for 22 minutes. The new land, on the evening of December 26, 2026 on Damon's Quest 3 alone: 67, 69, 69 and 68 in four recorded minutes, 61 to 72 over the minutes of the visit, 52 for a moment beside a skull. Over 60, not yet 72. December 30, 2026, build 9ceb1226: 70 and 71 on a quiet slope, 60 to 69 over recorded minutes, 39 to 55 while the clock was turned or a storm was called, at 48 % of the picture's size. The build after that has the causes taken out (PROGRESS.md) and a picture of at least 70 %. **December 31, 2026, build 06fb4730, Damon's Quest 3 alone: 13 minutes at 67.9 to 71.9 of 72**, picture 75 to 100 %, on a fair evening. Meta's page (read again that day): at least 60 rendered, 72 recommended, tested for the length of the content or 45 minutes, looking for "extended periods below 60". **January 1, 2027, build 5218e9f7, the same headset: 17 minutes at 66.6 to 71.9, 71.0 on average**; beside a dust devil the upper 40s for some seconds, and that is cheaper since (not measured). **Still to be shown since December 30: a storm, the lights, snow and night**, which use the ground's full shader. All of them are in the tour: `badlands/?tour=1` plays the whole game by itself for 45 minutes, and every scene's pictures a second stand under *My sessions* afterwards. **January 2, 2027, build 39da0b4e, the same headset alone, the whole tour: 45:00, 72 scenes, 69.7 of 72 on average, 62 seconds in all under 60, the slowest second 44** (a creek in flood). Of those 62 the lights had 18, the creek 15, the prairie after rain 13, wading 7, the herd with its calves 5, and a chase, a run by night, a dust bath and the northern lights one each. The storms and the snow stayed over 60. The slow ones are cheaper since (PROGRESS.md), not measured again |
| Something that turns with the head within 4 seconds, or a loading sign in VR | done: `src/85_wait.js`. In an emulated Quest the first picture came after a second |
| Starts by itself, without a page to press on | done: `?app=1`, or `getDigitalGoodsService` in the browser, which only an installed app has. Can be seen only in a real package |
| Menu open or headset off: pause, no input, no hands in the picture | done: `BL.asleep`. The game draws no hands |
| The headset's own reset of the forward direction | done |
| No dead ends, nothing lost | done: place, hour, season, size and field book are kept, the book with its pictures (since December 31, 2026; they stay on the device, and the privacy page says so) |
| Says when the controllers are missing | done |
| Says that it needs the internet when there is none (VRC.Quest.Functional.7) | done: `offline/`, `test/offline.py`. Without a connection the page says so instead of the browser's error page, and comes up by itself when the connection is back. If the connection goes while the land is being laid out, the page and the waiting place in the headset say so, and the loading goes on by itself. Once the land stands it needs no connection. Still to be seen in a real package: its very first start without internet, before the page was ever open |
| Credits inside the app | done: last page of the field book |
| Privacy page | done: https://nomadjackalope.io/privacy/jackalope-in-the-badlands, public since December 26, 2026 |
| Web app manifest, icons 192 and 512 | done: `badlands/app.webmanifest`, public since December 26, 2026 |
| `/.well-known/assetlinks.json` with the fingerprint of the signing key | open. Without it the app does not start. GitHub Pages leaves out folders that begin with a dot: `_config.yml` then needs `include: [".well-known"]` |
| Signed package | open, see below |
| Age rating (IARC questionnaire), age group | open, Damon, in the dashboard |
| Pictures: icon 512 x 512, logo on nothing, covers 2560 x 1440, 1440 x 1440, 1008 x 1440 and 1080 x 360, hero 3000 x 900, five screenshots 2560 x 1440 without writing, a trailer of 30 seconds to 2 minutes (MP4, H.264 and AAC, 1080 to 2K) with a cover of its own | made, by the game itself, title in DM Serif Display (OFL), and with Damon. The five screenshots and the trailer are drawn on the headset's own setting: the peak at 2554, 779; the herd walking by at sunset; the gathering in the storm; the lights; northern lights over snow; in the trailer also first light on the table, a prairie dog, a calf, and the sea lizard with a rattlesnake before it. Only the icon is in this repository |
| Name (40 letters), short description (500), long one (1,500), category, comfort, keywords and the rest of the form | written, in Damon's document "the store page". His to choose: name, price, support address |

## The pictures, made again

Everything the store shows is drawn by the game itself, without a graphics chip, with the scripts in `store/`. After a change to the look, or when Damon wants another scene:

```
npm pack @fontsource/dm-serif-display                                      # the title's letters; unpack it
python3 _badlands/store/film.py look OUT/shots 2560x1440 storm 6.45        # a screenshot: a scene of the trailer at a second. scenes.js has them all. The five: peak 2.9, bison 6.3, storm 6.45, lights 3.6, north 6.2. A sixth to choose from: sea .7. Save them as RGB, the page gives them an empty alpha
python3 _badlands/store/covers.py OUT/covers FONT.woff2 1 OUT/shots/storm_0.png 1190     # hero, four covers, logo, and the trailer's cover from that picture
python3 _badlands/store/film.py first OUT/first 960x540 storm,peak         # always before filming: five pictures of each scene, as the film will have them
python3 _badlands/store/film.py film OUT/film 1920x1080 storm,lights,north,dogs,sea   # and dawn,bison,peak,calf beside it: 25 minutes on two cores
python3 _badlands/store/cut.py OUT/film OUT/covers                         # cuts on the half bars of the harp piece, title, sounds: OUT/film/trailer.mp4
```

The sounds and the harp piece it is cut to (`audio/harp.mp3`) are in the public domain, so the trailer may use them. The game's own music since December 27, 2026 is made with ElevenLabs: their terms allow it in an indie game (one that brings in less than $500,000, by a maker whose games bring in less than $1,000,000 a year), without naming them, but not in film or television. A trailer is neither the one nor the other, so it keeps the harp.

## The package

1. The live page has manifest and icons since December 26, 2026: the tool fetches them from there. The test address must not be used, its name would be baked in.
2. Meta's own copy of Bubblewrap: `npm i -g @meta-quest/bubblewrap-cli` (Node 18 or newer), then `bubblewrap doctor` once in a real terminal. It fetches Java and the Android tools and asks to accept their licence.
3. **The signing key is for good.** Every later version needs the same key and the same package name. Damon makes it and keeps it, with its password, in two places outside the repository. If it is lost, the game can never be updated, only replaced.
4. `twa-manifest.json` by hand: `isMetaQuest: true`, `horizonOSAppMode: "immersive"`, `startUrl: "/badlands/?app=1"`, the number of the app from the dashboard as `applicationId`. Then `bubblewrap update` and `bubblewrap build`. The tool puts a permission for hand tracking into every Quest package. The game does not use hands: take that line out of `app/src/main/AndroidManifest.xml` between the two.
5. The key's SHA-256 goes into `/.well-known/assetlinks.json` on the live site.
6. Install it on the Quest and start it from the library. That is the only place where the start can be seen.
7. Upload to a test channel first. The first upload is refused until an admin has accepted the Developer Distribution Agreement.

Nothing of it has to be installed at home: read in the tool's own code (1.24.1), it takes the places of Java and of the Android tools from `~/.bubblewrap/config.json` and the key's passwords from `BUBBLEWRAP_KEYSTORE_PASSWORD` and `BUBBLEWRAP_KEY_PASSWORD`, so a GitHub machine, which has both tools, should be able to build it. Not tried yet. The key would then lie in the secrets of a private repository, and still in Damon's two places.
