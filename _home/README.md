# The front page

Live at https://nomadjackalope.io/. Scrolling walks the studio's jackalope from one sunset to the next dusk, past one stop for each app or game. Below the walk is a plain list of everything, the support address and the privacy links. Jekyll skips folders that start with an underscore, so nothing in this folder is served.

| Where | What |
|---|---|
| `../index.html`, `../home/` | The live page and its files, 1.5 MB in all. `index.html`, `walk.js`, `walk.css`, `paper.css`, `logo.svg` and `marks.png` are built: edit them here, not there |
| `../_layouts/default.html`, `../404.html` | The look of the privacy pages (their words stay in `../privacy/*.md`) and the not-found page |
| `src/index.html` | Every word on the page, the links, the list at the bottom |
| `src/01_gl.js` to `06_main.js` | Drawing, colours of the day, what stands where, who moves, the page around it, start-up |
| `art/` | How the pictures were made. `blender/` renders the scenes, `jack/` cuts the jackalope out of the splash art and makes him walk, `word/` holds the lettering and the typeface drawn from the logo, `krampus/` takes Krampus out of the game, `pack.py` packs it all |
| `test/` | Page checks, the daily pDoom reading, speed, Safari's engine |

## Change words or links

1. Edit `src/index.html`.
2. `python3 _home/build.py` (needs `numpy scipy opencv-python-headless Pillow`).
3. Test: `python3 -m http.server 8300` in the site's folder, then `python3 _home/test/test_page.py` must end with ALL GOOD.
4. `git pull --ff-only`, commit, push to `main`. GitHub Pages puts it live in a minute or two. Look at it with `?nostats` on the address so the visit isn't counted.

**New apps:** `setup-app-v2.ps1` in the app-factory repo adds a line for each new app to the list, with the jackalope icon and "In the works", in both `src/index.html` and `../index.html`. It looks for the two "go above this line" comments, so keep them.

**When EmojiTap reaches the App Store:** in `src/index.html`, give its stop a button like DueReview's and swap "Not on the App Store yet" in the list for a link. The barrier and the scaffolding are part of the `site` picture.

## Add a stop

A new app needs a stop between the last one and the camp. Positions are counted in stops, so 8.5 is half way from stop 8 to stop 9.

1. `src/index.html`: a `section class="stop"`, an icon link in the trail, a line in the list.
2. `src/03_world.js`: raise `STOPS`; add an entry to `FAR`, `MID` and `SCENE`; move the camp's things in `THINGS` and `CLOSE` along; check `SOIL` and the `8` and `8.35, 9` in `walker()`, which bring him to the middle at the end.
3. `src/02_day.js`: one more set of colours in `HOURS`.
4. `src/04_cast.js`: the barrier's lamps are drawn at stop 8, the camp's fire at stop 9. Move those numbers along with their scenes.
5. `src/walk.css`: the `9` in the height of `.walk`, the `10` in the trail's columns, and the widths `320px` and `240px` of `marks.png` (32 and 24 px a mark).
6. A picture: a new `art/blender/s_NAME.py` (copy `s_meter.py`), then a `piece('NAME', ...)` line in `art/pack.py`. A trail mark goes in `ICONS` in `art/jack/sprites.py`.

## Rebuild the art

- `python3 _home/art/pack.py PATH_TO_APP_FACTORY` packs the renders in `art/renders/` into `../home/` and writes `map.json`. Then run `build.py`. No Blender needed.
- New renders: `pip install bpy` (5.3), make `art/blender/out/`, run a script there, for example `python3 s_meter.py` or `python3 props.py desert`. `pack.py` picks up what it finds in `out/`. Each piece is rendered twice: `_K` in daylight terms, which the page tints by the hour, and `_L` with only its own lamps, which the page adds on top.
- `art/small.py` makes the app icons, the village and the drive-in pictures. `art/pictures.py` makes the share picture `og.png`, the band on the privacy pages and the icons.
- The typeface is `word/font.py` (the letters, as text) and `word/mkfont.py`.

## Good to know

- **He walks because the page scrolls.** The page is a tall, ordinary page with one full-screen picture pinned in it, so swiping, the keyboard, links to `/#pdoom` and the back button all work by themselves. Never catch the wheel or the touch.
- **It is drawn small.** A phone's picture is about 195 dots wide and the browser scales it up. That is why it is fast, and why it must stay on whole dots.
- **pDoom's numbers are live.** The page reads `today.json` from the `pdoom-data` repo, and the day's two pictures. The reading in `reading.json` only stands in for two days after a build; after that, if the file can't be reached, no numbers are shown.
- **Without graphics or scripts** the stops become a plain list. With "reduce motion" switched on he steps from stop to stop.
- **Colours need full precision on phones.** The shaders ask for `highp`: with the phone default the art is picked from the wrong dots.
- **Reading a WebGL canvas back** gives black on the frames it was not drawn. Judge it with a screenshot.
- **Stats.** GoatCounter events are `home/` plus the link's `data-stat`, for example `home/play-krampusnacht`, and `home/hop` when someone taps him.

The same page is a private claude.ai artifact, "NomadJackalope front page" (slug `aa55fe1b-9a46-4774-addf-4d647984e5bb`), made with `python3 _home/build.py --copy FOLDER`.
