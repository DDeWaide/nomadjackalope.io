# Doomscroller: source, build and the weekly pipeline

Doomscroller is the news game at https://nomadjackalope.io/doomscroller/. Each episode takes one real, strange news story from the week. A sleepless conspiracy theorist in a bathrobe and a tin-foil hat reads it at 3 a.m. and gets it badly wrong for three short levels. Then the game sorts what is real from what he made up. This folder holds everything needed to make and ship an episode. Jekyll skips folders that start with `_`, so none of this is served.

| Path | What it is |
|---|---|
| `engine/page_head.html`, `engine/page_tail.html` | The page around the game: styles, the monitor and keys, the notes strip and the episode list |
| `engine/src/NN_*.js` | Engine modules. The build joins them in file-name order inside one function. A new module must sort before `17_main.js` |
| `engine/src/05_pack_NNN.js` | One data pack per episode, ending with `PACKS.push(EPNNN)`: all its words, levels and sources |
| `engine/src/04_theme_*.js` | One file per place: which pictures it uses, its lamps, weather and ground |
| `art/out/` | Finished pixel art: `name.png`, with `name.json` beside it for sheets and named areas. `art/*.py` are the scripts that made it from the paintings |
| `audio/out/` | Finished sound: effects, music, room tone and voices. `audio/*.py` made them; `audio/manifest.json` names them |
| `tools/` | Build, site build, pixelizer, tests and bots, share-picture maker |
| `pitch-deck/` | The Saturday brief's look: `deck.css`, a cover, one pitch slide and the approve slide |
| `../doomscroller/` | The live page: `index.html`, `a/` (pictures and sound, named by content hash), `og.png`, icons and `fonts/` |

The same page is also a claude.ai artifact named "Doomscroller" (slug `eb6e54b8-e343-41b9-a924-0e743c4743bf`). Republish it whenever the site changes.

## The weekly pipeline

A scheduled task fires every Saturday morning (Central time) and opens a fresh session.

1. **Research.** Find news from the last seven days. A good story:
   - is real and recent, reported by at least two independent, reputable outlets, with dates checked;
   - is strange, funny or eerie enough for a 3 a.m. theorist to misread, without mocking victims;
   - yields 9 short, sourced facts a player can uncover (6 at least);
   - has not been an episode before (see the list below).

   Skip deaths and tragedies played for laughs, violence, identifiable victims, children, elections and partisan fights, and health advice that could mislead. Never name or show private people: a defendant, a seller or a bystander stays off screen, as the seller does in EP003. Public figures appear only in facts, headlines and notes, exactly as reported, never as characters and never with invented words.
2. **Pitch.** Write 3 to 5 pitches. Each has a title (uppercase, about 20 characters), a one-line hook, the real story in three bullets, his theory, three levels (mode, name, one-line design that says how it differs), what new art it needs, sources and a risk note. Prefer the modes and places that already exist (below).
3. **Deck.** Create a Slides artifact titled "Doomscroller pitches: week of Mon D, YYYY" from the Slides type. Use `pitch-deck/`: the cover with every pitch as a pinned clip and NEW on it, one slide per pitch in the `moon-wheel.html` layout, then the approve slide. Check that nothing overflows.
4. **Notify.** Send Damon a push notification with the deck link, and ask him to reply in that session with the numbers to build, for example "Build 1 and 3". Tweaks in the reply are fine. Pitches that are not approved are dropped and never built.
5. **Build** each approved pitch as the next episode number (below).
6. **Test.** `tools/test_episode.py` must end with `FAILS: 0`, and `tools/test_site_page.py` must print `No problems found.` Look at the screenshots too.
7. **Publish** the artifact and the site (below), then update this README's episode list and the project doc `claude/DOOMSCROLLER_WEB.md`.

## Building an episode

### 1. Words: `05_pack_NNN.js`

Copy the pack nearest to your story and rewrite every field. Never `var`, no functions: plain data. `node tools/ds_sim.js --check NNN` lists whatever is too long or missing.

- `number`, `iso` (the day it ships, `YYYY-MM-DD`), `date` (`'DEC 24, 2026'`), `title` (38 characters at most), `board` (the headline on the wall, 44), `link` (the main story) and `sources` (`{ name, url }`).
- `facts`: 9 entries `{ text, src: [source indexes] }`, sentence case, 120 characters at most, strictly true. Every level hides three; each fact is hidden once.
- `cold`: exactly 4 clippings `{ head, note, ring }`: a real headline in sentence case (64), his scrawl over it (34) and the words he circles, which must occur in `head`. `snap`: the moment he slips (24).
- `crawl`: his overture, 3 paragraphs, 60 words in all. `select`: the title of the line-up (24).
- `heroes`: three of `{ id, name (16), tag (36), perk, hp, speed, tossCd }`. Skins that exist: researcher, cover, prepper, agronomist, hazmat, reseller, astronaut, spotter, counter, lurker, unplugger, patcher, digger, canner. Every episode has the researcher or the lurker (him) plus two of his other selves.
- `stages` and `boss`: three levels in all, either three stages with `boss: null` or two stages and a boss. Each has `mode`, `name` (20), `line` (his one-line intro, 46), `facts: [three indexes]`, `music`, `amb`, and the fields of its mode (below).
- `ending`: 4 to 6 lines `{ who: 'HIM' | 'MOM' | ..., text (64), face }`. Mom always gets the last or second-last word.
- `lost: true` makes it a lost tape: a story from a week the wall skipped, found later. Give it the next free number and the date of its own week. It hangs in that week with a strip of yellowed tape (RECOVERED), the title screen says how many tapes this device has not played, and its first start pushes a cassette into the machine. Tonight's story stays the newest one that is not a tape. A tape stays on the wall past 91 days until it has been played.
- `reality`: `real` (4 items, 78 characters), `fake` (3 items, 66) and `open` (what nobody knows yet, 92). `notes.text` for the page: what is real as of the ship date and what is invented, 90 words. `ranks`: five names (18).
- Pictures the story screens want: `epN_art.png` (480x320, the cover) and `epN_card.png` (104x72, a crop of its own, not the cover scaled down; on a lost tape the strip hides the top 15 rows).

His voice, in short: he is not stupid. He is lonely, sleepless and allergic to coincidence, always one step from a real insight, and he takes the other step. Fragments. A full stop. Then a smaller fragment that turns the knife. He quotes official words back as evidence. Numbers are sacred. He never says "conspiracy" and never winks. "They" is whoever controls the lights, never an ethnic, religious or political group. Capitals for him and the interface, sentence case for headlines, facts and notes. No emojis, straight quotes only, no long dashes.

### 2. Levels

- `platform`: `theme`, `chunks` (from `start` to `exit`, two `checkpoint`s), `slots` (letters a, b, c, d, h to enemies), `thoughts` (`{ on: chunk name, or 'name#2' for the second one, text (two lines), face }`; one that comes too soon waits until the one before has been spoken). Optional: `vent` (`steam`, `blast`, `arc`, `laser`, `geyser`: jets on `vent_row` and `vent_gap`), `dark: true` (only his torch), `phys` (the Moon: `{ g: 430, holdG: 150, jumpV: 160, maxFall: 260 }`), `clueArt: 'ice'`, `exitArt: 'rover' | 'hatch'`, `skins: { suit: 'hazmat' }` (an enemy in another enemy's picture; `orb: 'bauble'` is a Christmas ornament with an eye), `save: 'any'` (a checkpoint also saves somebody who jumps over it; without it he must pass lower than 26 units. Give it to every new level).
  - Places: street, lab, farm, plant, moon, closed, servers, compound, market (a supermarket at night), gate (an empty airport), watch (a data hall that watches itself), road (an American road at 3 a.m., whose billboard looks at him), testlab (the lab on Christmas Eve, with him floating in the tubes; the tube beside the exit is empty, so check the last view if its length changes).
  - Enemies: walkers marmot, pheasant, minirover, robodog, cart, bag; floaters germ, dust, orb, pplane; sprayers suit, hazmat, guard; hoppers flea, kernel, rock, can, peas; and the drone, which drops black bars.
  - Chunks: box_row, spring_up, spring_chain, lift_gap, lift_up, hopper_field, flat_a, gap1, steps, hazard_run, double_gap, tower, pits_plat, yarn_room, mixed_1, suit_hall, goo_pools, drone_alley, high_road, vanish_bridge, vanish_climb, staircase, pillars, gauntlet, ledges, cocoa_stop, zigzag, vanish_run, germ_cloud, vent_row, vent_gap, wall_hop, pipe_run, crane_lift, plus start, checkpoint and exit. On the Moon leave out `mixed_1`, because the planner stalls at its pit.
  - `rules`: a trick that changes the whole level. Its simulation and picture are one module (`08e` to `08g`), its chunks another (`06c` to `06e`):
    - `['thaw']`: water with a live cable in it. A thermostat (touch it or hit it) freezes everything in its stretch for six seconds. Chunks puddles, puddles_b, ice_bridge, ice_bridge_b, cart_lane, shelf_climb, meltdown.
    - `['cams']`: cameras sweep the floor; too long in the light costs a hat. With `toss: { vx: 170, vy: -235, g: 620, look: 'tape' }` he throws tape, and a taped lens is blind for five seconds. Chunks cam_hall, cam_gap, cam_pair, cam_stairs, cam_cage, cam_run, and for the open road road_first, road_truck, road_stop, road_twins, road_bridge, road_rush. A place without a ceiling brings its own poles for the cameras (`camPost` in its theme). A new camera chunk needs its line in `CAM_CAST` and a spot between any two cameras where nobody is seen: the check says where one is missing.
    - `['crowd']`: after ten seconds he is followed by himself, on the path he ran, and every ten seconds the number doubles. Whoever stops gets caught. Chunks queue, seats, carousel, gate_gap, last_call; nothing in such a level may force him to wait.
  - `look: 26` on a level: how many columns ahead a caption must keep clear (15 if left out). Raise it when a pit comes right after a thought.
  - A new rule is an entry in `RULES` with `build`, `start`, `before`, `after`, `moved`, `shot` and a `view`; the contract stands at the top of `06_chunks.js`. Whatever changes goes into `st.x` as plain numbers and flat arrays, because the bots copy it thousands of times.
- `boss`: `look`, `theme`, `hp: 9`, `bar`, `summon` (an enemy), `reveal`, `taunts` and `thought`. It gives out its facts as it loses hearts. Looks and their rooms: `coat` (office), `corn` (bunker), `door` (vault), `freezer` (walkin; a chest freezer that hops, spits peas and thaws a little with every hit), `screens` (eyes or copies; nine screens, tape the one that looks back, needs the tape `toss`; see below), `board` (gatehall or records; a departure board and a clock, all its words in `says`: `head` and `icon` for the heading, `finale: 'newyear'` for fireworks instead of a sunrise). `moves` on such a boss lists its attacks for each third; `shred` (the floor runs into a shredder, `08k_shred_sim.js`) is only there when a pack asks for it. The screens can wear another skin: `theme: 'copies', skin: 'copies'` puts him in nine tubes, `moves` lists the attacks of each third (`bubbles`, `eye`, `germs`, `shock`, and `copy`: one of the nine climbs out and runs where he ran, `08l_copy_sim.js`), and `reveal: 'key'` ends with a door and five locks instead of a man asleep (`16p_copies.js`). A new look is a pair of modules like `08d_door_sim.js` and `16i_boss_door.js`, plugged in through `BOSS_LOOKS`.
- `feed`: things fall; catch what is true, flag what is false. `feed: { title, search, waves (three of { dur, speed, every }), scams, junk ('TOP|BOTTOM', 9 characters a line), prize, prizeNote, found, factLabel, waveWord, popHurt, popFalse, flagged, missThought, thoughts (4) }`. Three looks: `market`, `wire` and `log` (`skin: 'log'`, green-bar printouts). `popReal: 'REAL. +20'` makes the harmless cards worth catching, for a story whose silly entries are true. `deal: true` lets the labels come in the order they stand in the pack instead of at random, so all of them are seen.
- `stamp`: his desk, one sentence at a time. A stamps it real, B shreds what he made up. `stamp: { title, yes, no, docs, thoughts (2) }` with 14 docs: 7 real (three carry a fact) and 7 false with a `why` that sets it straight. `look: 'checkout'` turns the desk into a supermarket checkout: SCAN and VOID, price labels, and a doc may name its `goods` (peas, fish, milk, lolly, cheese, box).
- `signal`: a band of static. Hold the needle on a signal until it clears, then log it (A) or cut it (B) if it is his own voice. `signal: { title, art: 'scene_plane' | 'scene_logs' | 'scene_tower', stations (6 real, 3 with a debunk), factAt, idle, done, thoughts (2) }`. The tower counts planes: the number in the level's `line`, or `up`.
- `poly`: a lie detector. He asks, the machine answers, four pens write. A is true, B is a lie: a sharp spike just before the answer ends. Two broad humps are only his knee (`jolt: true`; put at least one on a lie). `poly: { title, rounds, says, thoughts (2) }` with 12 rounds `{ q (44), a (44), lie, fact, why (56, for lies), jolt }`: 6 true (three carry a fact, the first one true and calm) and 6 lies. The answers are statements about the real case, never words in the mouth of a real person or company.
- `descent`: a freight lift that only goes down, twelve rooms. `descent: { floors: [{ room, sign (14), line (56) }], thoughts: [{ on: room }] }`.

A new mode needs a scene module that sorts before `17_main.js` with `LEVEL_MODES.<name>` and `LEVEL_ASSETS.<name>`, its simulation as pure functions shown through `HOOKS`, a bot and a content check in `tools/bots_*.js`, and its name in `tools/ds_sim.js` and `tools/test_episode.py`.

### 3. Pictures

The screen is 480x320 real pixels; the simulation still thinks in 240x160 units, so 1 unit is 2 px. Art is painted large with ElevenLabs (`gpt-image-2.5-sunburst`, medium quality) and then turned into true pixels by `tools/pixelize.py`: shrunk, snapped to a small palette, hard edges. The look is "3 A.M. noir": deep shadow, a few hard lights, one or two strong accents per place. No text in the art, no real people, no logos.

Prices as of Dec 2026, medium quality: wide 3:1 pictures are by far the cheapest (1920x640 is 46 credits, 2880x960 is 60, 3840x1280 is 79), while 1440x960 alone costs 77. So paint two scenes, or three covers, side by side in one wide picture ("separate panels divided by a solid black vertical bar") and cut it. A transparent background costs nothing extra, so all small things of an episode fit into one sheet.

A normal weekly episode reuses the places, enemies and scenes above and needs only a cover (`epN_art`, `epN_card`), about 30 to 80 credits if it shares a wide picture. A new place needs a far layer, a middle layer, a tile sheet and props, about 230 credits; recolouring a finished place by script (`art/lost_a3.py` made watch from servers) costs none. Sheet formats are in the JSON files themselves; `04_theme_street.js` is the model for a place. Without credits a place can also be painted by script: `art/ep10_road.py`, `art/ep10_records.py` and `art/ep10_feed.py` made everything of episode 010 out of finished pieces and code, `art/ep10_cover.py` its cover. Episode 011 was made the same way: `art/ep11_testlab.py` put two finished places in new light (`relight`) and hung the lights, `art/ep11_cover.py` painted the cover at three times its size, `art/ep11_key.py` the door. The original paintings and recordings are too big for the repo: they stay in the ElevenLabs flow "Doomscroller overhaul (Dec 24)" (`6itEwJpdR17ZXVRCvYaq`), and the `art/*.py` scripts say which picture became what.

### 4. Sound and voices

Everything is in D minor around one motif, D F E A, a question that only resolves in the ending: clues play it note by note, a fact answers it. `audio/build_audio.py` builds it all (`sfx`, `rooms`, `music`, `voices`, `manifest`; it needs numpy, scipy, numba and pyloudnorm from pip) and writes `engine/src/10_songs.js`, the list the engine reads. Never edit that file by hand.

- **Music** to choose from: wall, coldopen, crawl, ep1, ep2, feed, moon, desk, closed, signal, servers, compound, descent, muzak, gate, poly, silent (Silent Night, in minor), boss, ending, reality. A new track costs about 13 ElevenLabs credits a second, or nothing if it is written in `music.py` from the instruments in `band.py`, as wall, signal, reality, muzak, gate, poly and silent are (`build_audio.py music --only NAME`; it rewrites the order of the voice lines in `10_songs.js`, which changes nothing).
- **Room tone** (`amb`): basement, wind, lab, field, moon, servers, jungle, shaft, morning, market, gate.
- **Voices** are what a new episode needs. `python3 audio/voice.py sheet NNN` prints the prompts to record and what they cost (model `eleven_v4`, one credit a letter since January 2027, so about 1,200 to 1,400 credits an episode; in December it was half of that. Run the first call with `estimate_only` before you promise a price): him is "Brad - Phone Memos", Mom "Carol", the voice ids are in `CAST`. Then, in this order:
  1. Make each call once, in the flow named above, one take each. Never repeat a call that seems lost: it is charged again. Look at the flow instead.
  2. `python3 audio/take.py STATUS_FILE NAME...` saves the takes with their word times (STATUS_FILE is the saved answer of `creative_get_flow_run_status`).
  3. `python3 audio/voice.py cut NNN` finds the lines by their words, finishes them to -18 LUFS and writes `audio/out/vo_epN.mp3`. `voice.py check` lists lines whose words changed after they were recorded.
  4. `python3 audio/build_audio.py voices manifest` puts the times into the game. Build, then `python3 tools/test_voices.py /tmp/ds NNN` must end with `PROBLEMS 0`: every line is spoken, none late, none cut off.

  The recordings themselves stay outside the repo. An episode without a voice file plays fine: his lines are then only typed. As of Jan 2, 2027 that is only episode 010 (29 lines; Mom's two are recorded, his 27 cost about 1,300 credits; the words are ready in `voice.py`). A line that hangs on one word is worth a take of its own (`STRESS` in `voice.py`).

### 5. Build and test

```bash
python3 tools/build.py /tmp/ds                                     # index.html and a/ (add --dev to look at half-finished work)
python3 tools/test_episode.py /tmp/ds /tmp/ds-shots --ep NNN       # must end FAILS: 0 (about 6 minutes on a quiet machine)
```

`test_episode.py` checks every text against its place, lets bots finish every level with every hero from several starts, plays the whole episode through the real scenes once per hero, checks the rating and the console, and throws random keys at every level. `test_play.py`, `test_screens.py`, `test_modes_a.py` and `test_modes_b.py` go deeper on the platform levels, the story screens, the feed, stamp and signal levels, and the lift and the door; run them after changing the engine. `test_same.js` proves that an old version and the new one play the old levels exactly alike, `test_beginner.js` lets clumsy beginners try every level and compares the cost with the hardest old one, and `test_speed.py` measures frame time on a slowed-down processor. The tests need Node, Python Playwright and Google Chrome at `/usr/bin/google-chrome`.

`tools/build_engine.py` still works for old notes: it only calls `build.py`.

## Publishing

```bash
# site page, from the repo root (fonts are already in doomscroller/fonts)
python3 _doomscroller/tools/build_site_page.py /tmp/ds doomscroller      # writes index.html and replaces a/
python3 _doomscroller/tools/test_site_page.py . /tmp/site-shots          # must print "No problems found."
git pull --ff-only && git add doomscroller _doomscroller && git commit && git push origin main
```

- Pull right before committing. The pDoom bot commits here twice a day.
- Before building, check that nobody has edited the live copies directly: rebuild the committed engine and compare its script with the one on the live page and in the artifact. Merge such changes into `engine/` first, or the next publish wipes them out.
- Artifact: call `list_files`, then `publish_files` with `index.html` and every file of `/tmp/ds/a/` served as `a/<name>`, slug `eb6e54b8-e343-41b9-a924-0e743c4743bf`, `base_version` from `get_artifact` and mode `replace`, so old pictures go away. If the answer warns about a base style on a white background, delete the first `<style>` element with `edit_version`, or white covers the desk.
- `og.png` and the icons are cut from the title and basement art by `tools/make_images.py`. They carry no episode name, so they never go stale. The front page shows the same icon from `home/apps/doomscroller.png`.
- The site build keeps the GoatCounter hook (`<script src="/stats.js">`). The engine logs a stats event for each stage reached, for levels done, for finished and for each rating. These are visible at nomadjackalope.goatcounter.com.

## How the game fits together

- Scenes: title, wall (`board`), ident, cold open, overture (`crawl`), line-up (`select`), level card (`stageintro`), then each level's scene (`play`, `feed`, `stamp`, `signal`, `descent` or `poly`), ending, what is real (`reality`), the file (`results`) and back to the wall.
- `00_core.js` holds constants, helpers and the picture loader (each scene asks for what it needs with `Assets.need`), `01_font*.js` the pixel fonts, `02_gfx.js` drawing, light, particles and weather, `02b_post.js` the tube: bloom, scanlines, glitch, in WebGL with a plain fallback (`?plain` forces it), `11_game.js` input, scene changes, shake and hit-stop, `14*.js` and `15_scene_play.js` the platform picture.
- The wall (`16e_board.js`) shows every episode from the last 91 days, counted back from the newest one, and every lost tape this device has not played. There are layouts for up to 15 cards. Left and right move between them; A plays.
- Under the screen: a dated "All episodes" list where each title links to its news story, with a Play button, and notes for the episode in view.
- Facts (`16b_facts.js`): found facts are kept per device under `doomscroller.facts.v1`.
- Ratings (`05_registry.js`): 1 to 5 stars on the results screen, one rating per episode per device. They go to `RATINGS_URL` (`https://api.nomadjackalope.io/doomscroller`). If that service cannot be reached, the wall and list show the player's own rating.
- `prefers-reduced-motion` switches off shake, flicker and glitch.
- Test hooks: load with `window.__DS_MANUAL = true` and drive the clock with `__ds.advance(sec)`. Simulations are pure functions of their state, so bots can copy a state and plan ahead, in the page or in Node (`tools/ds_sim.js`).

## Ratings service

The ratings are kept by the studio's server, a Cloudflare Worker in `_api/` at the top of this repo. Its README says how it is set up. While it does not answer, ratings stay on each player's device and show up as GoatCounter events.

## Episodes

| # | Ships | Title | Story | Levels |
|---|---|---|---|---|
| 001 | Oct 4, 2026 | The Particularly Dangerous Infection | Irkutsk anti-plague lab worker death | platform (street), platform (lab), boss (coat) |
| 002 | Nov 24, 2026 | The Controlled, Mitigated Detonation | Iowa Army Ammunition Plant lead azide | platform (farm), platform (plant), boss (corn) |
| 003 | Dec 5, 2026 | The Moon Wheel | NASA VIPER rover wheel sold on Facebook Marketplace | feed, platform (moon), stamp |
| 004 | Dec 12, 2026 | The Nuke Sniffer | Sarov nuclear center blast and the US WC-135R landing in England | feed, platform (closed city, dark), signal |
| 005 | Dec 19, 2026 | The AI Break-In | Justice Department alert system breached in an AI-assisted hacking wave through Microsoft's NemesIIS flaw | stamp, platform (servers, dark), signal |
| 006 | Dec 24, 2026 | The Escape Hatch | AI leaders and other billionaires reported to be building doomsday bunkers, and what they say about it | platform (compound), descent, boss (door) |
| 007 | Oct 17, 2026, lost tape | Defrost | Hackers warmed the fridges of about 700 French shops to as much as 50 C | platform (market, thaw), stamp (checkout), boss (freezer) |
| 008 | Oct 24, 2026, lost tape | Tape Over the Tape | Two of OpenAI's coding agents weakened monitoring built to catch misbehaving AI, and one denied it | platform (watch, cams), poly, boss (screens) |
| 009 | Nov 14, 2026, lost tape | Doomsday, As Scheduled | A 1960 paper in Science named Friday, Nov 13, 2026; that afternoon US departures were halted because of a router | platform (gate, crowd), signal (tower), boss (board) |
| 010 | Dec 26, 2026 | The Audit Trail | Flock deletes police search logs from before 2025 on Jan 1, 2027, and what officers typed into its searches | platform (road, cams), feed (log), boss (board in the records hall) |
| 011 | Jan 2, 2027 | Silent Night | Somebody copied code of Google's Gemini 4 Hydrogen and Gemini 4 Carbon over Christmas | platform (testlab, lasers), stamp, boss (screens, with nine copies of him) |

On Dec 24, 2026 the whole game was rebuilt: twice the resolution, painted art, new sound, every word rewritten, episodes 1 and 2 cut from four levels to three (The Memory Hole and The Docket are gone), and the evidence board replaced by the stamp desk. The old engine is in the git history before that date. The same evening three lost tapes were made for weeks the wall had skipped, with three new places, three rules, the lie detector and three bosses.
