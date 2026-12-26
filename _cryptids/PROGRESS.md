# Progress

## December 26, 2026: the rooms are open, and a scout for the streets

- **The room server is on the internet** (`cryptids-rooms`, on Damon's free Cloudflare plan, approved by him that day). Free means: about 17 hours of play for two a day, then it pauses until the next day; it cannot cost anything.
- **It is also the counter of the photo library.** The key to Mapillary is a secret of the Worker (`MAPILLARY_TOKEN`). The page asks the Worker, the Worker asks Mapillary. Damon registered the application "Cryptids by Zip Code" (reading only) himself.
- **The scout** (`street/scout.js`): a zip code goes in, the 300 m with the most houses whose front can be seen in a street photo come out. Large zip codes are searched around their town. What it finds is kept in the browser for a month. The table shows the photographed streets in orange, the corners of the block, and in a warm color the houses that can be seen.
- When there are no street photos, or the library does not answer, the table says so and goes to the middle of the town, as before.

### Checked, without a headset

- `library.py`: 17 questions to the counter, good and bad ones. The key never comes out, not even when the library itself answers with it.
- `try_scout.mjs`: on a made-up town in the library's own tile format the scout picks the block that a slow full count picks, with 8 tiles instead of 56. The tile reader agrees with Mapbox's own reader on all 11,422 shapes.
- `town.py`: a zip code's whole way through the page, with the made-up town in place of every service.
- Against the real server, from Chrome on a PC: two visitors, 96 positions each way, none lost, 23 ms from one to the other in the middle, a third visitor kept out.
- The U.S. Census answers with the outline of 53150 in 0.3 s, OpenStreetMap with the 4,935 buildings around it in 1 s.

### Not known

- What the real photo library holds for a zip code: the key is not in the server yet.

## December 25, 2026: the museum

Built today on the branch `cryptids`:

- **24 creatures**, each modeled from scratch (3,000 to 17,000 triangles, up to 80 bones), each with an act that shows its power. Cryptids: Mothman, Jersey Devil, Van Meter Visitor, Beast of Bray Road, Hodag, Chupacabra, Bigfoot, Flatwoods Monster, Lizard Man, Loveland Frogman, Mongolian Death Worm, Fresno Nightcrawlers. Greek: Medusa, Minotaur, Polyphemus, Hydra, Cerberus, Chimera, Harpy, Siren, Talos, Circe, Arachne, Poseidon.
- **The museum**: a round hall, 24 alcoves with traced light, sound, a waltz.
- **Picking**: hold out a hand, the creature comes to the front and holds out its own; grip it and you are it. Your hands change, and a tall mirror shows all of you, following head and hands.
- **The table**: brass keys for the zip code (42,253 of them), a photo from above, the houses of the place rising out of it, and the four letters of a room.
- **A card** by every alcove: who it is, three attacks, what beats it.
- **Rooms for two**: the server and the page's half are written and tested on one machine. The server went on the internet the next day.
- A jackalope lives under the table.

### Checked, without a headset

- `all24.py`: all 24 are greeted, taken and shown in the mirror without an error. This test found that bodies ran out of rows in the bone table after three changes, and that three creatures failed when greeting; both are fixed.
- `emu.py`: in an emulated Quest 3 the zip code was typed with a fingertip, Mothman's hand was taken, the mirror and both eyes drew.
- `two.py`: two visitors in one room see each other move and change, share the zip code, and a third is kept out. The server ran on this machine only.
- In Chrome on a PC with a graphics card, on the served test build: no errors; the widest view is 91 draws and 393,000 triangles for one eye, with 1.2 ms of work a picture. The zip code 25550 (Point Pleasant, West Virginia) had its photo and 85 houses in under a second.
- A zip code whose middle is a wood or a field goes to the town of that name instead.

### Not known

- How it runs and looks in a real headset. Nobody has worn it yet. The Quest 2 is the one to watch: press the left stick for the numbers, or look at "My sessions" on the page.
- What the sounds are like to a person. They were chosen by their recordings and measured, not heard.

### Next

1. The key to the photo library in the Worker's settings, then the scout on real zip codes, 53150 first; its result goes into `cryptids/data/spots.json`.
2. The streets: 53150 along Janesville Road first. Street photos every 15 to 20 meters from June 2020; the side streets have next to none.
