# Doomscroller: source, build and the weekly pipeline

Doomscroller is the news game at https://nomadjackalope.io/doomscroller/. Each episode takes one real, strange news story from the week. A conspiracy theorist in a bathrobe spins it through three short levels, then the game sorts what is real from what he made up. This folder holds everything needed to make and ship an episode. Jekyll skips folders that start with `_`, so none of this is served.

| Path | What it is |
|---|---|
| `engine/page_head.html`, `engine/page_tail.html` | The page around the game: styles, the CRT and keys, the notes strip and the episode list |
| `engine/src/NN_*.js` | Engine modules. The build joins them in file-name order inside one function. A new module must sort before `17_main.js` |
| `engine/src/05_pack_NNN.js` | One data pack per episode (EP001 and EP002 share `05_pack_001_002.js`). Each one ends with `PACKS.push(EPNNN)` |
| `tools/` | Build, site build, tests and bots, the module splitter, the share-image maker, and the ratings Worker |
| `pitch-deck/` | The Saturday brief's look: `deck.css`, a cover, one pitch slide and the approve slide |
| `../doomscroller/` | The live page: `index.html`, `og.png`, icons and `fonts/` |

The same page is also a claude.ai artifact named "Doomscroller" (slug `eb6e54b8-e343-41b9-a924-0e743c4743bf`). Republish it whenever the site changes.

## The weekly pipeline

A scheduled task fires every Saturday morning (Central time) and opens a fresh session.

1. **Research.** Find news from the last seven days. A good story:
   - is real and recent, reported by at least two independent, reputable outlets, with dates checked;
   - is strange, funny or eerie enough for a 3 a.m. theorist to misread, without mocking victims;
   - yields 6 to 9 short, sourced facts a player can uncover;
   - has not been an episode before (see the list below).

   Skip deaths and tragedies played for laughs, violence, identifiable victims, children, elections and partisan fights, and health advice that could mislead. Never name or show private people: a defendant, a seller or a bystander stays off screen, as the seller does in EP003.
2. **Pitch.** Write 3 to 5 pitches. Each has a title (uppercase, 20 characters at most), a one-line hook, the real story in three bullets, his theory, three levels (mode, name, one-line design that says how it differs), sources and a risk note. Prefer the modes that already exist (below). A pitch that needs a new mode says so and why.
3. **Deck.** Create a Slides artifact titled "Doomscroller pitches: week of Mon D, YYYY" from the Slides type. Use `pitch-deck/`: the cover with every pitch as a pinned clip and NEW on it, one slide per pitch in the `moon-wheel.html` layout, then the approve slide. Check that nothing overflows.
4. **Notify.** Send Damon a push notification with the deck link, and ask him to reply in that session with the numbers to build, for example "Build 1 and 3". Tweaks in the reply are fine. Pitches that are not approved are dropped and never built.
5. **Build** each approved pitch as the next episode number (below).
6. **Test.** `tools/test_episode.py` must end with `FAILS: 0`, and `tools/test_site_page.py` must print `No problems found.` Look at the screenshots too.
7. **Publish** the artifact and the site (below), then update this README's episode list and the project doc `claude/DOOMSCROLLER_WEB.md`.

## Building an episode

Copy `engine/src/05_pack_003.js` to `05_pack_NNN.js` and rewrite every field:

- `number`, `iso` (the day it ships, `YYYY-MM-DD`), `date` (`'DEC 12, 2026'`), `title`, `board` (the headline on the board, about 50 characters), `selectTitle`, `link` (the main story) and `sources`.
- `facts`: 6 to 9 entries `{ text, src: [source indexes] }`, written in normal case. Each level lists the indexes of the facts it hides in `stage.facts`, usually three per level.
- `feed` (cold-open headlines plus his thought after each), `snap`, `crawlLead`, `crawl`, three `heroes` (skins on the shared body; `head` is one of the existing heads), `ending`, `reality` pages, `notes.text` (what is real as of the ship date, and what is invented) and `ranks`.
- `stages`: exactly three, with `boss: null`. Each stage has a `name`, `intro` (three short lines) and `music`, plus one of the modes below. An optional `hint` replaces the yellow control hint on the stage's intro card.
  - `platform`: the side-scroller. Needs `theme` (one of street, lab, feed, office, farm, moon, plant, docket, bunker, closed, servers), `chunks` (start with `start`, end with `exit`, put a `checkpoint` every 5 or 6 chunks), `slots` (letters to enemy types: marmot, pheasant, minirover, germ, dust, suit, drone, flea, kernel, rock) and `thoughts` (`{ at: chunk index, text }`). Add `phys` for other gravity: the Moon uses `{ g: 430, holdG: 150, jumpV: 160, maxFall: 260 }`. `clueArt` and `exitArt` swap the clue and exit sprites. `dark: true` turns the lights out: the level is black except for a pool of light around him and a torch beam ahead, pickups glow when near, enemies show only their eyes, and a counter ticks faster near a clue. A theme can add `drawGlow` in `04_bg.js` for lights that still show in the dark, as the `servers` racks do. `skins: { suit: 'hazmat' }` swaps the suit enemy's look for that stage.
  - `feed`: listings fall and the player catches and flags. `feed.waves` (three of `{ dur, speed, every }`), `scams` and `junk` labels written `'TOP|BOTTOM'` (7 characters a line at most), `wheel` (the one listing to catch, 12 characters a line) and four `thoughts`. Everything else on screen can be renamed: `title`, `search`, `wheelShort`, `found`, `wheelNote`, `icon` (`'plane'` or `'shield'`), `factLabel`, `popHurt`, `popFalse`, `waveWord`, `hint`, `flaggedLabel` and `missThought`. Left out, they read as EP003's Marketplace.
  - `signal`: a band of static with signals drifting in it. The player holds the needle on one until it comes clear, reads it, then logs it with A if it is real or cuts it with B if it is his own voice. Voices left on the air jam the band and cost a heart. Up to 9 `stations` `{ id, head, text, debunk }` (heads 11 characters at most; text and debunk 3 lines of 36 characters at most; a station with a `debunk` is his voice, one without is real), `factAt` (real station id to fact index) and two `thoughts`. Optional: `title`, `needle` (`'plane'`), `footer`, `idle` and `doneTitle`.
  - `deduce`: the evidence board. Up to 9 `cards` `{ id, head, text, debunk }` (heads 11 characters at most, and a `debunk` on every theory card), a `chain` of the real card ids in the order things happened, `factAt` (card id to fact index) and two `thoughts`. Damon asked on Dec 12, 2026 not to use this level again. Use `signal`, or pitch a new mode.
- Chunks: box_row, spring_up, spring_chain, lift_gap, lift_up, hopper_field, flat_a, gap1, steps, hazard_run, double_gap, tower, pits_plat, yarn_room, mixed_1, suit_hall, goo_pools, drone_alley, high_road, vanish_bridge, vanish_climb, staircase, pillars, gauntlet, ledges, cocoa_stop, zigzag, vanish_run and germ_cloud, plus start, checkpoint and exit. In low gravity, leave out `mixed_1`, because the planner stalls at its pit.
- New art or music, such as a theme, an enemy skin or a song, goes in `02_sprites.js`, `03_tiles.js`, `04_bg.js` and `10_songs.js`. Reuse whatever fits first.
- Game text uses a 5x7 font that is uppercase only. The glyphs are A to Z, 0 to 9 and `. , ! ? : ; ' " - + / ( ) [ ] # % & * = < > _ @ $`. That means straight quotes only, with no curly quotes or long dashes. Keep thoughts short, because they wrap at 31 characters.

Build and test:

```bash
python3 tools/build_engine.py engine /tmp/ds/index.html
python3 tools/test_episode.py /tmp/ds /tmp/ds-shots --ep NNN        # must end FAILS: 0 (about 10 minutes)
```

`test_episode.py` runs the planner bot through every platform level with every hero from three start timings. It solves every evidence board and checks that running out of hearts tangles the string. It solves every signal level and checks that running out of hearts wipes the log. It checks that labels fit. Then it plays one full run per hero through the real scenes, and checks the rating and the console. The tests need Python Playwright and Google Chrome at `/usr/bin/google-chrome`.

## Publishing

```bash
# site page, from the repo root (fonts are already in doomscroller/fonts)
python3 _doomscroller/tools/build_site_page.py /tmp/ds/index.html doomscroller
python3 _doomscroller/tools/test_site_page.py . /tmp/site-shots          # must print "No problems found."
git pull --ff-only && git add doomscroller/index.html _doomscroller && git commit && git push origin main
```

- Pull right before committing. The pDoom bot commits here twice a day.
- Before building, check that nobody has edited the live copies directly. Read the artifact, split it with `tools/split_engine.py` (drop its first line, the wrapper the artifact service adds) and compare each part with `engine/`; do the same for `../doomscroller/index.html` against a site build of the committed engine. On Dec 12, 2026 the artifact held a Dec 6 revision (new page copy, louder music, two songs, new title lines) that was not in the repo. Merge such changes into `engine/` with `git merge-file` before building, or the next publish wipes them out.
- Artifact: call `list_files`, then `publish_files` with `index.html` set to `/tmp/ds/index.html`, slug `eb6e54b8-e343-41b9-a924-0e743c4743bf` and `base_version` from `get_artifact`.
- `og.png` and the icons come from the title art above the "TONIGHT: EPISODE" line, so they never go stale. Use `tools/make_images.py` only if the title art changes.
- The site build keeps the GoatCounter hook (`<script src="/stats.js">`). The engine logs a stats event for each stage reached, for levels done, for finished and for each rating. These are visible at nomadjackalope.goatcounter.com.

## How the game fits together

- Scenes: title, board, ident, cold open, crawl, select, stage intro, then each level's scene (`play`, `feed`, `signal` or `deduce`), ending, reality, results and back to the board. A new mode needs a scene module that sorts before `17_main.js`, a line in `makeLevelScene` (`15_scene_play.js`), its name in the pause list and the test hooks in `17_main.js`, a bot in `tools/ds_bots.js` and a branch in `tools/test_episode.py`.
- Board (`16e_board.js`): it shows every episode from the last 91 days, counted back from the newest one. The latest week sits in the middle with NEW on its corner, and older ones scatter around it with red yarn between them. Left and right move between episodes; A plays.
- Under the screen: a dated "All episodes" list where each title links to its news story, with a Play button, and notes for the episode in view. The notes show the story link, the rating, what is real, the facts found so far with sources, and the sources.
- Facts (`16b_facts.js`): on a platform level, a quarter of the clues frees the first fact and about two thirds frees the last. A feed level drops each fact as a gold card, with one second chance. On a signal level and on the evidence board, facts come from `factAt`. Found facts are kept per device under `doomscroller.facts.v1`.
- Ratings (`05_registry.js`): from 1 to 5 stars on the results screen, one rating per episode per device. They go to `RATINGS_URL` (`https://api.nomadjackalope.io/doomscroller`). If that service cannot be reached, the board and list show the player's own rating.
- Test hooks: load with `window.__DS_MANUAL = true` and drive the clock with `__ds.advance(sec)`. Bots live in `tools/ds_bots.js`.

## Ratings service

The code is in `tools/ratings_worker.js`, a Cloudflare Worker with one D1 table holding a total and a count per episode. The setup steps are at the top of that file. **Status: not set up yet** as of Dec 5, 2026. Until it is, ratings stay on each player's device and show up as GoatCounter events.

## Episodes

| # | Ships | Title | Story | Levels |
|---|---|---|---|---|
| 001 | Oct 4, 2026 | The Particularly Dangerous Infection | Irkutsk anti-plague lab worker death | platform x3 + boss |
| 002 | Nov 24, 2026 | The Controlled, Mitigated Detonation | Iowa Army Ammunition Plant lead azide | platform x3 + boss |
| 003 | Dec 5, 2026 | The Moon Wheel | NASA VIPER rover wheel sold on Facebook Marketplace | feed, platform (low gravity), deduce |
| 004 | Dec 12, 2026 | The Nuke Sniffer | Sarov nuclear center blast and the US WC-135R landing in England | feed, platform (lights out), signal |
| 005 | Dec 19, 2026 | The AI Break-In | Justice Department alert system breached in an AI-assisted hacking wave through Microsoft's NemesIIS flaw | feed, platform (lights out, servers), signal |
