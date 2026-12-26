# Progress

## December 26, 2026, afternoon: any zip code becomes a street

- **`block?place=38.84338,-82.13880`** builds the street around any point in the United States in 7 to 15 seconds, in the browser, from public data alone (`world/src/12_place_*.js`): outlines from OpenStreetMap and the national list of buildings, ground, roofs and trees from the laser survey of the U.S. Geological Survey, what is paved and the color of the lawns from the government's photo from above. Nothing is prepared, nothing is stored.
- **The museum leads there**: type a zip code, wait for the scout, press the red key, which now says STREET. The colors of the houses that show in street photos go along. 53150 leads to the block that was measured and built by hand.
- What nobody can see from above is a guess: doors, windows, the other colors, who is out. The page says so.
- Tried live on a PC: Point Pleasant, West Virginia (Mothman's home: 134 houses, 490 trees), Willow Creek, California (Bigfoot's), Fouke, Arkansas, a corner of Chicago. 60 pictures a second there.
- **Main streets**: shops with goods in the window, blocks of flats, halls and churches (`32_house_shop.js`, `33_house_hall.js`), traffic lights, benches, parking meters and 25 more things (`51_things_town.js`), sidewalks with their joints, crosswalks, stop lines. What a building is comes from the map and the national list of buildings; what a shop sells is made up.
- **The land beyond** (`26_beyond.js`): the real town out to 1,100 m, every building of the national list, the woods from the photo, rivers that mirror the sky. It comes in about 10 to 17 seconds after the street.
- **Light and colors measured** against six street photos: before, the lawn was twice as light as in the photos, the road too light and too gray, the sky too dark. New clouds, computed one by one (`sky.py --heaps`).
- **An outside look** at the pictures of the morning, beside the photos: 6 of 10 for likeness, 5 of 10 for looks. What was named worst has been redone since: leaves two to three times too large, closed crowns, the colors, the clouds, faces in the shade, hands, hair, no shadow under the feet.

## December 26, 2026, later: the first street stands

The first test pictures were far from good enough, so the street was built anew from the ground up (`world/`, see its `README.md`). One real block: Brookside Drive at Janesville Road, Muskego, zip code 53150, as of June 2020.

- **Ground, roofs and trees** come from the laser survey of the U.S. Geological Survey, outlines from OpenStreetMap, what each house looks like from street photos on Mapillary: 20 of 41 houses were seen, 21 are guesses that fit the neighbors. 110 things (poles, wires, signs, mailboxes, nine guard posts, the pole with the orange transformer) and 59 trees stand where the photos show them, also the brick school that has been torn down since.
- **Held next to the photos** from twelve calibrated camera spots, a picture of the street lies on the photo almost pixel by pixel.
- **Three hours**: afternoon as in the photos, evening, dusk with lit windows. Ten made-up neighbors, sounds from free recordings.
- **The table leads there**: for 53150 the red key says STREET. A headset that is in VR should stay in VR on the way (not tried).
- **The scout** now reads the photos themselves: over 90 of 100 houses it claims to see are there, 53150 takes about 3 seconds. Color names are right two times out of three.
- **For the headset**: pictures packed for the chip (54 MB in its memory instead of 370, 18 on a Quest 2), a simpler form for the Quest 2, and the street gives up fine detail by itself when pictures come late. After a visit the page says how it ran.

### Checked, without a headset

- `world/try_vr.py`: both eyes in an emulated Quest 3 and Quest 2, no faults, 104 to 129 draws and 430,000 to 580,000 triangles for both eyes.
- In Chrome on the PC with an RTX 3090: 60 pictures a second, no faults; one eye at the headset's size takes 0.3 to 0.6 ms there. That says little about a headset.

### Not known

- Anything about a real headset: speed, how the sizes feel, whether the sound fits. Nobody has listened to the sounds yet; wind, footsteps and the men's scream are the least certain.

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

- What the real photo library holds for a zip code: the key was not in the server yet when this was written. It is since the same morning.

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

Done on December 26: the key, the scout on real zip codes, and the first street. What comes next stands in the plan.
