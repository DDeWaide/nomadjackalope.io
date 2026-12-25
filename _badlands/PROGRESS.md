# Progress

## December 24, 2026: first walkable build

Damon's go-ahead that day: build it and push the branch. His pictures are inspiration for how the place looks and are not shown; the finds are scenery, with nothing to do but see them; the light goes round the whole 24 hours with long shadows at low sun, and the clock can be turned by hand; the music is light, in the background, without words; the build is limited to the area of his topo sheet.

### In the build

- The real ground of the map area from public elevation data, with the country round it out to 12.8 km.
- The green trail and the mark, read off his marked map: the trail is 1,709 m long and climbs from 2,749 ft to 3,036 ft; the mark is at 3,028 ft.
- The full day: sun, moon with its phase, stars, clouds, terrain shadow, and shadows of plants, things and yourself that grow long at low sun. Default start: the foot of the green trail, May 20, 6:54 pm.
- Turning the clock: right stick up and down, or `[` and `]`; X or P stops it.
- Junipers, sagebrush and grass, placed by what would grow where.
- Scenery: bison skulls, bighorn skulls, a bison's backbone, old artillery shells, horseshoes, Fairburn agates on their clay feet, fossil turtle shells, fossil jaws, and bison in herds. Bison stand still for now.
- Three sizes (Y or G): jackalope with eyes 0.30 m up, a person, and high over the land. A or Space stands the jackalope tall.
- Eight places to jump to (B, or 1 to 8).
- The numbers (left stick pressed, or N) and a one-minute recording (left trigger there, or R), which also lands on the front page.
- Background music from recorded instruments. M or the right stick pressed turns it off and on.
- Where you were, the hour and your size are kept in the browser for the next visit.
- A machine that misses frames gets a smaller picture, then fewer plants, and gets them back when it keeps pace; the numbers plate says so. A desk machine whose graphics chip has time to spare keeps the full picture: there the misses come from the link to the headset.

### Checked, and how

- Flat screen, software-drawn Chrome: the page loads and draws at eight places, at noon, dusk, dawn and night, at all three sizes; every kind of scenery was looked at up close. No page errors.
- Emulated Quest 3 (IWER), software-drawn: the session starts by the classic way; both eyes are drawn 0.0117 m apart and 0.30 m over the ground; the left stick walks 6 m a second where the head looks; the right stick turns 30 degrees and turns the clock; A stands 0.62 m tall. No errors.
- The green trail is the only way up (`test/reach.py`): on a 1.5 m lattice a walker that follows the rules reaches the mark and all of the plateau's top by the trail, and none of it (0 of 269,071 points) once the trail's own gap in the rim is walled off. The player's own feet walk the trail and the top to the mark without being stopped.
- The music: every note is within 7 cents of pitch, the loudest moment is below full scale, and the page fetches and loops it. Nobody has listened to it yet.
- The rules that draw less (`test/pace.py`): eleven frame patterns played to them end where they should. A link at half pace takes nothing away on a desk machine whose chip clock shows time to spare, and without that clock the full picture is back after 42 seconds and left alone; a headset on its own chip gets a smaller picture when pixels are late and fewer plants when plants are late.
- On Damon's own PC, in Chrome on its flat screen (opened through Claude in Chrome, December 24): the card is an NVIDIA GeForce RTX 3090. The page loads without a shader error and runs at 60 of 60 frames a second with the graphics chip busy 0.6 ms a frame. Drawn at 4128 by 2208, the pixel count of both Quest 3 eyes, one view takes about 3 ms a frame.

### Not checked

- Nothing has been seen in a real headset. How it looks and feels there is not known. The card has time to spare, so drawing should not be what limits the frame rate through Link; whether the link itself keeps pace is not known. The numbers plate is there to find out.
- Speed on a Quest's own browser: the page writes depth in every pixel, which costs more there. Not measured.

### Not in yet

- Events of any kind: the alien encounter on the plateau, the mountain lion, coyotes, porcupines, prairie dogs, birds, flowers.
- Game trails other than the green one. They need aerial pictures, which this workspace could not fetch.
- Moving animals, sounds of the place (wind, birds, coyotes at dusk), water in the creeks.
- Collision with trees and bison, and your own body.

### Known rough edges

- Beyond 26 m plants do not shade each other, and your own shadow does not darken the grass it falls on.
- From inside a juniper you see through it.
- Washes follow the 8 m squares of the map in places.
- Far walls are smooth in outline: ledges and gullies are real shape within about 100 m and light and shade beyond.
