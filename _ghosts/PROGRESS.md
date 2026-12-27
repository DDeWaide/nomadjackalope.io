# Progress

## December 26, 2026, late evening: the fourth build, without false stairs, and with an "and now what"

Said after the third time on the real headset: "It keeps saying there are stairs when there aren't. And still getting the boundary issues. And the end was abrupt after everyone came through the door, now what?"

### Stairs that were not there (`19_floor.js`)

A headset that asks about its boundary, or that was blind for a moment, counts the floor from another height afterwards. The third build took that for stairs, or left the whole game floating. So did somebody who
crouched, stood on a couch, or handed the headset to a grown-up. Now the ground under the feet decides: everything that faces up within two steps is measured all the time. If the whole room lies at another height, only the
count has changed, and the game goes along without a word. Only three real steps in a row are stairs.

| 14 things that look like stairs, in the emulated headset | Third build | Now |
| --- | --- | --- |
| "Stairs!" without any stairs, or the floor wrong afterwards | 8 of 14 | none |
| Floor off after the headset counted from 53 cm higher | 53 cm, for good | at most 2 cm |
| Places taken for an edge where it goes down, when every distance is measured a third too long | 2197 | 0 to 153 |

Real stairs, once up and once down, are still noticed, and the hunt goes on up there. Found on the way and mended: for half a minute after a question from the headset, somebody who stood before a couch and looked at nothing
but its seat was given a new floor 45 cm up. It is the fifteenth part of the test now, and stays within 2 cm.

### The boundary

A page cannot switch it off, it can only ask for the space without one. Two things are new. If the browser said no to that, the start page says so after the hunt, and what helps: a newer browser, or the flag
"WebXR experiments", which older versions needed for it. And if the headset breaks in all the same, the page shows the one switch that is known to end it: developer mode, Custom settings, Physical space features off. A company
that makes mixed reality for this browser works that way. Nobody has tried this game like that. So it was tested with a headset that gives nothing but head and controllers, see below.

### And now what (`61_stars.js`, `62_rounds.js`)

- After the farewell: "Look up." The ceiling opens, the stars behind it lie as far away as stars do, and everybody who went through the door lights up there one after the other, with the name of the player in the middle.
- A certificate unrolls. It can be looked at again on the start page and kept as a picture.
- A new, very small flame hiccups to life: Pilot. While the door stood open, some strays got in.
- Night rounds, as many as one likes: three to five strays a round, seven kinds, each to be caught in its own way: light and squeeze, light alone, knock back, creep up without light, grab in flight, light two in a row, reach up.
  Every one fills its lamp a little more. The best time for each size of a round is kept.
- When all seven lamps are full, the door opens, and Mr. Tapper, Miss Adelaide, Rattle and Pip come back to dance round the player. The strays go home with them, and the next night begins.
- After the first evening the start page has a button straight to the night rounds.
- Nobody gets stuck: after 50 seconds a stray is tame and comes by itself.
- In "Spooky" and "Brave" the tall one looks in before every fourth round.

### Checked, and how

On a screen and in an emulated Quest 3 in a furnished room, not in a real headset.

- Three whole evenings on the screen (Kind, Spooky, Brave), each with the ending, a night of rounds and the dance: no faults.
- One whole evening in the emulated headset that wandered by 5 metres and lost its place three times: found again within 1 to 2 cm, then the stars, the certificate, a night of rounds with all seven kinds, the dance, and the second night.
- The same with nothing but head and controllers (no distance camera, no anchors, no flat pieces, no rays): all seven lamps, the ending, and all seven strays, four times each. Ghosts then stand where the player has walked, or straight ahead.
- The place lost twice in the middle of the rounds: they went on where they were.
- Two answers that fit the map nearly as well are not enough any more to say where the headset is. Once a strange room had been taken for the known one that way.
- How long the test player takes for a stray: 1 to 8 seconds. A child will take longer, nobody knows how much.

### What nobody knows yet

- Whether the browser of the real headset gives the wide space at all. The start page says it after the next hunt.
- What this game does in a real headset with Physical space features off.
- How the sky, the certificate and the strays look there, how smoothly they run, and whether a child finds the seven ways to catch them by the card and the small flame alone.

## December 26, 2026, evening: the third build, which finds its place again

After the second time on the real headset: "this is cool", five lamps lit, but twice "it lost the whole room scale, then asked me to redraw, and it was no bueno after that". The wish: "keep it free of the
boundaries or whatever". And the tall one stays in both "Spooky" and "Brave" (the start page had promised that he only comes in "Brave"; it tells the truth now).

### What happens there

A headset breaks in for two reasons, and a page can forbid neither. In the dark, or before a big moving picture, it loses track of where it is. And it has a leash of its own: developers report a message
"You've moved too far", about 20 metres from where it was last centred, even in apps that run without a boundary. Either way it may ask for a new boundary, and afterwards it counts from another point
and the anchors are gone. The second build went on with the old numbers. A picture from the headset showed it: the lantern's map lay on the far side of the wall it was held up to.

### What is new (`18_lost.js`)

- It notices: no place, a place that stands still, a jump of the ground under the feet, the headset's own menu or question, a long standstill, or a map that quietly stops to fit.
- While it is in doubt the hunt waits, the rooms get light, and nothing is drawn on the map. In the second build the map was smeared over in those seconds.
- It keeps a copy of the map from a few seconds ago, and compares: is everything where it was? Do the anchors still hold? If not, it asks for a slow look all round and lays what it sees over the old map,
  turned and shifted in every possible way, until the two fit. Then the hunt goes on where it stopped, every ghost and every lamp in its place.
- Only where nothing fits it draws a new map and begins the same hunt once more. The lamps that burn are kept.
- Where there are no anchors at all (they are likely to go when somebody switches the headset's room features off), the walls hold the world in place. Where anchors and walls disagree for more than a
  second and a half, the walls are right.
- Anchors in the wide space. Others report that a Quest refuses an anchor whose place is told from the wide space ("Anchor creation failed", in the spring of 2025). Nothing was found that says it has changed since. If so, the
  second build had no anchors at all in the real headset, and nothing held the world after the headset had lost its place. Now the place is told from the local space, then from the head itself, and "My
  sessions" says which one was taken, or why none was.
- When the headset says by how much it counts anew (the reset event carries that since browser 34.3), the world is put back by it at once.
- Four new lines for the flame: it says when it cannot see, asks for a real lamp, and says when it is back.
- Nobody gets stuck any more. Whoever gets no nearer to a ghost for three quarters of a minute (a closed door, a gate, a map that is wrong there) is let go from close by, or the ghost hides once more at a
  nearer place, in the end right beside the player. The same goes for the music box, and Miss Adelaide comes herself if nobody brings it to her. Found because the test player was stuck at a box that lay on the floor.
- The start page says it in plain sight: real lamps on, television and projector off.
- "My sessions" lists every such moment: when, what gave it away, how it was solved and how long it took.

### Checked, and how

All of this in an emulated Quest 3 in a furnished room that nobody had scanned, not in a real headset. "Off" is how far a place in the real room lies from where the game believes it to be afterwards.

| What happened to the headset | What the game did | Off |
| --- | --- | --- |
| Its own menu, for 2 seconds | the hunt went on after 2 seconds | 0 |
| No sight for 2.4 seconds, the same count afterwards | went on after 4 seconds | 0 |
| No sight, then counted from a point 2.2 m away, turned by 140 degrees, the floor 42 cm higher, all anchors gone | "Look slowly all around", found by the map after 7 seconds | 1.3 cm, 0.1 degrees |
| Turned by 75 degrees, the anchors still held | nothing to notice | 0 |
| A new count without any sign, all anchors gone | noticed at once, found by the map after 5 seconds | 4.8 cm, 0.9 degrees (with inexact distances) |
| A slip of 22 cm and 2.5 degrees, all anchors gone | the map did not fit any more, found after 5 seconds | 0.7 cm, 0.1 degrees |
| No anchors at all, and it wandered by 43 cm and 6 degrees in 25 seconds | the walls held the world | 4.3 cm, 1 degree |
| Somebody walked about in front of the player | nothing, as it should be | 0 |
| A new count, and the headset says itself from where, all anchors gone | put back in the same moment, nothing to notice | 0 |
| A room that it had never seen | after 9 seconds a new map and the same hunt again, the lit lamps kept | |

- Once more with distances that were wrong by about two and a half hundredths, a rough stand-in for a real camera: 3.7 cm for the turned count, 5.7 cm for the slip, 11.5 cm with no anchors at all. Everything was
  found again, and nothing was noticed that was not there.
- A whole evening with six losses, each time with another origin (up to 10 metres and 180 degrees away), all anchors gone and bearings that wandered in between: found again every time after 4 to 8 seconds,
  0.6 to 2.7 cm off. The hunt went on where it had stopped, with moths, knocks, a rolling ball, things in the air, a music box in the hand and an open door. All seven lamps, no errors.
- A whole evening over two storeys, up after a minute and down again after four, with one loss upstairs and one downstairs: found after 7 and 8 seconds, 2 cm off, all seven lamps, no errors.
- Anchors refused from the wide space, and from the local one as well: the game took the next way at once, and everything held as before.
- Whole evenings on a screen in Kind, Spooky and Brave: 457 to 493 seconds, no errors, no missing sounds.
- Six more on a screen with a player who could not leave a patch of floor one metre wide, and one in the emulated headset: all seven lamps every time, at most fifty seconds of waiting at each place.

### Still not known

What the headset really said, how often it happens, whether it gives out anchors, and whether real walls are as easy to recognize as the simulated ones. All of that will stand under "My sessions".

## December 26, 2026, afternoon: the second build, after the first time on a real headset

What was said about the first one: "super clunky", and "I don't think it does roomscale very well". Asked for more: ghosts and lamps in the wrong spots, the boundary popped up, things slid or drifted
while walking, the picture stuttered or lagged, the lantern was awkward to hold or use, and it was not clear what to do next. The numbers of that run were not read out.

### What was wrong, and what is done about it

| What happened | Why (found by reading and testing, not yet seen in a headset) | Now |
| --- | --- | --- |
| The boundary came up | probably because the game required the ordinary floor space, which comes with the boundary, and asked for the wide one only on the side | it asks for the wide space first and lives in it, as Meta's own toolkit does. The practice house in a headset no longer asks for a bounded one either |
| Things slid | everything was placed once and never looked at again, while the headset corrects its bearings as one walks | anchors every two metres, and the game's world is laid over them again in every frame |
| Wrong spots | the game knew the house from a room scan, if there was one, and four rays | it draws its own map from the headset's distance camera: floor, furniture, walls. A place has to be floor, free, and reachable on foot. One picture alone is not believed: it takes three looks to put a thing on the map, so a blurred one during a fast turn leaves nothing behind |
| Stutter | most likely because eleven minutes of sound were unpacked at the start (160 MB), and shaders, shapes and pictures were made ready the moment something first appeared | sound is unpacked piece by piece (at most about 50 MB), everything is drawn once before it is needed, and the picture starts at 90 instead of 110 percent, which is a third fewer points |
| Awkward lantern | it had to be held to the eye and twisted like a key, and it was 32 cm tall | it is 23 cm tall, stands upright over the fist and faces the player by itself. Point the light, squeeze, hold. Nothing else |
| Another floor | this one was found by reading the code again, nobody had named it: on stairs the game took the rising head for a growing player and never noticed the new floor. Upstairs every ghost and lamp then lay a whole storey too low | on stairs the hunt waits, the flame says "eyes down", the rooms get lighter. Then the floor is looked for again, everything comes along, and the same hunt begins there afresh. Nothing is put within half a metre of stairs that lead down |
| What next? | the flame hinted, nothing showed the way | a paper card says it in a few words, golden sparks run along the floor to the place, and whoever hides shows as a small hovering light |

Also: the map now reaches 14 metres in every direction instead of 9.6, and two large figures no longer flash up for a single picture right after the start (they were being prepared in plain view).

Also gone: the request for a room scan in the middle of the game, and false leads between the hunts. New: the flame asks to be carried into another room when the known ones
are used up, once, and never again if nobody goes.

### Checked, and how

- The whole evening on a screen by a test player: Kind, Spooky and Brave, 470 to 555 seconds. No errors, no missing sounds, and not one shader made after the start.
- The whole evening in an emulated Quest 3 in a furnished living room that had never been scanned, while its bearings wandered 4.3 metres in all: every bit of that was taken out again, never more than
  4 millimetres at once. No errors.
- Marks on the floor while the headset's origin moved by half a metre, then jumped by 1.4 metres and 25 degrees: they stayed where they were, to the millimetre.
- The map from the distance camera alone, after two looks round: walls within 3 degrees, both table tops at their height, the floor to half a centimetre, also when the headset counts from eye height.
- Two storeys (the same room twice, 2.7 metres apart, with fourteen steps between them): up, down and up again during one evening. The hunt went on there each time, and all seven lamps burned at
  the end. Measured in a short run of its own, the new floor was found to half a centimetre. Before the change the game had stayed on the old floor.
- The whole evening once more in "Brave" and darker, with a room scan, two trips on the stairs and 6 metres of drift: all seven lamps, no errors, each correction at most 3 millimetres.
- The floor made wrong on purpose by 47 centimetres (as if a table had been taken for it): the look round at the start put it right to half a centimetre.
- A stairwell drawn into the map: no place is ever chosen within half a metre of it, no sparks lead across, and whoever comes close hears the warning.
- The first second in the headset, picture by picture: nothing flashes up (two figures had filled up to nine tenths of the view for a single picture).
- Drawing the same scene costs about as much as in the first build (a software renderer says 294 instead of 312 ms). The drawing itself hardly changed.

### Still not known

How it runs and feels on the real thing. "My sessions" now tells it by itself: pictures a second, every hold-up and what had just begun, the chip's own time, how far the world had to be moved back,
how much floor was found, whether the wide space was granted.

## December 26, 2026: the first build

The wish: a mixed reality game for the Quest 3 in which a child walks round the house and looks for spirits, ghosts and other paranormal things, with "a really amazing paranormal detector
device" and "some sort of interaction with them".

### In the build

- **The house is the player's own.** The camera's picture stays the whole time, a little darker. Walls, doors and furniture come from the headset's room scan, distances from its depth picture. Ghosts stand
  behind real tables, light falls on real walls. Without a scan it works from looks and from where somebody has walked.
- **The lantern**: brass, enamel, copper wire. A scope that draws the house while one walks, and becomes a clear glass at the eye that shows what is hidden. A needle, three glowing numerals for
  the temperature, valves, a loop that turns, a torch, seven lamps, a paper strip that prints every spoken word, the player's name on a label.
- **Wick**, a flame with eyes in the jar on top. He leans towards ghosts, burns blue when one is near, and talks. A button makes him say something; with the microphone on he answers questions.
- **Seven to find**: ghost moths (the trigger and the glass), Thimble the cat (prints, crouch, stroke her: she purrs in the controller, and from then on she comes along), Mr. Tapper in the wall
  (count his knocks and knock back; his face pushes out of the plaster), Pip under a bedsheet (roll the ball back), Rattle (catch his flying crockery, and it builds a gentleman), Miss Adelaide
  (find her music box, carry it back, dance), and at the end Wick.
- **Between them**: knocks, footsteps behind one, a marble on the ceiling, whispers, a cold spot with frost and visible breath, small handprints, a corner with nothing in it.
- **How scary**: Kind, Spooky, Brave. Only Brave has the tall one, who wants the light out and cannot stand the torch.
- **The end**: a door opens in a real wall, onto a street at dusk where the lamps are lit one by one. Everybody goes home. Thimble stays.
- **What nobody points out**: who sits under the second lamp in that street.
- **Without a headset** the whole evening can be played in a practice house on a screen.
- **"My sessions"** on the page keeps, for the last eight evenings, how smoothly it ran, what the headset told about the house, how far they got, and every error.

### Checked, and how

- The whole evening, start to end, by a test player on a screen: Kind, Spooky and Brave, and going on from lamps 3, 5 and 7. No errors, no missing sounds.
- The same in an emulated Quest 3 in a simulated living room (walls, furniture, depth, no boundary). Nine minutes of the game's own time, no errors.
  Again in a house the headset knows nothing about, up to Pip. 
- What a picture costs at its busiest (everybody goes through the door): about 62 draws and 360,000 triangles for both eyes. The budget for a Quest 3 was 250 and 700,000. How long its chip
  really needs is not known yet.
- Every spoken line was listened to by a small speech recogniser: no line was cut in the wrong place.

### Not checked by anyone yet

- A real headset: whether the boundary really stays away, how well ghosts are hidden by furniture, how the lantern sits in the hand, how readable the paper strip is, loudness, speed, whether a
  child finds it too easy, too hard or too scary.
- Knocks heard by the microphone, and questions to the flame: written, never tried with a real voice.
- Rooms in more than one floor.
