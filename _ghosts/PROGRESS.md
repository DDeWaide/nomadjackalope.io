# Progress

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
