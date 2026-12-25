# Progress

## December 25, 2026: the museum

Built today on the branch `cryptids`:

- **24 creatures**, each modeled from scratch (3,000 to 17,000 triangles, up to 80 bones), each with an act that shows its power. Cryptids: Mothman, Jersey Devil, Van Meter Visitor, Beast of Bray Road, Hodag, Chupacabra, Bigfoot, Flatwoods Monster, Lizard Man, Loveland Frogman, Mongolian Death Worm, Fresno Nightcrawlers. Greek: Medusa, Minotaur, Polyphemus, Hydra, Cerberus, Chimera, Harpy, Siren, Talos, Circe, Arachne, Poseidon.
- **The museum**: a round hall, 24 alcoves with traced light, sound, a waltz.
- **Picking**: hold out a hand, the creature comes to the front and holds out its own; grip it and you are it. Your hands change, and a tall mirror shows all of you, following head and hands.
- **The table**: brass keys for the zip code (42,253 of them), a photo from above, the houses of the place rising out of it, and the four letters of a room.
- **A card** by every alcove: who it is, three attacks, what beats it.
- **Rooms for two**: the server and the page's half are written and tested on one machine. The server is not on the internet yet, so the page says so.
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

1. The key to the photo library (Mapillary) and its place in a Worker's settings.
2. The room server on Cloudflare, if Damon says yes (`server/`), and its address in `src/65_net.js` (`ROOMS`).
3. The streets: 53150 along Janesville Road first. Street photos every 15 to 20 meters from June 2020; the side streets have next to none.
