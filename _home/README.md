# The front page

Live at https://nomadjackalope.io/. Scrolling walks the studio's jackalope from one sunset to the next dusk, past one stop for each app or game. Below the walk is a plain list of everything, the support address and the privacy links. Jekyll skips folders that start with an underscore, so nothing in this folder is served.

| Where | What |
|---|---|
| `../index.html`, `../home/` | The live page and its files, 1.5 MB in all. `index.html`, `walk.js`, `walk.css`, `paper.css`, `logo.svg` and `marks.png` are built: edit them here, not there |
| `../_layouts/default.html`, `../404.html` | The look of the privacy pages (their words stay in `../privacy/*.md`) and the not-found page |
| `src/index.html` | Every word on the page, the links, the list at the bottom |
| `src/02_road.js` | The road: what stands at each stop, how far away, and the light there |
| the other `src/*.js` | Drawing, the change from hour to hour, who moves, the page around it, start-up |
| `art/` | How the pictures were made. `blender/` renders the scenes, `jack/` cuts the jackalope out of the splash art and makes him walk, `word/` holds the lettering and the typeface drawn from the logo, `krampus/`, `fliegenpilz/` and `badlands/` take their people and places out of the games, `pack.py` packs it all |
| `test/` | Page checks, the daily pDoom reading, speed, Safari's engine |

## Change words or links

1. Edit `src/index.html`.
2. `python3 _home/build.py` (needs `numpy scipy opencv-python-headless Pillow`).
3. Test: `python3 -m http.server 8300` in the site's folder, then `python3 _home/test/test_page.py` must end with ALL GOOD.
4. `git pull --ff-only`, commit, push to `main`. GitHub Pages puts it live in a minute or two. Look at it with `?nostats` on the address so the visit isn't counted.

**New apps:** `setup-app-v2.ps1` in the app-factory repo adds a line for each new app to the list, with the jackalope icon and "In the works", in both `src/index.html` and `../index.html`. It looks for the two "go above this line" comments, so keep them.

**When EmojiTap reaches the App Store:** in `src/index.html`, give its stop a button like DueReview's and swap "Not on the App Store yet" in the list for a link. The barrier and the scaffolding are part of the `site` picture.

## Add, move or remove a stop

The order of the `section class="stop"` blocks in `src/index.html` is the order of the walk. The length of the page, the trail map and the weather all follow from it.

1. `src/index.html`: a `section class="stop" id="NAME"` with its heading first, and a line in the list at the bottom. A new app goes before the camp. To move a stop, move its block. To drop one, delete the block.
2. `src/02_road.js`: an entry called `NAME`. Copy a neighbour's. Places are counted from the stop itself, so `-.5` is half way back to the one before. Without an entry the stop gets a plain stretch of desert.
3. A trail mark called `NAME` in `ICONS` in `art/jack/sprites.py`: 16 by 16 letters. Without one it gets the jackalope's.
4. If something moves there: a block for `NAME` in `Cast.at` in `src/05_cast.js`.
5. If it needs its own picture: a new `art/blender/s_NAME.py` (copy `s_meter.py`), a `piece('NAME', ...)` line in `art/pack.py`, and `scene: 'NAME'` in the road entry. A browser game can lend its own figures: `art/fliegenpilz/fp.py` opens the game, puts one figure on an empty stage and photographs it.
6. Build, then test. Look at the stop on a phone, on an iPad held both ways and on a wide screen: `python3 _home/test/view.py NAME 390x844@2 2` photographs stop 2.

## Rebuild the art

- `python3 _home/art/pack.py PATH_TO_APP_FACTORY` packs the renders in `art/renders/` into `../home/` and writes `map.json`. Then run `build.py`. No Blender needed.
- New renders: `pip install bpy` (5.3), make `art/blender/out/`, run a script there, for example `python3 s_meter.py` or `python3 props.py desert`. `pack.py` picks up what it finds in `out/`. Each piece is rendered twice: `_K` in daylight terms, which the page tints by the hour, and `_L` with only its own lamps, which the page adds on top.
- `python3 _home/art/fliegenpilz/fp.py` photographs the woodsman, the reindeer, the sleigh and the mushrooms again if the game's figures change (needs Chrome and `playwright`; three minutes without a graphics card).
- `python3 _home/art/badlands/bl.py` photographs the bison with the headset out of the Badlands game (five minutes without a graphics card). `badlands/ground.py` reads a piece of the real ground out of it, and `badlands/walls.py` draws the walls on the horizon, the clay stems and the agate from that.
- `art/small.py` makes the app icons, the village and the drive-in pictures. The icon of Cryptids by Zip Code (`../home/apps/cryptids.webp`) is a picture of Mothman out of its museum. `art/pictures.py` makes the share picture `og.png`, the band on the privacy pages and the icons.
- The typeface is `word/font.py` (the letters, as text) and `word/mkfont.py`.

## Good to know

- **He walks because the page scrolls.** The page is a tall, ordinary page with one full-screen picture pinned in it, so swiping, the keyboard, links to `/#pdoom` and the back button all work by themselves. Never catch the wheel or the touch.
- **It is drawn small.** A phone's picture is about 195 dots wide and the browser scales it up. That is why it is fast, and why it must stay on whole dots.
- **pDoom's numbers are live.** The page reads `today.json` from the `pdoom-data` repo, and the day's two pictures. The reading in `reading.json` only stands in for two days after a build; after that, if the file can't be reached, no numbers are shown.
- **Without graphics or scripts** the stops become a plain list. With "reduce motion" switched on he steps from stop to stop.
- **The headset stop knows who is looking.** In a headset's own browser, or on a PC with a headset plugged in, its buttons open the games. Everywhere else they send the page to a Meta Quest, through Meta's own link (https://developers.meta.com/horizon/documentation/web/web-launch/), and a page that was sent (`/?headset`) opens at that stop. On a test address the links lead back to the test address.
- **New pictures go to the end of the sheet.** `pack.py` puts whatever is called `bl_...` below the rest, so the older ones keep their places and a page that still holds yesterday's sheet shows them right.
- **Colours need full precision on phones.** The shaders ask for `highp`: with the phone default the art is picked from the wrong dots.
- **Reading a WebGL canvas back** gives black on the frames it was not drawn. Judge it with a screenshot.
- **Stats.** GoatCounter events are `home/` plus the link's `data-stat`, for example `home/play-krampusnacht`, and `home/hop` when someone taps him.

The same page is a private claude.ai artifact, "NomadJackalope front page" (slug `aa55fe1b-9a46-4774-addf-4d647984e5bb`), made with `python3 _home/build.py --copy FOLDER`.
